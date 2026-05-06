import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';
import { GeneralStatus } from 'src/common/constants/general-status.enum';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBrandDto {
  @ApiProperty({
    description: 'Nombre de la marca',
    example: 'Marca Ejemplo',
  })
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  name: string;

  @ApiProperty({
    description:
      'Slug único de la marca (identificador para URLs). Si no se envía, puede generarse automáticamente',
    example: 'marca-ejemplo',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  slug?: string;

  @ApiProperty({
    description: 'Descripción opcional de la marca',
    example: 'Descripción genérica de la marca',
    required: false,
  })
  @IsString()
  @IsOptional()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  description?: string;

  @ApiProperty({
    description: 'URL de la imagen representativa',
    example: 'https://example.com/image.png',
    required: false,
  })
  @IsUrl()
  @IsOptional()
  image?: string;

  @ApiProperty({
    description: 'Indica si la marca es destacada',
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiProperty({
    description: 'Estado general del registro',
    enum: GeneralStatus,
    example: GeneralStatus.ACTIVE,
    required: false,
  })
  @IsEnum(GeneralStatus)
  @IsOptional()
  status?: GeneralStatus;
}
