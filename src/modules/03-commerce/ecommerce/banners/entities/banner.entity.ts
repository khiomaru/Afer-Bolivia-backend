import { AuditBaseEntity } from 'src/common/entities/audit-base.entity';
import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BannerProduct } from './banner-product.entity';
import { BannerCategory } from './banner-category.entity';
import { BannerBrand } from './banner-brand.entity';

@Entity()
@Index(['isActive'])
export class Banner extends AuditBaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // CONTENIDO PRINCIPAL
  @Column('text')
  title: string;

  @Column('text', { nullable: true })
  description?: string;

  // VISUAL
  @Column('text')
  image: string;

  // CTA (esto sí es correcto mantenerlo)
  @Column('text', { nullable: true })
  ctaLabel?: string;

  @Column('text', { nullable: true })
  ctaUrl?: string;

  // UI CONTROL
  @Column('int', { default: 0 })
  order: number;

  @Column('boolean', { default: true })
  isActive: boolean;

  // PUBLICACIÓN
  @Column({ type: 'timestamp', nullable: true })
  startsAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  endsAt?: Date;

  // RELACIONES
  @OneToMany(() => BannerProduct, (bp) => bp.banner, { cascade: true })
  products: BannerProduct[];

  @OneToMany(() => BannerCategory, (bc) => bc.banner, { cascade: true })
  categories: BannerCategory[];

  @OneToMany(() => BannerBrand, (bb) => bb.banner, { cascade: true })
  brands: BannerBrand[];
}
