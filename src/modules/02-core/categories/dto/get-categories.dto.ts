import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { GeneralStatus } from 'src/common/constants/general-status.enum';
import { ApiProperty } from '@nestjs/swagger';

export enum SortByCategories {
  name = 'name',
  slug = 'slug',
  level = 'level',
  order = 'order',
  status = 'status',
  createdAt = 'createdAt',
  updatedAt = 'updatedAt',
  parent = 'parent',
}

export class GetCategoriesDto extends PaginationDto {
  @ApiProperty({
    description: 'Texto de búsqueda',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Nivel',
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  level?: number;

  @ApiProperty({
    description: 'Estado',
    enum: GeneralStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(GeneralStatus)
  status?: GeneralStatus;

  @ApiProperty({
    description: 'Orden de los resultados',
    required: false,
  })
  @IsOptional()
  @IsString()
  order?: 'ASC' | 'DESC';

  @ApiProperty({
    description: 'Campo por el cual ordenar',
    enum: SortByCategories,
    required: false,
  })
  @IsOptional()
  @IsEnum(SortByCategories)
  sortBy?: SortByCategories;

  @ApiProperty({
    description: 'Indica si se incluyen registros eliminados',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  showDeleted?: boolean;
}
