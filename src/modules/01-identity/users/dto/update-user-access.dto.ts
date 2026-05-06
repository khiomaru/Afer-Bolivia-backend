import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export class PermissionAccessDto {
  @ApiProperty({ description: 'ID del permiso' })
  @IsUUID()
  @IsNotEmpty()
  permissionId: string;

  @ApiProperty({
    description: 'Fecha de expiración del permiso',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: Date;
}

export class UpdateUserAccessDto {
  @ApiProperty({
    description: 'Lista de IDs de roles',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  rolesIds?: string[];

  @ApiProperty({
    description: 'Lista de permisos con fecha de expiración opcional',
    required: false,
    type: [PermissionAccessDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermissionAccessDto)
  permissions?: PermissionAccessDto[];
}
