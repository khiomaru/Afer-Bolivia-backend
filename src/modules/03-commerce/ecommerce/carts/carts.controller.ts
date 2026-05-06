// carts.controller.ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  Session,
} from '@nestjs/common';
import { CartsService } from './carts.service';
import { Auth } from 'src/modules/01-identity/auth/decorators/auth.decorator';
import { GetUser } from 'src/modules/01-identity/auth/decorators/get-user.decorator';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Cart')
@Controller('cart')
export class CartsController {
  constructor(private readonly cartsService: CartsService) {}

  // Obtener o crear carrito (público y privado)
  @Get()
  getCart(
    @GetUser('id') userId: string | undefined,
    @Session() session: Record<string, any>,
  ) {
    // Si está autenticado, usar userId; si no, usar sessionId
    const sessionId = session.id as string;
    return this.cartsService.getOrCreateCart(userId, sessionId);
  }

  // Obtener carrito por ID
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cartsService.findOne(id);
  }

  // Agregar producto al carrito
  @Post('items')
  addItem(
    @Body() addToCartDto: AddToCartDto,
    @GetUser('id') userId: string | undefined,
    @Session() session: Record<string, any>,
  ) {
    const sessionId = session.id as string;
    return this.cartsService.addItem(
      addToCartDto.productId,
      addToCartDto.quantity,
      userId,
      sessionId,
    );
  }

  // Actualizar cantidad de un item
  @Patch(':cartId/items/:itemId')
  updateItemQuantity(
    @Param('cartId', ParseUUIDPipe) cartId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() updateCartItemDto: UpdateCartItemDto,
  ) {
    return this.cartsService.updateItemQuantity(
      cartId,
      itemId,
      updateCartItemDto.quantity,
    );
  }

  // Remover item del carrito
  @Delete(':cartId/items/:itemId')
  removeItem(
    @Param('cartId', ParseUUIDPipe) cartId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ) {
    return this.cartsService.removeItem(cartId, itemId);
  }

  // Vaciar carrito
  @Delete(':cartId')
  clearCart(@Param('cartId', ParseUUIDPipe) cartId: string) {
    return this.cartsService.clearCart(cartId);
  }

  // Contar items en el carrito
  @Get(':cartId/count')
  countItems(@Param('cartId', ParseUUIDPipe) cartId: string) {
    return this.cartsService.countItems(cartId);
  }

  // Calcular total del carrito
  @Get(':cartId/total')
  calculateTotal(@Param('cartId', ParseUUIDPipe) cartId: string) {
    return this.cartsService.calculateTotal(cartId);
  }

  // Fusionar carritos (cuando usuario invitado se loguea)
  @Post('merge')
  @Auth()
  mergeCarts(
    @GetUser('id') userId: string,
    @Session() session: Record<string, any>,
  ) {
    const sessionId = session.id as string;
    return this.cartsService.mergeCarts(userId, sessionId);
  }
}
