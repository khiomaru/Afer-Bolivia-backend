import { IsOptional, IsPositive, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class PaginationDto {
  @IsOptional()
  @IsPositive()
  @Type(() => Number)
  @ApiProperty({
    description: 'Cantidad de registros a devolver (límite de resultados)',
    example: 10,
    required: false,
  })
  limit?: number;

  @IsOptional()
  @Min(0)
  @Type(() => Number)
  @ApiProperty({
    description: 'Cantidad de registros a omitir desde el inicio (offset)',
    example: 0,
    required: false,
  })
  offset?: number;
}
