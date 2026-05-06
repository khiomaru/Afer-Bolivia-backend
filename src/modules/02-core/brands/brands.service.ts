import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { validate as isUUID } from 'uuid';
import {
  Repository,
  FindOptionsWhere,
  ILike,
  DataSource,
  Not,
  IsNull,
  In,
} from 'typeorm';
import { Brand } from './entities/brand.entity';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { GetBrandsDto } from './dto/get-brands.dto';
import { AuditMapperService } from 'src/common/services/audit-mapper.service';
import { ReorderBrandsDto } from './dto/reorder-brands.dto';

@Injectable()
export class BrandsService {
  constructor(
    @InjectRepository(Brand)
    private readonly brandRepository: Repository<Brand>,
    private readonly dataSource: DataSource,
    private readonly auditMapper: AuditMapperService,
  ) {}

  async create(createBrandDto: CreateBrandDto) {
    const brandsCount = await this.brandRepository.count({
      where: { deletedAt: IsNull() },
    });

    const brandDto = this.brandRepository.create({
      ...createBrandDto,
      order: brandsCount + 1,
    });
    const brand: Brand = await this.brandRepository.save(brandDto);

    const audit = await this.auditMapper.resolve({
      createdBy: brand.createdBy,
    });

    const createdBy = audit.createdBy;

    return {
      id: brand.id,
      name: brand.name,
      slug: brand.slug,
      description: brand.description,
      image: brand.image,
      isFeatured: brand.isFeatured,
      status: brand.status,
      createdAt: brand.createdAt,
      createdBy,
    };
  }

  async reorder(reorderDto: ReorderBrandsDto) {
    const { brandIds } = reorderDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const brands: Brand[] = await queryRunner.manager.find(Brand, {
        where: { id: In(brandIds), deletedAt: IsNull() },
      });

      if (brands.length !== brandIds.length) {
        throw new NotFoundException('Algunas marcas no fueron encontradas');
      }

      // Obtener TODAS las marcas activas (nivel raíz)
      const allBrands: Brand[] = await queryRunner.manager.find(Brand, {
        where: { deletedAt: IsNull() },
        order: { order: 'ASC' },
      });

      const brandsToReorder = brandIds
        .map((id) => allBrands.find((b) => b.id === id))
        .filter(Boolean);

      const brandsNotReordered = allBrands.filter(
        (b) => !brandIds.includes(b.id),
      );

      // Asignar orden: primero las reordenadas según el array, luego las demás
      let currentOrder = 1;

      for (const id of brandIds) {
        const brand = brandsToReorder.find((b) => b?.id === id);
        if (brand) {
          // UPDATE directo para no disparar AuditSubscriber (evitar updatedBy "en cascada")
          await queryRunner.manager.update(
            Brand,
            { id: brand.id },
            { order: currentOrder++ },
          );
        }
      }

      for (const brand of brandsNotReordered) {
        await queryRunner.manager.update(
          Brand,
          { id: brand.id },
          { order: currentOrder++ },
        );
      }

      await queryRunner.commitTransaction();

      const ordered: Brand[] = await this.brandRepository.find({
        where: { deletedAt: IsNull() },
        order: { order: 'ASC' },
      });

      // Respuesta sanitizada (sin auditorías)
      return ordered.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        order: Number(b.order),
      }));
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(getBrandsDto: GetBrandsDto) {
    const {
      limit = 10,
      offset = 0,
      sortBy = 'createdAt',
      order = 'DESC',
      search,
      status,
      showDeleted = false,
    } = getBrandsDto;

    const where: FindOptionsWhere<Brand> = {};

    if (search && search.trim() !== '') {
      where.name = ILike(`%${search}%`);
    }

    if (status !== undefined) {
      where.status = status;
    }

    if (showDeleted) {
      where.deletedAt = Not(IsNull()); // esto es para mostrar los registros eliminados
    }

    const [brands, total]: [Brand[], number] =
      await this.brandRepository.findAndCount({
        where,
        withDeleted: showDeleted,
        take: limit,
        skip: offset,
        order: {
          [sortBy]: order.toUpperCase() as 'ASC' | 'DESC',
        },
      });

    const audits = await this.auditMapper.resolveList(
      brands.map((r) => ({ createdBy: r.createdBy, updatedBy: r.updatedBy })),
    );

    const transformBrands = brands.map((brand, i) => {
      const { createdBy, updatedBy, deletedBy, ...rest } = brand;
      void createdBy;
      void updatedBy;
      void deletedBy;
      return { ...rest, audit: audits[i] };
    });

    return {
      data: transformBrands,
      meta: {
        total,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(term: string) {
    let brand: Brand | null;

    if (isUUID(term)) {
      brand = await this.brandRepository.findOne({
        where: { id: term },
        withDeleted: true,
      });
    } else {
      const queryBuilder = this.brandRepository.createQueryBuilder('brand');
      brand = await queryBuilder
        .where('LOWER(brand.name) = LOWER(:name)', {
          name: term,
        })
        .withDeleted()
        .getOne();
    }

    if (!brand) {
      throw new NotFoundException(
        `Brand with id or name ${term} was not found`,
      );
    }

    const audits = await this.auditMapper.resolve({
      createdBy: brand.createdBy,
      updatedBy: brand.updatedBy,
      deletedBy: brand.deletedBy,
    });

    delete brand.createdBy;
    delete brand.updatedBy;
    delete brand.deletedBy;

    return {
      ...brand,
      audit: audits,
    };
  }

  async update(id: string, updateBrandDto: UpdateBrandDto) {
    const brand = await this.brandRepository.preload({
      id,
      ...updateBrandDto,
    });

    if (!brand) {
      throw new NotFoundException(`Brand with id ${id} was not found`);
    }

    await this.brandRepository.save(brand);

    const audit = await this.auditMapper.resolve({
      createdBy: brand.createdBy,
      updatedBy: brand.updatedBy,
      deletedBy: brand.deletedBy,
    });

    delete brand.createdBy;
    delete brand.updatedBy;
    delete brand.deletedBy;

    return {
      ...brand,
      audit,
    };
  }

  async remove(id: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const brand = await queryRunner.manager.findOneBy(Brand, { id });

      if (!brand) {
        throw new NotFoundException(`Brand with id ${id} was not found`);
      }

      const beforeName = brand.name;
      const beforeSlug = brand.slug;

      brand.name = `${brand.name}-ELIMINADO-${brand.id}`;
      brand.slug = `${brand.slug}-eliminado-${brand.id}`;
      brand.order = 0;

      await queryRunner.manager.softRemove(brand);
      await queryRunner.manager.save(brand);

      // IMPORTANTE:
      // Reordenar el "order" para que no queden huecos, usando UPDATE directo
      // para no disparar AuditSubscriber (evitar updatedBy "en cascada").
      const remaining = await queryRunner.manager.find(Brand, {
        where: { deletedAt: IsNull() },
        order: { order: 'ASC' },
      });

      for (let i = 0; i < remaining.length; i++) {
        await queryRunner.manager.update(
          Brand,
          { id: remaining[i].id },
          { order: i + 1 },
        );
      }

      await queryRunner.commitTransaction();

      const audit = await this.auditMapper.resolve({
        deletedBy: brand.deletedBy,
      });

      return {
        id: brand.id,
        name: beforeName,
        slug: beforeSlug,
        deletedAt: brand.deletedAt,
        deletedBy: audit.deletedBy,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
