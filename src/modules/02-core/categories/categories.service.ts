import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import {
  DataSource,
  FindOptionsWhere,
  ILike,
  In,
  IsNull,
  Not,
  Repository,
} from 'typeorm';
import { validate as isUUID } from 'uuid';
import { Product } from '../products/entities';
import { ReorderCategoriesDto } from './dto/reorder-categories.dto';
import { GetCategoriesDto, SortByCategories } from './dto/get-categories.dto';
import { FindOptionsOrder } from 'typeorm';
import { AuditMapperService } from 'src/common/services/audit-mapper.service';

export type CategoryTreeSanitized = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  order: number;
  level: number;
  status?: Category['status'];
  isFeatured: boolean;
  children: CategoryTreeSanitized[];
};

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly dataSource: DataSource,
    private readonly auditMapper: AuditMapperService,
  ) {}

  private stripAuditIds<
    T extends Record<string, unknown> & {
      createdBy?: string | null;
      updatedBy?: string | null;
      deletedBy?: string | null;
    },
  >(obj: T): Omit<T, 'createdBy' | 'updatedBy' | 'deletedBy'> {
    const { createdBy, updatedBy, deletedBy, ...rest } = obj;
    void createdBy;
    void updatedBy;
    void deletedBy;
    return rest;
  }

  private sanitizeTree(node: Category): CategoryTreeSanitized {
    const base = this.stripAuditIds({
      id: node.id,
      name: node.name,
      slug: node.slug,
      description: node.description,
      image: node.image,
      order: node.order,
      level: node.level,
      status: node.status,
      isFeatured: node.isFeatured,
      // intencionalmente sin timestamps (solo se exponen en el principal del findOne)
    });

    return {
      ...base,
      children: (node.children ?? []).map((c) => this.sanitizeTree(c)),
    };
  }

  async create(createCategoryDto: CreateCategoryDto) {
    const { parentId, ...rest } = createCategoryDto;

    if (parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: parentId },
      });

      if (!parent) {
        throw new BadRequestException('Categoría padre no encontrada');
      }

      const childrenCount = await this.categoryRepository.count({
        where: { parent: { id: parentId } },
      });

      const category = this.categoryRepository.create({
        ...rest,
        parent,
        level: parent.level + 1, // ← nivel del padre + 1
        order: childrenCount + 1,
      });

      const saved = await this.categoryRepository.save(category);
      return await this.findOne(saved.id);
    }

    // Sin padre → nivel 0
    const roots = await this.dataSource.getTreeRepository(Category).findRoots();

    const category = this.categoryRepository.create({
      ...rest,
      level: 0,
      order: roots.length + 1,
    });

    const saved = await this.categoryRepository.save(category);
    return await this.findOne(saved.id);
  }

  async findAll(getCategoriesDto: GetCategoriesDto) {
    const {
      limit = 10,
      offset = 0,
      sortBy = 'createdAt',
      order = 'DESC',
      search,
      level,
      status,
      showDeleted = false,
    } = getCategoriesDto;

    const where: FindOptionsWhere<Category> = {};

    if (level !== undefined) {
      where.level = level;
    }

    if (status !== undefined) {
      where.status = status;
    }

    if (search && search.trim() !== '') {
      where.name = ILike(`%${search}%`);
    }

    if (showDeleted) {
      where.deletedAt = Not(IsNull()); // esto es para mostrar los registros eliminados
    }

    const orderOptions: FindOptionsOrder<Category> =
      sortBy === SortByCategories.parent
        ? { parent: { name: order } }
        : { [sortBy]: order.toUpperCase() as 'ASC' | 'DESC' };

    const [categories, total] = await this.categoryRepository.findAndCount({
      relations: {
        parent: true,
        children: true,
      },
      where,
      order: orderOptions,
      take: limit,
      skip: offset,
      withDeleted: showDeleted,
    });

    const audits = await this.auditMapper.resolveList(
      categories.map((c) => ({
        createdBy: c.createdBy,
        updatedBy: c.updatedBy,
        deletedBy: c.deletedBy,
      })),
    );

    return {
      data: categories.map((cat, i) => ({
        ...this.stripAuditIds({
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          image: cat.image,
          order: cat.order,
          level: cat.level,
          status: cat.status,
          isFeatured: cat.isFeatured,
          createdAt: cat.createdAt,
          updatedAt: cat.updatedAt,
          deletedAt: cat.deletedAt,
          parent: cat.parent
            ? {
                id: cat.parent.id,
                name: cat.parent.name,
              }
            : null,
          children: (cat.children ?? []).map((c) => ({
            id: c.id,
            name: c.name,
          })),
          createdBy: cat.createdBy,
          updatedBy: cat.updatedBy,
          deletedBy: cat.deletedBy,
        }),
        audit: audits[i],
      })),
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
    let category: Category | null;
    const queryBuilder = this.categoryRepository.createQueryBuilder('cat');

    if (isUUID(term)) {
      category = await queryBuilder
        .leftJoinAndSelect('cat.parent', 'parent')
        .where('cat.id = :id', { id: term })
        .withDeleted()
        .getOne();
    } else {
      category = await queryBuilder
        .leftJoinAndSelect('cat.parent', 'parent')
        .where('cat.slug = :slug', { slug: term })
        .withDeleted()
        .getOne();
    }

    if (!category) {
      throw new BadRequestException('Categoría no encontrada');
    }

    const children = await this.categoryRepository.find({
      where: { parent: { id: category.id } },
      order: { order: 'ASC' },
    });

    const treeRepo = this.dataSource.getTreeRepository(Category);
    let root: Category;

    if (category.level === 0) {
      root = category;
    } else {
      const ancestors = await treeRepo.findAncestors(category);
      root = ancestors.find((a) => a.level === 0) || category;
    }

    const fullTree = await treeRepo.findDescendantsTree(root);

    // Ordenar recursivamente el árbol
    this.sortTreeRecursively(fullTree);

    const audit = await this.auditMapper.resolve({
      createdBy: category.createdBy,
      updatedBy: category.updatedBy,
      deletedBy: category.deletedBy,
    });

    const categorySanitized = this.stripAuditIds({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      image: category.image,
      order: category.order,
      level: category.level,
      status: category.status,
      isFeatured: category.isFeatured,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
      deletedAt: category.deletedAt,
      createdBy: category.createdBy,
      updatedBy: category.updatedBy,
      deletedBy: category.deletedBy,
    });

    const parentSanitized = category.parent
      ? this.stripAuditIds({
          id: category.parent.id,
          name: category.parent.name,
          slug: category.parent.slug,
          description: category.parent.description,
          image: category.parent.image,
          order: category.parent.order,
          level: category.parent.level,
          status: category.parent.status,
          isFeatured: category.parent.isFeatured,
          createdBy: category.parent.createdBy,
          updatedBy: category.parent.updatedBy,
          deletedBy: category.parent.deletedBy,
        })
      : null;

    return {
      // 1) Categoría principal con auditoría (resuelta a usuarios)
      category: {
        ...categorySanitized,
        audit,
      },
      // 1.1) Padre directo (fuera) - sin auditoría
      parent: parentSanitized,
      // 2) Hijos directos SIN auditoría (sin IDs raw)
      children: children.map((c) =>
        this.stripAuditIds({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          image: c.image,
          order: c.order,
          level: c.level,
          status: c.status,
          isFeatured: c.isFeatured,
        }),
      ),
      // 3) Árbol completo desde la raíz, sanitizado y ordenado
      fullTree: this.sanitizeTree(fullTree),
    };
  }

  async findForest() {
    const treeRepo = this.dataSource.getTreeRepository(Category);
    const trees = await treeRepo.findTrees();

    for (const t of trees) {
      this.sortTreeRecursively(t);
    }

    return {
      data: trees.map((t) => this.sanitizeTree(t)),
    };
  }

  private sortTreeRecursively(node: Category) {
    if (node.children && node.children.length > 0) {
      node.children.sort((a, b) => a.order - b.order);
      node.children.forEach((child) => this.sortTreeRecursively(child));
    }
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    const { parentId, ...rest } = updateCategoryDto;
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const category = await queryRunner.manager.findOne(Category, {
        where: { id },
        relations: ['parent'],
      });

      if (!category) {
        throw new NotFoundException(`Category con id ${id} no encontrado`);
      }

      const oldParentId = category.parent?.id || null;
      const oldLevel = category.level;

      // Actualizar campos básicos
      Object.assign(category, rest);

      // Si se está cambiando el parent
      if (parentId !== undefined && oldParentId !== parentId) {
        if (parentId === id) {
          throw new BadRequestException(
            'Una categoría no puede ser su propio padre',
          );
        }

        const treeRepo = queryRunner.manager.getTreeRepository(Category);
        const descendants = await treeRepo.findDescendants(category);

        let newLevel: number;

        if (parentId) {
          const parent = await queryRunner.manager.findOne(Category, {
            where: { id: parentId },
          });

          if (!parent) {
            throw new BadRequestException('Categoría padre no encontrada');
          }

          // Validar ciclos
          const isCycle = descendants.some((d) => d.id === parentId);

          if (isCycle) {
            throw new BadRequestException(
              'No se puede asignar un descendiente como padre (ciclo detectado)',
            );
          }

          category.parent = parent;
          newLevel = parent.level + 1;
        } else {
          // Importante: asignar explícitamente null para que TypeORM persista NULL
          // en la FK del padre (delete no genera UPDATE de la relación).
          category.parent = null;
          newLevel = 0;
        }

        category.level = newLevel;

        // Ajuste de niveles optimizado
        const levelDifference = newLevel - oldLevel;

        if (levelDifference !== 0) {
          const descendantIds = descendants
            .filter((d) => d.id !== category.id)
            .map((d) => d.id);

          if (descendantIds.length > 0) {
            // IMPORTANTE:
            // Usamos UPDATE directo para no disparar el AuditSubscriber (event.entity suele ser undefined),
            // evitando que se “marque” al usuario actual como quien actualizó todos los descendientes.
            await queryRunner.manager
              .createQueryBuilder()
              .update(Category)
              .set({
                level: () => `"level" + ${levelDifference}`,
              })
              .whereInIds(descendantIds)
              .execute();
          }
        }

        // Calcular nuevo order
        const newSiblingsCount = await queryRunner.manager.count(Category, {
          where: parentId ? { parent: { id: parentId } } : { parent: IsNull() },
        });
        category.order = newSiblingsCount + 1;
      }

      // Guardar categoría principal
      const savedCategory = await queryRunner.manager.save(Category, category);

      // Reordenar hermanos anteriores
      if (parentId !== undefined && oldParentId !== parentId) {
        const oldSiblings = await queryRunner.manager.find(Category, {
          where: oldParentId
            ? { parent: { id: oldParentId } }
            : { parent: IsNull() },
          order: { order: 'ASC' },
        });

        for (let i = 0; i < oldSiblings.length; i++) {
          oldSiblings[i].order = i + 1;
        }

        await queryRunner.manager.save(Category, oldSiblings);
      }

      await queryRunner.commitTransaction();

      return await this.findOne(savedCategory.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async remove(id: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const category = await queryRunner.manager.findOne(Category, {
        where: { id },
        relations: ['children', 'parent'], // añadir products
      });

      if (!category) {
        throw new NotFoundException(`Category con id ${id} no encontrado`);
      }

      if (category.children && category.children.length > 0) {
        throw new BadRequestException(
          'No se puede eliminar una categoría que tiene subcategorías. Elimínalas primero o inactiva la categoría.',
        );
      }

      const productsCount = await this.productRepository.count({
        where: { productCategories: { category: { id } } },
      });

      if (productsCount > 0) {
        throw new BadRequestException(
          'No se puede eliminar una categoría que tiene productos asociados. Desasócialos primero o inactiva la categoría.',
        );
      }

      const parentId = category.parent?.id || null;

      category.name = `${category.name}-ELIMINADO-${category.id}`;
      category.slug = `${category.slug}-eliminado-${category.id}`;
      category.order = 0;

      await queryRunner.manager.softRemove(Category, category);
      await queryRunner.manager.save(Category, category);

      // Reordenar hermanos para eliminar huecos
      const siblings = await queryRunner.manager.find(Category, {
        where: parentId ? { parent: { id: parentId } } : { parent: IsNull() },
        order: { order: 'ASC' },
      });

      // IMPORTANTE:
      // Reordenar con UPDATE directo para no disparar AuditSubscriber y no ensuciar `updatedBy`
      // en categorías hermanas por un reordenamiento derivado del delete.
      for (let i = 0; i < siblings.length; i++) {
        await queryRunner.manager.update(
          Category,
          { id: siblings[i].id },
          { order: i + 1 },
        );
      }

      await queryRunner.commitTransaction();

      const audit = await this.auditMapper.resolve({
        deletedBy: category.deletedBy,
      });

      const deletedBy = audit.deletedBy;

      return {
        success: true,
        message: `La categoría ha sido eliminada correctamente`,
        category: {
          id,
          name: category.name,
          slug: category.slug,
          deletedAt: category.deletedAt,
          deletedBy,
        },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // aqui crearemos un metodo para obtener el mayor level de todas las categorias de la base de datos
  async getMaxLevel() {
    const result = await this.categoryRepository
      .createQueryBuilder('cat')
      .select('MAX(cat.level)', 'maxLevel')
      .getRawOne<{ maxLevel: number }>();

    return result?.maxLevel ?? 0;
  }

  async reorder(reorderDto: ReorderCategoriesDto) {
    const { categoryIds } = reorderDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const categories = await queryRunner.manager.find(Category, {
        where: { id: In(categoryIds) },
        relations: ['parent'],
      });

      if (categories.length !== categoryIds.length) {
        throw new BadRequestException(
          'Algunas categorías no fueron encontradas',
        );
      }

      const firstParentId = categories[0].parent?.id || null;
      const allSameParent = categories.every(
        (cat) => (cat.parent?.id || null) === firstParentId,
      );

      if (!allSameParent) {
        throw new BadRequestException(
          'Solo se pueden reordenar categorías del mismo nivel y mismo padre',
        );
      }

      const firstLevel = categories[0].level;
      const allSameLevel = categories.every((cat) => cat.level === firstLevel);

      if (!allSameLevel) {
        throw new BadRequestException(
          'Solo se pueden reordenar categorías del mismo nivel',
        );
      }

      // Obtener TODAS las categorías hermanas (mismo padre)
      const allSiblings = await queryRunner.manager.find(Category, {
        where: firstParentId
          ? { parent: { id: firstParentId } }
          : { parent: IsNull() },
        order: { order: 'ASC' },
      });

      // Separar las que se están reordenando de las que no
      const categoriesToReorder = categoryIds
        .map((id) => allSiblings.find((cat) => cat.id === id))
        .filter(Boolean);

      const categoriesNotReordered = allSiblings.filter(
        (cat) => !categoryIds.includes(cat.id),
      );

      // Asignar orden: primero las reordenadas según el array, luego las demás
      let currentOrder = 1;

      for (const id of categoryIds) {
        const category = categoriesToReorder.find((cat) => cat?.id === id);
        if (category) {
          // UPDATE directo para no disparar AuditSubscriber (evitar updatedBy "en cascada")
          await queryRunner.manager.update(
            Category,
            { id: category.id },
            { order: currentOrder++ },
          );
        }
      }

      for (const category of categoriesNotReordered) {
        await queryRunner.manager.update(
          Category,
          { id: category.id },
          { order: currentOrder++ },
        );
      }

      await queryRunner.commitTransaction();

      // devolver el estado final ordenado (sin forzar updatedBy vía save masivo)
      return await this.categoryRepository.find({
        where: firstParentId
          ? { parent: { id: firstParentId } }
          : { parent: IsNull() },
        order: { order: 'ASC' },
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
