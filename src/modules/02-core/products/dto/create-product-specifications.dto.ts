import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsUUID,
  IsOptional,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProductSpecificationDto {
  @ApiProperty({
    description: 'ID',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({
    description: 'Grupo',
  })
  @IsString()
  @IsNotEmpty()
  group: string;

  @ApiProperty({
    description: 'Descripción de especificaciones',
  })
  @IsString()
  @IsNotEmpty()
  descriptionSpecifications: string;

  @ApiProperty({
    description: 'Orden',
  })
  @IsInt()
  @IsNotEmpty()
  order: number;
}
