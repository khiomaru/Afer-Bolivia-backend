import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ExchangeGoogleCodeDto {
  @ApiProperty({
    description:
      'Código temporal de un solo uso generado por /auth/google/callback',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  @IsString()
  @IsNotEmpty()
  code: string;
}
