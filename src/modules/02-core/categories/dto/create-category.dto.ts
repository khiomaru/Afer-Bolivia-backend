import {
  IsNotEmpty,
  IsString,
  // IsNumber,
  IsOptional,
  // IsPositive,
  IsEnum,
  IsBoolean,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { GeneralStatus } from 'src/common/constants/general-status.enum';

export class CreateCategoryDto {
  @ApiProperty({
    description: 'Nombre',
    example: 'Electrónica',
    required: true,
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Slug es opcional se tomara el nombre si no se proporciona',
    required: false,
  })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiProperty({
    description: 'Descripción',
    required: false,
    example: 'Descripción de la categoría',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Imagen',
    required: false,
    example: 'https://example.com/image.jpg',
  })
  @IsString()
  @IsOptional()
  image?: string;

  // @ApiProperty({
  //   description: 'Orden',
  //   required: false,
  // })
  // @IsNumber()
  // @IsPositive()
  // @IsOptional()
  // order?: number;

  @ApiProperty({
    description: 'Estado',
    enum: GeneralStatus,
    required: false,
  })
  @IsEnum(GeneralStatus)
  @IsOptional()
  status?: GeneralStatus;

  @ApiProperty({
    description: 'Indica si es destacado',
    required: false,
    example: 'false',
  })
  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;

  @ApiProperty({
    description: 'ID de la categoría padre',
    required: false,
  })
  @IsOptional()
  parentId?: string;
}
