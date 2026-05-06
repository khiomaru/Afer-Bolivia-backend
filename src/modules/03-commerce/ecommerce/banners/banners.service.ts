import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateBannerDto } from './dto/create-banner.dto';
import { UpdateBannerDto } from './dto/update-banner.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Banner } from './entities/banner.entity';
import { DataSource, In, Repository } from 'typeorm';
import { BannerCategory } from './entities/banner-category.entity';
import { BannerProduct } from './entities/banner-product.entity';
import { BannerBrand } from './entities/banner-brand.entity';
import { GetBannersDto } from './dto/get-banners.dto';
import { AuditMapperService } from 'src/common/services/audit-mapper.service';
import { ReorderBannersDto } from './dto/reorder-banners.dto';

@Injectable()
export class BannersService {
  constructor(
    @InjectRepository(Banner)
    private readonly bannerRepository: Repository<Banner>,
    private readonly dataSource: DataSource,
    private readonly auditMapper: AuditMapperService,
  ) {}

  async create(createBannerDto: CreateBannerDto) {
    const {
      categoriesIds = [],
      productsIds = [],
      brandsIds = [],
      order,
      ...rest
    } = createBannerDto;

    let finalOrder = order;

    if (finalOrder === undefined || finalOrder === null) {
      const lastBanner = await this.bannerRepository.findOne({
        where: {},
        order: { order: 'DESC' },
      });
      finalOrder = lastBanner ? lastBanner.order + 1 : 0;
    }

    const banner = this.bannerRepository.create({
      ...rest,
      order: finalOrder,
      categories: categoriesIds.map((c) => ({ categoryId: c })),
      products: productsIds.map((p) => ({ productId: p })),
      brands: brandsIds.map((b) => ({ brandId: b })),
    });

    const savedBanner = await this.bannerRepository.save(banner);

    return this.findOne(savedBanner.id);
  }

