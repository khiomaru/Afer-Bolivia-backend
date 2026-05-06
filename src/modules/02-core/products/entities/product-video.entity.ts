import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Product } from './product.entity';
import { AuditBaseEntity } from 'src/common/entities/audit-base.entity';

@Entity('product_videos')
export class ProductVideo extends AuditBaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text', { nullable: false })
  url: string;

  @Column('integer', { nullable: false })
  order: number;

  @ManyToOne(() => Product, (product) => product.videos)
  product: Product;
}
