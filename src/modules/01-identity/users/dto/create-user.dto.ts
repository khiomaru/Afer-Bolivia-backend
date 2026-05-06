import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Gender } from 'src/common/constants/gender.enum';

export class CreateUserDto {
  @ApiProperty({
    description: 'Correo electrónico',
  })
  @IsString()
  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim().toLowerCase() : undefined,
  )
  email: string;

  @ApiProperty({
    description: 'Contraseña',
  })
  @IsString()
  @MinLength(6)
  @MaxLength(50)
  @Matches(/(?:(?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message:
      'La contraseña debe tener una letra mayúscula, minúscula y un número',
  })
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  password: string;

  @ApiProperty({
    description: 'Nombre completo',
  })
  @IsString()
  @MinLength(1)
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  fullName: string;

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

  // @IsOptional()
  // @IsEnum(UserStatus)
  // status?: UserStatus;
}
