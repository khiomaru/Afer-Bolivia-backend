import { IsOptional, IsEnum, IsEmail } from 'class-validator';
import { UserStatus } from 'src/common/constants/user-status.enum';
import { UpdateProfileDto } from './update-profile.dto';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto extends UpdateProfileDto {
  @ApiProperty({
    description: 'Correo electrónico',
    required: false,
  })
  @IsOptional()
  @IsEmail()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim().toLowerCase() : undefined,
  )
  email?: string;

  @ApiProperty({
    description: 'Estado del usuario',
    enum: UserStatus,
    required: false,
  })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;
}
