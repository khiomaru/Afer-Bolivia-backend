import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class GetBannersDto extends PaginationDto {
  @ApiProperty({ description: 'Filtrar por estado activo', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    description: 'Texto de búsqueda (título/descripción)',
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({
    description: 'Mostrar banners eliminados',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  showDeleted?: boolean;
}
