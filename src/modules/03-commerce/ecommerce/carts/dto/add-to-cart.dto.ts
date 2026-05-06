import { IsUUID, IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddToCartDto {
  @ApiProperty({
    description: 'ID del producto',
  })
  @IsUUID()
  productId: string;

  @ApiProperty({
    description: 'Cantidad',
  })
  @IsInt()
  @Min(1)
  quantity: number;
}
