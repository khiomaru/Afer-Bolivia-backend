import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product, ProductImage, ProductVideo } from './entities';
import { ProductSpecification } from './entities/product-specification.entity';
import { ProductCategory } from './entities/product-category.entity';
import { AuthModule } from '../../01-identity/auth/auth.module';
import { CommonModule } from 'src/common/common.module';

@Module({
  controllers: [ProductsController],
  providers: [ProductsService],
  imports: [
    TypeOrmModule.forFeature([
      Product,
      ProductImage,
      ProductSpecification,
      ProductCategory,
      ProductVideo,
    ]),
    AuthModule,
    CommonModule,
  ],
  exports: [ProductsService],
})
export class ProductsModule {}
