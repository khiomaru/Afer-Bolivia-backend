import { Module } from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import { FavoritesController } from './favorites.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Favorite } from './entities/favorite.entity';
import { Product } from 'src/modules/02-core/products/entities';
import { AuthModule } from 'src/modules/01-identity/auth/auth.module';
import { UsersModule } from 'src/modules/01-identity/users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Favorite, Product]),
    AuthModule,
    UsersModule,
  ],
  controllers: [FavoritesController],
  providers: [FavoritesService],
})
export class FavoritesModule {}
