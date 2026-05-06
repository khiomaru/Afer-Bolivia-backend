import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsIn,
  IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
  PermissionSlug,
  PERMISSION_METADATA,
} from 'src/common/constants/permissions';
import { AuditBaseEntity } from 'src/common/entities/audit-base.entity';

const ValidPermissionSlugs = Object.keys(PERMISSION_METADATA);

export class CreateRoleDto extends AuditBaseEntity {
  @ApiProperty({
    description: 'Nombre del rol',
    example: 'Rol Ejemplo',
  })
  @IsString()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  name: string;

  @ApiProperty({
    description: 'Descripción del rol',
    example: 'Descripción genérica del rol dentro del sistema',
  })
  @IsString()
  @Transform(({ value }: { value: string | undefined }) =>
    value ? value.trim() : undefined,
  )
  description: string;

  @ApiProperty({
    description: 'Indica si el rol está activo',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty({
    description: 'Lista de IDs de permisos asociados al rol',
    example: ['uuid-ejemplo-1', 'uuid-ejemplo-2'],
    required: false,
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  permissionIds?: string[];

  @ApiProperty({
    description:
      'Lista de slugs de permisos válidos del sistema (según configuración interna)',
    example: ['brands.create', 'brands.read'],
    required: false,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsIn(ValidPermissionSlugs, {
    each: true,
    message: 'Cada elemento debe ser un permiso válido del sistema',
  })
  permissionSlugs: PermissionSlug[];
}
