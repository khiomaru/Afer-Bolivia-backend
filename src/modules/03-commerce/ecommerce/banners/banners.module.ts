import { Module } from '@nestjs/common';
import { BannersService } from './banners.service';
import { BannersController } from './banners.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Banner } from './entities/banner.entity';
import { BannerProduct } from './entities/banner-product.entity';
import { BannerCategory } from './entities/banner-category.entity';
import { BannerBrand } from './entities/banner-brand.entity';

import { CommonModule } from 'src/common/common.module';
import { AuthModule } from 'src/modules/01-identity/auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Banner,
      BannerProduct,
      BannerCategory,
      BannerBrand,
    ]),
    CommonModule,
    AuthModule,
  ],
  controllers: [BannersController],
  providers: [BannersService],
})
export class BannersModule {}
