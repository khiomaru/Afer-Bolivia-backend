import { IsArray, IsUUID, ArrayMinSize } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReorderBannersDto {
  @ApiProperty({
    description:
      'Lista ordenada de IDs de banners para establecer el nuevo orden',
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Debe proporcionar al menos un ID de banner' })
  @IsUUID('4', { each: true, message: 'Todos los IDs deben ser UUIDs válidos' })
  bannerIds: string[];
}
