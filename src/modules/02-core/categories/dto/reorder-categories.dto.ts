import { IsArray, IsUUID, ArrayMinSize } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReorderCategoriesDto {
  @ApiProperty({
    description: 'Lista de IDs de categorías',
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Debe proporcionar al menos una categoría' })
  @IsUUID('4', { each: true, message: 'Todos los IDs deben ser UUIDs válidos' })
  categoryIds: string[];
}
