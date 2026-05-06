import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  Index,
} from 'typeorm';
import { Banner } from './banner.entity';
import { Brand } from 'src/modules/02-core/brands/entities/brand.entity';

@Entity('banner_brands')
@Index(['bannerId', 'brandId'], { unique: true })
export class BannerBrand {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  bannerId: string;

  @ManyToOne(() => Banner, (banner) => banner.brands, {
    onDelete: 'CASCADE',
  })
  banner: Banner;

  @Column('uuid')
  brandId: string;

  @ManyToOne(() => Brand, {
    onDelete: 'CASCADE',
  })
  brand: Brand;
}
