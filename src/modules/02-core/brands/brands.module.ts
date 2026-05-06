import { Module } from '@nestjs/common';
import { BrandsService } from './brands.service';
import { BrandsController } from './brands.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Brand } from './entities/brand.entity';
import { AuthModule } from '../../01-identity/auth/auth.module';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [TypeOrmModule.forFeature([Brand]), AuthModule, CommonModule],
  controllers: [BrandsController],
  providers: [BrandsService],
})
export class BrandsModule {}
