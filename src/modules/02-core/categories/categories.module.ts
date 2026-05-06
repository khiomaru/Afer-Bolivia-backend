import { Module } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CategoriesController } from './categories.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import { Product, ProductCategory } from '../products/entities';
import { AuthModule } from '../../01-identity/auth/auth.module';

import { CommonModule } from 'src/common/common.module';

@Module({
  controllers: [CategoriesController],
  providers: [CategoriesService],
  imports: [
    TypeOrmModule.forFeature([Category, Product, ProductCategory]),
    AuthModule,
    CommonModule,
  ],
})
export class CategoriesModule {}
