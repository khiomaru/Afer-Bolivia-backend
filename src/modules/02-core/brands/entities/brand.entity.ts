import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Product } from '../../products/entities/product.entity';
import { GeneralStatus } from 'src/common/constants/general-status.enum';
import { generateSlug } from 'src/common/utils/slug.util';
import { AuditBaseEntity } from 'src/common/entities/audit-base.entity';

@Entity('brands')
export class Brand extends AuditBaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', unique: true })
  name: string;

  @Column({ type: 'varchar', unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'varchar', nullable: true })
  image?: string;

  @Column({ type: 'boolean', default: false })
  isFeatured: boolean;

  @Column('integer', { default: 0 })
  order: number;

  @Column({
    type: 'enum',
    enum: GeneralStatus,
    default: GeneralStatus.ACTIVE,
  })
  status: GeneralStatus;

  @OneToMany(() => Product, (product) => product.brand)
  products: Product[];

  @BeforeInsert()
  @BeforeUpdate()
  checkSlug() {
    if (!this.slug || this.slug.trim() === '') {
      this.slug = this.name;
    }
    this.slug = generateSlug(this.slug);
  }
}
