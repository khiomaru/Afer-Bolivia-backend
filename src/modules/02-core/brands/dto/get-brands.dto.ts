import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { GeneralStatus } from 'src/common/constants/general-status.enum';
import { ApiProperty } from '@nestjs/swagger';

enum SortByBrands {
  name = 'name',
  slug = 'slug',
  isFeatured = 'isFeatured',
  status = 'status',
  createdAt = 'createdAt',
  updatedAt = 'updatedAt',
}

export class GetBrandsDto extends PaginationDto {
  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
  search?: string;

  @IsOptional()
  @IsEnum(GeneralStatus)
  @ApiProperty({ enum: GeneralStatus, required: false })
  status?: GeneralStatus;

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  @ApiProperty({ enum: ['ASC', 'DESC'], required: false })
  order?: 'ASC' | 'DESC';

  @IsOptional()
  @IsEnum(SortByBrands)
  @ApiProperty({ enum: SortByBrands, required: false })
  sortBy?: SortByBrands;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({ required: false })
  showDeleted?: boolean;
}
