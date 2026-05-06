import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Product } from './product.entity';
import { AuditBaseEntity } from 'src/common/entities/audit-base.entity';

@Entity('product_specifications')
export class ProductSpecification extends AuditBaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  group: string;

  @Column('text')
  descriptionSpecifications: string;

  @Column('integer')
  order: number;

  @ManyToOne(() => Product, (product) => product.specifications)
  product: Product;
}
