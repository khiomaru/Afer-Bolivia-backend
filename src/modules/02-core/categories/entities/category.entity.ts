import { GeneralStatus } from 'src/common/constants/general-status.enum';
import { generateSlug } from 'src/common/utils/slug.util';
import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Tree,
  TreeChildren,
  TreeParent,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { ProductCategory } from '../../products/entities/product-category.entity';

@Entity({ name: 'categories' })
@Tree('closure-table')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text', { unique: true })
  name: string;

  @Column('text', { unique: true })
  slug: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column('text', { nullable: true })
  image?: string;

  @Column('integer', { nullable: false })
  order: number;

  @Column('integer', { nullable: false })
  level: number;

  @Column({
    type: 'enum',
    enum: GeneralStatus,
    default: GeneralStatus.ACTIVE,
  })
  status?: GeneralStatus;

  @Column('boolean', { default: false })
  isFeatured: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  // Auditoría: quién realizó cada operación
  @Column({ type: 'uuid', nullable: true, default: null })
  createdBy?: string | null;

  @Column({ type: 'uuid', nullable: true, default: null })
  updatedBy?: string | null;

  @Column({ type: 'uuid', nullable: true, default: null })
  deletedBy?: string | null;

  @TreeParent()
  parent?: Category | null;

  @TreeChildren()
  children?: Category[];

  @OneToMany(
    () => ProductCategory,
    (productCategory) => productCategory.category,
  )
  productCategories?: ProductCategory[];

  @BeforeInsert()
  @BeforeUpdate()
  checkSlug() {
    if (!this.slug || this.slug.trim() === '') {
      this.slug = this.name;
    }
    this.slug = generateSlug(this.slug);
  }
}
