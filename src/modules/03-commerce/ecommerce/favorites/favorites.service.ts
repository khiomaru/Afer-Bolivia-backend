// favorites.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from './entities/favorite.entity';
import { Product } from '../../../02-core/products/entities';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private readonly favoritesRepo: Repository<Favorite>,
    @InjectRepository(Product)
    private readonly productsRepo: Repository<Product>,
  ) {}

  // Agregar producto a favoritos
  async addToFavorites(userId: string, productId: string) {
    // Verificar que el producto existe
    const product = await this.productsRepo.findOne({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

    // Verificar si ya está en favoritos
    const existing = await this.favoritesRepo.findOne({
      where: { userId, productId },
    });

    if (existing) {
      throw new ConflictException('El producto ya está en favoritos');
    }

    // Crear favorito
    const favorite = this.favoritesRepo.create({
      userId,
      productId,
    });

    return this.favoritesRepo.save(favorite);
  }

  // Remover de favoritos
  async removeFromFavorites(userId: string, productId: string) {
    const favorite = await this.favoritesRepo.findOne({
      where: { userId, productId },
    });

    if (!favorite) {
      throw new NotFoundException('El producto no está en favoritos');
    }

    await this.favoritesRepo.remove(favorite);

    return {
      message: 'Producto removido de favoritos',
    };
  }

  // Obtener todos los favoritos del usuario
  async findAllByUser(userId: string) {
    return this.favoritesRepo.find({
      where: { userId },
      relations: ['product', 'product.images', 'product.brand'],
      order: { createdAt: 'DESC' },
    });
  }

  // Verificar si un producto está en favoritos
  async isInFavorites(userId: string, productId: string): Promise<boolean> {
    const count = await this.favoritesRepo.count({
      where: { userId, productId },
    });

    return count > 0;
  }

  // Obtener solo los IDs de productos favoritos (útil para marcar en UI)
  async getFavoriteProductIds(userId: string): Promise<string[]> {
    const favorites = await this.favoritesRepo.find({
      where: { userId },
      select: ['productId'],
    });

    return favorites.map((f) => f.productId);
  }

  // Contar favoritos del usuario
  async countByUser(userId: string): Promise<number> {
    return this.favoritesRepo.count({
      where: { userId },
    });
  }
}
