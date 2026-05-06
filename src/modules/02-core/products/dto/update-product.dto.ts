import { PartialType } from '@nestjs/mapped-types';
import { CreateProductDto } from './create-product.dto';
import {
  IsOptional,
  IsArray,
  ValidateNested,
  ArrayMinSize,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateProductImageDto, CreateProductSpecificationDto } from './';
import { CreateProductVideoDto } from './create-product-videos.dto';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductImageDto)
  images?: CreateProductImageDto[]; // undefined = no actualizar, array = actualizar completamente

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductSpecificationDto)
  specifications?: CreateProductSpecificationDto[]; // undefined = no actualizar, array = actualizar completamente

  @IsArray()
  @ArrayMinSize(1, { message: 'Debe enviar al menos una categoría' })
  @IsUUID('all', { each: true })
  categoryIds: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductVideoDto)
  videos?: CreateProductVideoDto[]; // undefined = no actualizar, array = actualizar completamente
}
