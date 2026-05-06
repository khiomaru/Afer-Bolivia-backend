import {
  DeleteDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Product } from './product.entity';
import { Category } from '../../categories/entities/category.entity';

@Entity('product_categories')
export class ProductCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @DeleteDateColumn({ select: false })
  deletedAt: Date;

  @ManyToOne(() => Product, (product) => product.productCategories)
  product: Product;

  @ManyToOne(() => Category, (category) => category.productCategories)
  category: Category;
}
