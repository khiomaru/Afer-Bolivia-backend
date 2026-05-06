import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';

export enum SortByRoles {
  name = 'name',
  slug = 'slug',
  isSystem = 'isSystem',
  createdAt = 'createdAt',
  updatedAt = 'updatedAt',
}

export class GetRolesDto extends PaginationDto {
  @ApiProperty({
    description: 'Texto de búsqueda para filtrar',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  search?: string;

  @ApiProperty({
    description: 'Filtra si el rol es del sistema o no',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isSystem?: boolean;

  @ApiProperty({
    description: 'Orden de los resultados (ASC o DESC)',
    required: false,
  })
  @IsOptional()
  @IsString()
  order?: 'ASC' | 'DESC';

  @ApiProperty({
    description: 'Campo por el cual ordenar los resultados',
    enum: SortByRoles,
    required: false,
  })
  @IsOptional()
  @IsEnum(SortByRoles)
  sortBy?: SortByRoles;

  @ApiProperty({
    description:
      'Indica si se deben incluir registros eliminados (soft delete)',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  showDeleted?: boolean;
}
