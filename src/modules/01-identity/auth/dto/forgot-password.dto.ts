import { IsEmail, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @IsString()
  @IsEmail()
  @ApiProperty({
    description:
      'Correo electrónico del usuario (se normaliza a minúsculas y sin espacios)',
    example: 'usuario@ejemplo.com',
  })
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim().toLowerCase() : undefined,
  )
  email: string;
}