  async findAll(getBannersDto: GetBannersDto) {
    const {
      limit = 10,
      offset = 0,
      search,
      isActive,
      showDeleted = false,
    } = getBannersDto;

    const queryBuilder = this.bannerRepository
      .createQueryBuilder('banner')
      .leftJoinAndSelect('banner.categories', 'categories')
      .leftJoinAndSelect('banner.products', 'products')
      .leftJoinAndSelect('banner.brands', 'brands');

    if (isActive !== undefined) {
      queryBuilder.andWhere('banner.isActive = :isActive', { isActive });
    }

    if (search && search.trim() !== '') {
      queryBuilder.andWhere(
        '(banner.title ILIKE :search OR banner.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (showDeleted) {
      queryBuilder.withDeleted();
      queryBuilder.andWhere('banner.deletedAt IS NOT NULL');
    }

    queryBuilder.orderBy('banner.order', 'ASC');

    const [banners, total] = await queryBuilder
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const audits = await this.auditMapper.resolveList(
      banners.map((b) => ({
        createdBy: b.createdBy,
        updatedBy: b.updatedBy,
        deletedBy: b.deletedBy,
      })),
    );

    const sanitizedData = banners.map((banner, i) => {
      const { createdBy, updatedBy, deletedBy, ...rest } = banner;
      void createdBy;
      void updatedBy;
      void deletedBy;

      return {
        ...rest,
        audit: audits[i],
      };
    });

    return {
      data: sanitizedData,
      meta: {
        total,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const banner = await this.bannerRepository.findOne({
      where: { id },
      relations: ['categories', 'products', 'brands'],
      withDeleted: true,
    });

    if (!banner) {
      throw new NotFoundException(`Banner con ID ${id} no encontrado`);
    }

    const audit = await this.auditMapper.resolve({
      createdBy: banner.createdBy,
      updatedBy: banner.updatedBy,
      deletedBy: banner.deletedBy,
    });

    const { createdBy, updatedBy, deletedBy, ...rest } = banner;
    void createdBy;
    void updatedBy;
    void deletedBy;

    return {
      ...rest,
      audit,
    };
  }

  async update(id: string, updateBannerDto: UpdateBannerDto) {
    const { categoriesIds, productsIds, brandsIds, ...rest } = updateBannerDto;

    const bannerEntity = await this.bannerRepository.findOneBy({ id });
    if (!bannerEntity) {
      throw new NotFoundException(`Banner con ID ${id} no encontrado`);
    }

    await this.dataSource.transaction(async (manager) => {
      // Actualizar datos básicos
      Object.assign(bannerEntity, rest);

      // Sync Categorías
      if (categoriesIds) {
        await manager.delete(BannerCategory, { bannerId: id });
        bannerEntity.categories = categoriesIds.map((c) =>
          manager.create(BannerCategory, { categoryId: c }),
        );
      }

      // Sync Productos
      if (productsIds) {
        await manager.delete(BannerProduct, { bannerId: id });
        bannerEntity.products = productsIds.map((p) =>
          manager.create(BannerProduct, { productId: p }),
        );
      }

      // Sync Marcas
      if (brandsIds) {
        await manager.delete(BannerBrand, { bannerId: id });
        bannerEntity.brands = brandsIds.map((b) =>
          manager.create(BannerBrand, { brandId: b }),
        );
      }

      await manager.save(bannerEntity);
    });

    return this.findOne(id);
  }

  async remove(id: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const banner = await queryRunner.manager.findOneBy(Banner, { id });
      if (!banner) {
        throw new NotFoundException(`Banner con ID ${id} no encontrado`);
      }

      // 1. Marcar quién elimina (el deletedBy se setea automáticamente)
      // 2. Soft Remove y Save para persistir deletedBy
      await queryRunner.manager.softRemove(banner);
      await queryRunner.manager.save(banner);

      // 3. Reordenar los banners restantes sin disparar updatedAt
      const remainingBanners = await queryRunner.manager.find(Banner, {
        order: { order: 'ASC' },
      });

      for (let i = 0; i < remainingBanners.length; i++) {
        const b = remainingBanners[i];
        if (b.order !== i) {
          // Usamos update() directo para no disparar suscriptores ni updatedAt
          await queryRunner.manager.update(Banner, { id: b.id }, { order: i });
        }
      }

      await queryRunner.commitTransaction();

      const audit = await this.auditMapper.resolve({
        deletedBy: banner.deletedBy,
      });

      return {
        success: true,
        message: 'Banner eliminado y posiciones actualizadas',
        deletedBy: audit.deletedBy,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async reorder(reorderDto: ReorderBannersDto) {
    const { bannerIds } = reorderDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Obtener todos los banners mencionados
      const banners = await queryRunner.manager.find(Banner, {
        where: { id: In(bannerIds) },
      });

      if (banners.length !== bannerIds.length) {
        const foundIds = banners.map((b) => b.id);
        const missingIds = bannerIds.filter((id) => !foundIds.includes(id));
        throw new BadRequestException(
          `Los siguientes banners no fueron encontrados: ${missingIds.join(', ')}`,
        );
      }

      // Obtener TODOS los banners activos para manejar el orden global
      const allBanners = await queryRunner.manager.find(Banner, {
        order: { order: 'ASC' },
      });

      // Reasignar el orden: primero los del array en su nuevo orden
      let currentOrder = 0;

      // Ordenar según el array de IDs recibidos
      for (const id of bannerIds) {
        const banner = allBanners.find((b) => b.id === id);
        if (banner) {
          banner.order = currentOrder++;
        }
      }

      // Los que no estaban en el array se quedan al final manteniendo su orden relativo
      for (const banner of allBanners) {
        if (!bannerIds.includes(banner.id)) {
          banner.order = currentOrder++;
        }
      }

      await queryRunner.manager.save(Banner, allBanners);
      await queryRunner.commitTransaction();

      return { success: true };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
