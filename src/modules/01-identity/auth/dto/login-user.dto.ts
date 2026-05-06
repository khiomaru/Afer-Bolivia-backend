import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginUserDto {
  @ApiProperty({
    description:
      'Correo electrónico del usuario (se normaliza a minúsculas y sin espacios)',
    example: 'usuario@ejemplo.com',
  })
  @IsString()
  @IsEmail()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim().toLowerCase() : undefined,
  )
  email: string;

  @ApiProperty({
    description: 'Contraseña del usuario (entre 6 y 50 caracteres)',
    example: 'password123',
  })
  @IsString()
  @MinLength(6)
  @MaxLength(50)
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  password: string;
}
