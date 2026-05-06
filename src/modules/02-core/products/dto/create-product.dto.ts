import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsOptional,
  IsEnum,
  IsInt,
  Min,
  IsDecimal,
  IsArray,
  ValidateNested,
  IsUUID,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { GeneralStatus } from 'src/common/constants/general-status.enum';
import { CreateProductImageDto, CreateProductSpecificationDto } from './';
import { CreateProductVideoDto } from './create-product-videos.dto';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProductDto {
  // Identificación
  @ApiProperty({ description: 'Título' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'SKU' })
  @IsString()
  @IsNotEmpty()
  sku: string;

  @ApiProperty({ description: 'Slug', required: false })
  @IsOptional()
  @IsString()
  slug?: string;

  // Comercial
  @ApiProperty({ description: 'Precio' })
  @IsDecimal({})
  price: string;

  @ApiProperty({ description: 'Indica si es destacado', required: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiProperty({ description: 'Indica si es tendencia', required: false })
  @IsOptional()
  @IsBoolean()
  isTrending?: boolean;

  // @IsOptional()
  // @IsString()
  // imageSlide?: string;

  @ApiProperty({ description: 'Indica si es nuevo', required: false })
  @IsOptional()
  @IsBoolean()
  isNew?: boolean;

  // Presentación
  // @IsOptional()
  // @IsString()
  // presentationTitle?: string;

  // @IsOptional()
  // @IsString()
  // presentationSummary?: string;

  // @IsOptional()
  // @IsString()
  // presentationMessage?: string;

  // Contenido básico
  @ApiProperty({ description: 'Resumen de especificaciones', required: false })
  @IsOptional()
  @IsString()
  specificationsSummary?: string;

  @ApiProperty({ description: 'Descripción' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ description: 'Características' })
  @IsString()
  @IsNotEmpty()
  features: string;

  @ApiProperty({
    description: 'Estado',
    enum: GeneralStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(GeneralStatus)
  status?: GeneralStatus;

  // Inventario
  @ApiProperty({ description: 'Stock mínimo', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  minStock?: number;

  @ApiProperty({ description: 'Stock máximo', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxStock?: number;

  @ApiProperty({ description: 'Stock actual', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  currentStock?: number;

  // Garantía
  @ApiProperty({ description: 'Meses de garantía', required: false })
  @IsOptional()
  @IsInt()
  @Min(0)
  warrantyMonths?: number;

  @ApiProperty({ description: 'Descripción de garantía', required: false })
  @IsOptional()
  @IsString()
  warrantyDescription?: string;

  @ApiProperty({
    description:
      'Lista de imágenes. Comportamiento: \n' +
      '- No envías: No se tocan las imágenes.\n' +
      '- []: Se eliminan TODAS.\n' +
      '- [con IDs]: Se mantienen/actualizan solo esas, el resto se elimina.\n' +
      '- [sin IDs]: Se crean todas como nuevas.\n' +
      '- [mix]: Con ID = mantener/actualizar, sin ID = crear, las que faltan = eliminar.',
    required: false,
    type: [CreateProductImageDto],
  })
  @IsOptional()
  @IsArray({
    message:
      'Las imágenes deben enviarse como un arreglo de objetos (ej. [{ url: "http...", order: 1 }])',
  })
  @ValidateNested({ each: true })
  @Type(() => CreateProductImageDto)
  images?: CreateProductImageDto[];

  @ApiProperty({
    description:
      'Lista de especificaciones. Comportamiento: \n' +
      '- No envías: No se tocan las especificaciones.\n' +
      '- []: Se eliminan TODAS.\n' +
      '- [con IDs]: Se mantienen/actualizan solo esas, el resto se elimina.\n' +
      '- [sin IDs]: Se crean todas como nuevas.\n' +
      '- [mix]: Con ID = mantener/actualizar, sin ID = crear, las que faltan = eliminar.',
    required: false,
    type: [CreateProductSpecificationDto],
  })
  @IsOptional()
  @IsArray({
    message:
      'Las especificaciones deben enviarse como un arreglo de objetos (ej. [{ group: "Especificación", specifications: "todo el grupo de especificaciones", position: 1 }])',
  })
  @ValidateNested({ each: true })
  @Type(() => CreateProductSpecificationDto)
  specifications?: CreateProductSpecificationDto[];

  @ApiProperty({
    description: 'Lista de IDs de categorías',
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Debe enviar al menos una categoría' })
  @IsUUID('all', { each: true })
  categoryIds: string[];

  @ApiProperty({ description: 'ID de la marca' })
  @IsNotEmpty()
  @IsUUID()
  brandId: string;

  @ApiProperty({
    description:
      'Lista de videos. Comportamiento: \n' +
      '- No envías: No se tocan los videos.\n' +
      '- []: Se eliminan TODAS.\n' +
      '- [con IDs]: Se mantienen/actualizan solo esas, el resto se elimina.\n' +
      '- [sin IDs]: Se crean todas como nuevas.\n' +
      '- [mix]: Con ID = mantener/actualizar, sin ID = crear, las que faltan = eliminar.',
    required: false,
    type: [CreateProductVideoDto],
  })
  @IsOptional()
  @IsArray({
    message:
      'Los videos deben enviarse como un arreglo de objetos (ej. [{ url: "http...", order: 1 }])',
  })
  @ValidateNested({ each: true })
  @Type(() => CreateProductVideoDto)
  videos?: CreateProductVideoDto[];
}
