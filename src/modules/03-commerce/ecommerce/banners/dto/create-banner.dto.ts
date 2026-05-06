import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  Min,
  IsBoolean,
  IsArray,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBannerDto {
  @ApiProperty({ description: 'Título' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'Descripción', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Imagen' })
  @IsString()
  @IsNotEmpty()
  image: string;

  @ApiProperty({ description: 'Texto del botón', required: false })
  @IsString()
  @IsOptional()
  ctaLabel?: string;

  @ApiProperty({ description: 'URL del botón', required: false })
  @IsString()
  @IsOptional()
  ctaUrl?: string;

  @ApiProperty({ description: 'Orden', required: false })
  @IsNumber()
  @Min(0)
  @IsOptional()
  order?: number;

  @ApiProperty({ description: 'Indica si está activo', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({ description: 'Fecha de inicio', required: false })
  @IsString()
  @IsOptional()
  @Type(() => Date)
  startsAt?: Date;

  @ApiProperty({ description: 'Fecha de fin', required: false })
  @IsString()
  @IsOptional()
  @Type(() => Date)
  endsAt?: Date;

  @ApiProperty({
    description: 'Lista de categorías',
    required: false,
    type: [String],
  })
  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  categoriesIds?: string[];

  @ApiProperty({
    description: 'Lista de productos',
    required: false,
    type: [String],
  })
  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  productsIds?: string[];

  @ApiProperty({
    description: 'Lista de marcas',
    required: false,
    type: [String],
  })
  @IsArray()
  @IsOptional()
  @IsUUID('4', { each: true })
  brandsIds?: string[];
}
