import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { GeneralStatus } from 'src/common/constants/general-status.enum';
import { ProductImage } from './product-image.entity';
import { ProductSpecification } from './product-specification.entity';
import { ProductCategory } from './product-category.entity';
import { Brand } from '../../brands/entities/brand.entity';
import { generateSlug } from 'src/common/utils/slug.util';
import { ProductVideo } from './product-video.entity';
import { AuditBaseEntity } from 'src/common/entities/audit-base.entity';

@Entity('products')
export class Product extends AuditBaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  title: string;

  @Column('text', { unique: true })
  sku: string;

  @Column({ unique: true })
  slug: string;

  // Comercial
  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  price: string;

  // // Presentacion (landing/vitrina)
  // @Column({ type: 'text', nullable: true })
  // presentationTitle: string;

  // @Column({ type: 'text', nullable: true })
  // presentationSummary: string;

  // @Column({ type: 'text', nullable: true })
  // presentationMessage: string;

  @Column({ type: 'boolean', default: false })
  isFeatured: boolean;

  // @Column({ type: 'text', nullable: true })
  // imageSlide?: string;

  @Column({ type: 'boolean', default: false })
  isNew: boolean;

  @Column({ type: 'boolean', default: false })
  isTrending: boolean;

  // Contenido basico
  @Column({ type: 'text', nullable: true })
  specificationsSummary: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text' })
  features: string;

  // estado del producto
  @Column({
    type: 'enum',
    enum: GeneralStatus,
    default: GeneralStatus.ACTIVE,
  })
  status: GeneralStatus;

  // Inventario
  @Column({ type: 'integer', default: 0 })
  minStock: number;
  @Column({ type: 'integer', default: 0 })
  maxStock: number;
  @Column({ type: 'integer', default: 0 })
  currentStock: number;

  // Garantía
  @Column({ type: 'integer', default: 0 })
  warrantyMonths: number;
  @Column({ type: 'text', nullable: true })
  warrantyDescription: string;

  @OneToMany(() => ProductImage, (image) => image.product, {
    cascade: ['insert', 'update'],
    eager: true,
  })
  images?: ProductImage[];

  @OneToMany(
    () => ProductSpecification,
    (specification) => specification.product,
    {
      cascade: ['insert', 'update'],
      eager: true,
    },
  )
  specifications?: ProductSpecification[];

  @OneToMany(
    () => ProductCategory,
    (productCategory) => productCategory.product,
    { cascade: ['insert', 'update'] },
  )
  productCategories?: ProductCategory[];

  @ManyToOne(() => Brand, (brand) => brand.products)
  brand: Brand;

  @OneToMany(() => ProductVideo, (video) => video.product, {
    cascade: ['insert', 'update'],
    eager: true,
  })
  videos?: ProductVideo[];

  @BeforeInsert()
  @BeforeUpdate()
  checkSlug() {
    if (!this.slug || this.slug.trim() === '') {
      this.slug = this.title;
    }

    this.slug = generateSlug(this.slug, this.sku);
  }
}
