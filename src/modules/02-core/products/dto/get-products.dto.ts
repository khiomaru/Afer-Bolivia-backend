import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { GeneralStatus } from 'src/common/constants/general-status.enum';
import { ApiProperty } from '@nestjs/swagger';

export enum SortByProducts {
  title = 'title',
  sku = 'sku',
  slug = 'slug',
  price = 'price',
  isFeatured = 'isFeatured',
  isNew = 'isNew',
  status = 'status',
  minStock = 'minStock',
  maxStock = 'maxStock',
  currentStock = 'currentStock',
  warrantyMonths = 'warrantyMonths',
  createdAt = 'createdAt',
  updatedAt = 'updatedAt',
  brand = 'brand',
  category = 'category',
}

export class GetProductsDto extends PaginationDto {
  @ApiProperty({
    description: 'Texto de búsqueda',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Estado',
    enum: GeneralStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(GeneralStatus)
  status?: GeneralStatus;

  @ApiProperty({
    description: 'ID de la categoría',
    required: false,
  })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiProperty({
    description: 'ID de la marca',
    required: false,
  })
  @IsOptional()
  @IsString()
  brandId?: string;

  @ApiProperty({
    description: 'Orden de los resultados',
    required: false,
  })
  @IsOptional()
  @IsString()
  order?: 'ASC' | 'DESC';

  @ApiProperty({
    description: 'Campo por el cual ordenar',
    enum: SortByProducts,
    required: false,
  })
  @IsOptional()
  @IsEnum(SortByProducts)
  sortBy?: SortByProducts;

  @ApiProperty({
    description: 'Indica si se incluyen registros eliminados',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  showDeleted?: boolean;
}
