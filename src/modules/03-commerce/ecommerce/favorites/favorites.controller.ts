import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import { Auth } from 'src/modules/01-identity/auth/decorators/auth.decorator';
import { GetUser } from 'src/modules/01-identity/auth/decorators/get-user.decorator';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Favorites')
@Controller('favorites')
@Auth()
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  // Obtener todos los favoritos del usuario
  @Auth()
  @Get()
  findAll(@GetUser('id') userId: string) {
    return this.favoritesService.findAllByUser(userId);
  }

  // Obtener solo los IDs de productos favoritos
  @Auth()
  @Get('ids')
  getFavoriteIds(@GetUser('id') userId: string) {
    return this.favoritesService.getFavoriteProductIds(userId);
  }

  // Verificar si un producto está en favoritos
  @Auth()
  @Get('check/:productId')
  checkFavorite(
    @GetUser('id') userId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.favoritesService.isInFavorites(userId, productId);
  }

  // Contar favoritos del usuario
  @Auth()
  @Get('count')
  countFavorites(@GetUser('id') userId: string) {
    return this.favoritesService.countByUser(userId);
  }

  // Agregar producto a favoritos
  @Auth()
  @Post(':productId')
  addToFavorites(
    @GetUser('id') userId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.favoritesService.addToFavorites(userId, productId);
  }

  // Remover de favoritos
  @Auth()
  @Delete(':productId')
  removeFromFavorites(
    @GetUser('id') userId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.favoritesService.removeFromFavorites(userId, productId);
  }
}
