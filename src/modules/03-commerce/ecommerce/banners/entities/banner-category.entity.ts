import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  Index,
} from 'typeorm';
import { Banner } from './banner.entity';
import { Category } from 'src/modules/02-core/categories/entities/category.entity';

@Entity('banner_categories')
@Index(['bannerId', 'categoryId'], { unique: true })
export class BannerCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  bannerId: string;

  @ManyToOne(() => Banner, (banner) => banner.categories, {
    onDelete: 'CASCADE',
  })
  banner: Banner;

  @Column('uuid')
  categoryId: string;

  @ManyToOne(() => Category, {
    onDelete: 'CASCADE',
  })
  category: Category;
}
