import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  Index,
} from 'typeorm';
import { Banner } from './banner.entity';
import { Product } from 'src/modules/02-core/products/entities';

@Entity('banner_products')
@Index(['bannerId', 'productId'], { unique: true })
export class BannerProduct {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  bannerId: string;

  @ManyToOne(() => Banner, (banner) => banner.products, {
    onDelete: 'CASCADE',
  })
  banner: Banner;

  @Column('uuid')
  productId: string;

  @ManyToOne(() => Product, {
    onDelete: 'CASCADE',
  })
  product: Product;
}
