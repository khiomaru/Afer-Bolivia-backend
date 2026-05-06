import { IsEmail, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ResendVerificationDto {
  @ApiProperty({
    description:
      'Correo electrónico al que se reenviará la verificación (se normaliza a minúsculas y sin espacios)',
    example: 'usuario@ejemplo.com',
  })
  @IsString()
  @IsEmail()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim().toLowerCase() : undefined,
  )
  email: string;
}
