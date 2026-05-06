import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto, UpdateProductDto, GetProductsDto } from './dto';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { validate as isUUID } from 'uuid';
import {
  ProductImage,
  ProductSpecification,
  ProductCategory,
  ProductVideo,
} from './entities';
import { SortByProducts } from './dto/get-products.dto';
import { Brand } from '../brands/entities/brand.entity';
import { Category } from '../categories/entities/category.entity';
import { AuditMapperService } from 'src/common/services/audit-mapper.service';
// import Decimal from 'decimal.js';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
    private readonly dataSource: DataSource,
    @InjectRepository(ProductSpecification)
    private readonly productSpecificationRepository: Repository<ProductSpecification>,
    @InjectRepository(ProductVideo)
    private readonly productVideoRepository: Repository<ProductVideo>,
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

  private sanitizeProduct(product: Product) {
    const {
      productCategories,
      images,
      videos,
      specifications,
      createdBy,
      updatedBy,
      deletedBy,
      ...rest
    } = product;

    const base = this.stripAuditIds({
      ...rest,
      createdBy,
      updatedBy,
      deletedBy,
    });

    return {
      ...base,
      categories: productCategories?.map((pc) => pc.category) || [],
      images: (images ?? []).map((img) =>
        this.stripAuditIds({
          ...img,
          createdBy: img.createdBy,
          updatedBy: img.updatedBy,
          deletedBy: img.deletedBy,
        }),
      ),
      videos: (videos ?? []).map((vid) =>
        this.stripAuditIds({
          ...vid,
          createdBy: vid.createdBy,
          updatedBy: vid.updatedBy,
          deletedBy: vid.deletedBy,
        }),
      ),
      specifications: (specifications ?? []).map((spec) =>
        this.stripAuditIds({
          ...spec,
          createdBy: spec.createdBy,
          updatedBy: spec.updatedBy,
          deletedBy: spec.deletedBy,
        }),
      ),
    };
  }

  async create(createProductDto: CreateProductDto) {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const {
        images = [],
        videos = [],
        specifications = [],
        categoryIds = [],
        brandId,
        ...productDetails
      } = createProductDto;

      // esto es para verificar si existe o no las categorias o la marca

      const brand = await queryRunner.manager.findOneBy(Brand, {
        id: brandId,
      });

      if (!brand) {
        throw new NotFoundException(`La marca con id ${brandId} no existe`);
      }

      const categories = await queryRunner.manager.findBy(Category, {
        id: In(categoryIds),
      });

      const foundIds = categories.map((c) => c.id);

      const notFoundIds = categoryIds.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        throw new NotFoundException(
          `Las siguientes categorías no existen: ${notFoundIds.join(', ')}`,
        );
      }

      const product = queryRunner.manager.create(Product, {
        ...productDetails,
        brand: { id: brandId },

        images: images.map((image) =>
          queryRunner.manager.create(ProductImage, image),
        ),

        videos: videos.map((video) =>
          queryRunner.manager.create(ProductVideo, video),
        ),

        specifications: specifications.map((specification) =>
          queryRunner.manager.create(ProductSpecification, specification),
        ),

        productCategories: categoryIds.map((id) =>
          queryRunner.manager.create(ProductCategory, {
            category: { id },
          }),
        ),
      });

      await queryRunner.manager.save(product);

      await queryRunner.commitTransaction();
      return await this.findOne(product.id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(getProductsDto: GetProductsDto) {
    const {
      limit = 10,
      offset = 0,
      search,
      status,
      categoryId,
      brandId,
      order = 'DESC',
      sortBy = 'createdAt',
      showDeleted = false,
    } = getProductsDto;

    // Construir el query base
    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.images', 'images')
      .leftJoinAndSelect('product.videos', 'videos')
      .leftJoinAndSelect('product.specifications', 'specifications')
      .leftJoinAndSelect('product.productCategories', 'productCategories')
      .leftJoinAndSelect('productCategories.category', 'category')
      .leftJoinAndSelect('product.brand', 'brand');

    // Aplicar filtros
    if (search && search.trim() !== '') {
      queryBuilder.andWhere(
        'product.title ILIKE :search OR product.sku ILIKE :search',
        {
          search: `%${search}%`,
        },
      );
    }

    if (status !== undefined) {
      queryBuilder.andWhere('product.status = :status', { status });
    }

    if (brandId) {
      queryBuilder.andWhere('brand.id = :brandId', { brandId });
    }

    if (categoryId) {
      queryBuilder.andWhere('category.id = :categoryId', { categoryId });
    }

    if (showDeleted) {
      queryBuilder.withDeleted();
      queryBuilder.andWhere('product.deletedAt IS NOT NULL');
    }

    const orderDirection = order.toUpperCase() as 'ASC' | 'DESC';
    // Ordenamiento principal del producto
    if (sortBy === SortByProducts.brand) {
      queryBuilder.orderBy('brand.name', orderDirection);
    } else if (sortBy === SortByProducts.category) {
      queryBuilder.orderBy('category.name', orderDirection);
    } else {
      queryBuilder.orderBy(`product.${sortBy}`, orderDirection);
    }

    // CRÍTICO: Ordenamiento de las relaciones
    queryBuilder
      .addOrderBy('images.order', 'ASC')
      .addOrderBy('videos.order', 'ASC')
      .addOrderBy('specifications.order', 'ASC');

    // Paginación y ejecución
    const [products, total] = await queryBuilder
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const audits = await this.auditMapper.resolveList(
      products.map((p) => ({
        createdBy: p.createdBy,
        updatedBy: p.updatedBy,
        deletedBy: p.deletedBy,
      })),
    );

    return {
      data: products.map((p, i) => ({
        ...this.sanitizeProduct(p),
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
    let product: Product | null;

    const queryBuilder = this.productRepository
      .createQueryBuilder('prod')
      .leftJoinAndSelect('prod.images', 'images')
      .leftJoinAndSelect('prod.videos', 'videos')
      .leftJoinAndSelect('prod.specifications', 'specifications')
      .leftJoinAndSelect('prod.brand', 'brand')
      .leftJoinAndSelect('prod.productCategories', 'productCategories')
      .leftJoinAndSelect('productCategories.category', 'category')
      .orderBy('images.order', 'ASC')
      .addOrderBy('videos.order', 'ASC')
      .addOrderBy('specifications.order', 'ASC');

    queryBuilder.withDeleted();

    if (isUUID(term)) {
      product = await queryBuilder
        .where('prod.id = :id', { id: term })
        .getOne();
    } else {
      product = await queryBuilder
        .where('LOWER(prod.title) = LOWER(:term) OR prod.slug = :term', {
          term: term.toLowerCase(),
        })
        .getOne();
    }

    if (!product) {
      throw new NotFoundException(`Product con ${term} no encontrado`);
    }

    const audit = await this.auditMapper.resolve({
      createdBy: product.createdBy,
      updatedBy: product.updatedBy,
      deletedBy: product.deletedBy,
    });

    return {
      ...this.sanitizeProduct(product),
      audit,
    };
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    const {
      images,
      videos,
      specifications,
      categoryIds,
      brandId,
      ...toUpdate
    } = updateProductDto;

    const product = await this.productRepository.preload({
      id,
      ...toUpdate,
      brand: brandId ? { id: brandId } : undefined,
    });

    if (!product) {
      throw new NotFoundException(`Product con id ${id} no encontrado`);
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Solo actualizar imágenes si se envió el campo images en el DTO
      if (images !== undefined) {
        const currentImages = await queryRunner.manager.find(ProductImage, {
          where: { product: { id } },
          order: { order: 'ASC' },
        });

        const currentImagesMap = new Map<string, ProductImage>(
          currentImages.map((img) => [img.id, img]),
        );

        const imagesToKeep: ProductImage[] = [];

        for (const imgDto of images) {
          if (imgDto.id && currentImagesMap.has(imgDto.id)) {
            const existingImage = currentImagesMap.get(imgDto.id);
            if (existingImage) {
              existingImage.order = imgDto.order;
              imagesToKeep.push(existingImage);
              currentImagesMap.delete(imgDto.id);
            }
          } else {
            const newImage = this.productImageRepository.create({
              url: imgDto.url,
              order: imgDto.order,
              product: product,
            });
            imagesToKeep.push(newImage);
          }
        }

        const imagesToRemove = Array.from(currentImagesMap.values());
        if (imagesToRemove.length > 0) {
          await queryRunner.manager.softRemove(ProductImage, imagesToRemove);
        }
        if (imagesToKeep.length > 0) {
          await queryRunner.manager.save(ProductImage, imagesToKeep);
        }
      }

      if (videos !== undefined) {
        const currentVideos = await queryRunner.manager.find(ProductVideo, {
          where: { product: { id } },
          order: { order: 'ASC' },
        });

        const currentVideosMap = new Map<string, ProductVideo>(
          currentVideos.map((vid) => [vid.id, vid]),
        );

        const videosToKeep: ProductVideo[] = [];

        for (const vidDto of videos) {
          if (vidDto.id && currentVideosMap.has(vidDto.id)) {
            const existingVideo = currentVideosMap.get(vidDto.id);
            if (existingVideo) {
              existingVideo.order = vidDto.order;
              videosToKeep.push(existingVideo);
              currentVideosMap.delete(vidDto.id);
            }
          } else {
            const newVideo = this.productVideoRepository.create({
              url: vidDto.url,
              order: vidDto.order,
              product: product,
            });
            videosToKeep.push(newVideo);
          }
        }

        const videosToRemove = Array.from(currentVideosMap.values());
        if (videosToRemove.length > 0) {
          await queryRunner.manager.softRemove(ProductVideo, videosToRemove);
        }
        if (videosToKeep.length > 0) {
          await queryRunner.manager.save(ProductVideo, videosToKeep);
        }
      }

      if (specifications !== undefined) {
        const currentSpecs = await queryRunner.manager.find(
          ProductSpecification,
          { where: { product: { id } } },
        );

        const currentSpecsMap = new Map<string, ProductSpecification>(
          currentSpecs.map((spec) => [spec.id, spec]),
        );

        const specsToKeep: ProductSpecification[] = [];

        for (const specDto of specifications) {
          if (specDto.id && currentSpecsMap.has(specDto.id)) {
            const existingSpec = currentSpecsMap.get(specDto.id);
            if (existingSpec) {
              existingSpec.group = specDto.group;
              existingSpec.descriptionSpecifications =
                specDto.descriptionSpecifications;
              existingSpec.order = specDto.order;
              specsToKeep.push(existingSpec);
              currentSpecsMap.delete(specDto.id);
            }
          } else {
            const newSpec = this.productSpecificationRepository.create({
              group: specDto.group,
              descriptionSpecifications: specDto.descriptionSpecifications,
              order: specDto.order,
              product: product,
            });
            specsToKeep.push(newSpec);
          }
        }

        const specsToRemove = Array.from(currentSpecsMap.values());
        if (specsToRemove.length > 0) {
          await queryRunner.manager.softRemove(
            ProductSpecification,
            specsToRemove,
          );
        }
        if (specsToKeep.length > 0) {
          await queryRunner.manager.save(ProductSpecification, specsToKeep);
        }
      }

      if (categoryIds !== undefined) {
        const currentProductCategories = await queryRunner.manager.find(
          ProductCategory,
          { where: { product: { id } }, relations: { category: true } },
        );

        const incomingCategoryIds = new Set(categoryIds);
        const existingCategoryIds = new Set(
          currentProductCategories.map((pc) => pc.category.id),
        );

        const toAdd = categoryIds.filter((c) => !existingCategoryIds.has(c));
        if (toAdd.length > 0) {
          const newProductCategories = toAdd.map((c) =>
            queryRunner.manager.create(ProductCategory, {
              product,
              category: { id: c },
            }),
          );
          await queryRunner.manager.save(ProductCategory, newProductCategories);
        }

        const toRemove = currentProductCategories.filter(
          (pc) => !incomingCategoryIds.has(pc.category.id),
        );
        if (toRemove.length > 0) {
          await queryRunner.manager.softRemove(ProductCategory, toRemove);
        }
      }

      if (
        images !== undefined ||
        videos !== undefined ||
        specifications !== undefined ||
        categoryIds !== undefined
      ) {
        // Forzar la actualización de la fecha si procesamos arreglos relacionales externos
        product.updatedAt = new Date();
      }

      // Guardar el producto actualizado
      await queryRunner.manager.save(Product, product);

      // Commit de la transacción
      await queryRunner.commitTransaction();

      // Retornar el producto en el mismo formato que findOne (sanitizado + audit)
      return await this.findOne(id);
    } catch (error) {
      // Rollback en caso de error
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      // Liberar el queryRunner
      await queryRunner.release();
    }
  }

  async remove(id: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    // 1. Buscar el producto dentro de la transacción
    const product = await queryRunner.manager.findOne(Product, {
      where: { id },
      // No cargar relaciones: evitamos cualquier cascada accidental
    });

    if (!product) {
      await queryRunner.release();
      throw new NotFoundException(`Product con id ${id} no encontrado`);
    }

    // 2. Alterar el slug y sku para evitar conflictos Unique al crear nuevos con el mismo nombre
    product.slug = `${product.slug}-eliminado-${product.id}`;
    product.sku = `${product.sku}-eliminado-${product.id}`;

    // 3. Guardar los cambios de texto en la base de datos primero
    await queryRunner.manager.save(Product, product);

    // 4. Hacer el soft delete SOLO del producto (sin cascada)
    await queryRunner.manager.softRemove(Product, product);

    // 5. Commit de la transacción
    await queryRunner.commitTransaction();
    await queryRunner.release();

    await queryRunner.commitTransaction();
    await queryRunner.release();

    return await this.findOne(id);

    // const deletedProduct = await this.productRepository
    //   .createQueryBuilder('prod')
    //   .leftJoinAndSelect('prod.images', 'images')
    //   .where('prod.id = :id', { id })
    //   .orderBy('images.order', 'ASC')
    //   .getOne();

    // return deletedProduct;
  }
}
