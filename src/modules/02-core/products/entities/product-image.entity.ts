import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Product } from './product.entity';
import { AuditBaseEntity } from 'src/common/entities/audit-base.entity';

@Entity('product_images')
export class ProductImage extends AuditBaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text', { nullable: false })
  url: string;

  // autoincremental para el orden de las imagenes
  @Column('integer', { nullable: false })
  order: number;

  @ManyToOne(() => Product, (product) => product.images)
  product: Product;
}
