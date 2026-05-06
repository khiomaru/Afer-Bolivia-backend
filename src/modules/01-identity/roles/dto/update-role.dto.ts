import { PartialType, ApiProperty } from '@nestjs/swagger';
import { CreateRoleDto } from './create-role.dto';
import { IsArray, IsOptional, IsUUID, IsIn } from 'class-validator';
import {
  PermissionSlug,
  PERMISSION_METADATA,
} from 'src/common/constants/permissions';

const ValidPermissionSlugs = Object.keys(PERMISSION_METADATA);

export class UpdateRoleDto extends PartialType(CreateRoleDto) {
  @ApiProperty({
    description: 'Lista de IDs de permisos',
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsUUID('all', { each: true })
  permissionIds?: string[];

  @ApiProperty({
    description: 'Lista de slugs de permisos',
    required: false,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsIn(ValidPermissionSlugs, {
    each: true,
    message: 'Cada elemento debe ser un permiso válido del sistema',
  })
  permissionSlugs?: PermissionSlug[];
}
