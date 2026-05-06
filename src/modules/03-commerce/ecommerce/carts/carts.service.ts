// carts.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { Product } from '../../../02-core/products/entities/product.entity';

@Injectable()
export class CartsService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartsRepo: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemsRepo: Repository<CartItem>,
    @InjectRepository(Product)
    private readonly productsRepo: Repository<Product>,
    private readonly dataSource: DataSource,
  ) {}

  // ==================== OBTENER O CREAR CARRITO ====================
  async getOrCreateCart(userId?: string, sessionId?: string): Promise<Cart> {
    let cart: Cart | null = null;

    // Buscar carrito activo
    if (userId) {
      cart = await this.cartsRepo.findOne({
        where: { userId, status: 'active' },
        relations: ['items', 'items.product', 'items.product.images'],
      });
    } else if (sessionId) {
      cart = await this.cartsRepo.findOne({
        where: { sessionId, status: 'active' },
        relations: ['items', 'items.product', 'items.product.images'],
      });
    }

    // Si no existe, crear nuevo carrito
    if (!cart) {
      cart = this.cartsRepo.create({
        userId,
        sessionId,
        status: 'active',
      });

      cart = await this.cartsRepo.save(cart);
      cart.items = [];
    }

    return cart;
  }

  // ==================== OBTENER CARRITO POR ID ====================
  async findOne(cartId: string) {
    const cart = await this.cartsRepo.findOne({
      where: { id: cartId },
      relations: [
        'items',
        'items.product',
        'items.product.images',
        'items.product.brand',
      ],
    });

    if (!cart) {
      throw new NotFoundException('Carrito no encontrado');
    }

    return cart;
  }

  // ==================== AGREGAR PRODUCTO AL CARRITO ====================
  async addItem(
    productId: string,
    quantity: number,
    userId?: string,
    sessionId?: string,
  ) {
    if (quantity < 1) {
      throw new BadRequestException('La cantidad debe ser mayor a 0');
    }

    return await this.dataSource.transaction(async (manager) => {
      const productRepo = manager.getRepository(Product);
      const cartRepo = manager.getRepository(Cart);
      const cartItemRepo = manager.getRepository(CartItem);

      // Validar que el producto existe
      const product = await productRepo.findOne({
        where: { id: productId },
      });

      if (!product) {
        throw new NotFoundException('Producto no encontrado');
      }

      // Validar stock disponible
      if (product.currentStock < quantity) {
        throw new BadRequestException(
          `Stock insuficiente. Disponible: ${product.currentStock}`,
        );
      }

      // Obtener o crear carrito
      let cart: Cart | null = await this.getOrCreateCart(userId, sessionId);

      // Recargar carrito con items en la transacción
      cart = await cartRepo.findOne({
        where: { id: cart.id },
        relations: ['items'],
      });

      // Buscar si el producto ya está en el carrito
      let cartItem = cart?.items?.find((item) => item.productId === productId);

      if (cartItem) {
        // Actualizar cantidad existente
        const newQuantity = cartItem.quantity + quantity;

        // Validar stock con la nueva cantidad
        if (product.currentStock < newQuantity) {
          throw new BadRequestException(
            `Stock insuficiente. Ya tienes ${cartItem.quantity} en el carrito. Disponible: ${product.currentStock}`,
          );
        }

        cartItem.quantity = newQuantity;
        await cartItemRepo.save(cartItem);
      } else {
        // Crear nuevo item
        cartItem = cartItemRepo.create({
          cartId: cart?.id,
          productId: product.id,
          quantity,
          unitPrice: product.price,
        });

        await cartItemRepo.save(cartItem);
      }

      // Retornar carrito actualizado
      return this.findOne(cart!.id);
    });
  }

  // ==================== ACTUALIZAR CANTIDAD DE ITEM ====================
  async updateItemQuantity(cartId: string, itemId: string, quantity: number) {
    if (quantity < 1) {
      throw new BadRequestException('La cantidad debe ser mayor a 0');
    }

    return await this.dataSource.transaction(async (manager) => {
      const cartItemRepo = manager.getRepository(CartItem);

      // Buscar el item
      const cartItem = await cartItemRepo.findOne({
        where: { id: itemId, cartId },
        relations: ['product'],
      });

      if (!cartItem) {
        throw new NotFoundException('Item no encontrado en el carrito');
      }

      // Validar stock
      if (cartItem.product.currentStock < quantity) {
        throw new BadRequestException(
          `Stock insuficiente. Disponible: ${cartItem.product.currentStock}`,
        );
      }

      // Actualizar cantidad
      cartItem.quantity = quantity;
      await cartItemRepo.save(cartItem);

      return this.findOne(cartId);
    });
  }

  // ==================== REMOVER ITEM DEL CARRITO ====================
  async removeItem(cartId: string, itemId: string) {
    const cartItem = await this.cartItemsRepo.findOne({
      where: { id: itemId, cartId },
    });

    if (!cartItem) {
      throw new NotFoundException('Item no encontrado en el carrito');
    }

    await this.cartItemsRepo.remove(cartItem);

    return this.findOne(cartId);
  }

  // ==================== VACIAR CARRITO ====================
  async clearCart(cartId: string) {
    const cart = await this.cartsRepo.findOne({
      where: { id: cartId },
      relations: ['items'],
    });

    if (!cart) {
      throw new NotFoundException('Carrito no encontrado');
    }

    if (cart.items && cart.items.length > 0) {
      await this.cartItemsRepo.remove(cart.items);
    }

    return this.findOne(cartId);
  }

  // ==================== FUSIONAR CARRITOS (Invitado → Usuario) ====================
  async mergeCarts(userId: string, sessionId: string) {
    return await this.dataSource.transaction(async (manager) => {
      const cartRepo = manager.getRepository(Cart);
      const cartItemRepo = manager.getRepository(CartItem);

      // Obtener carrito del usuario autenticado
      const userCart = await cartRepo.findOne({
        where: { userId, status: 'active' },
        relations: ['items'],
      });

      // Obtener carrito de la sesión (invitado)
      const sessionCart = await cartRepo.findOne({
        where: { sessionId, status: 'active' },
        relations: ['items'],
      });

      // Si no hay carrito de sesión, retornar el del usuario o crear uno nuevo
      if (
        !sessionCart ||
        !sessionCart.items ||
        sessionCart.items.length === 0
      ) {
        return userCart || (await this.getOrCreateCart(userId));
      }

      // Si el usuario no tiene carrito, convertir el de sesión
      if (!userCart) {
        sessionCart.userId = userId;
        sessionCart.sessionId = undefined;
        await cartRepo.save(sessionCart);
        return this.findOne(sessionCart.id);
      }

      // Fusionar items de ambos carritos
      for (const sessionItem of sessionCart.items) {
        const existingItem = userCart.items.find(
          (item) => item.productId === sessionItem.productId,
        );

        if (existingItem) {
          // Sumar cantidades si el producto ya existe
          existingItem.quantity += sessionItem.quantity;
          await cartItemRepo.save(existingItem);
        } else {
          // Mover el item al carrito del usuario
          sessionItem.cartId = userCart.id;
          await cartItemRepo.save(sessionItem);
        }
      }

      // Marcar carrito de sesión como completado
      sessionCart.status = 'completed';
      await cartRepo.save(sessionCart);

      return this.findOne(userCart.id);
    });
  }

  // ==================== CONTAR ITEMS EN EL CARRITO ====================
  async countItems(cartId: string): Promise<number> {
    return this.cartItemsRepo.count({
      where: { cartId },
    });
  }

  // ==================== CALCULAR TOTAL DEL CARRITO ====================
  async calculateTotal(cartId: string): Promise<number> {
    const cart = await this.cartsRepo.findOne({
      where: { id: cartId },
      relations: ['items'],
    });

    if (!cart || !cart.items) {
      return 0;
    }

    return cart.items.reduce((total, item) => {
      return total + Number(item.unitPrice) * item.quantity;
    }, 0);
  }
}
