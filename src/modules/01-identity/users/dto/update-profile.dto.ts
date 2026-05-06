import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Gender } from 'src/common/constants/gender.enum';

export class UpdateProfileDto {
  @ApiProperty({
    description: 'Nombre completo',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  fullName?: string;

  @ApiProperty({
    description: 'Número de teléfono',
    required: false,
  })
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  phone?: string;

  @ApiProperty({
    description: 'Género',
    enum: Gender,
    required: false,
  })
  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;
}
