import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { GetRolesDto } from './dto/get-roles.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { PERMISSIONS } from 'src/common/constants/permissions';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiQuery, ApiHeader, ApiConsumes, ApiProduces } from '@nestjs/swagger';
import { Role } from './entities/role.entity';

@ApiTags('Roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  /**
   * Seed idempotente: crea o actualiza los roles del sistema.
   *  - super-admin → todos los permisos
   *  - user        → sin permisos
   * Este endpoint puede ejecutarse múltiples veces sin generar duplicados.
   */
  // @Auth(PERMISSIONS.ROLES.CREATE)
  @Post('seed')
  seed() {
    return this.rolesService.seedRoles();
  }

  @Auth(PERMISSIONS.ROLES.CREATE)
  @Post()
  @ApiOperation({ summary: 'Crear un nuevo rol' })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiHeader({ name: 'Content-Type', description: 'Tipo de contenido', required: true, example: 'application/json' })
  @ApiBody({ 
    type: CreateRoleDto,
    examples: {
      ejemploAdmin: {
        summary: '👑 Rol de administrador con permisos completos',
        value: {
          name: 'Super Admin',
          description: 'Acceso completo a todo el sistema',
          permissions: [
            'users.create', 'users.read', 'users.update', 'users.delete',
            'roles.create', 'roles.read', 'roles.update', 'roles.delete',
            'products.create', 'products.read', 'products.update', 'products.delete',
            'categories.create', 'categories.read', 'categories.update', 'categories.delete',
            'brands.create', 'brands.read', 'brands.update', 'brands.delete',
            'banners.create', 'banners.read', 'banners.update', 'banners.delete'
          ]
        }
      },
      ejemploVendedor: {
        summary: '🛒 Rol de vendedor con permisos limitados',
        value: {
          name: 'Vendedor',
          description: 'Gestión de productos y categorías',
          permissions: [
            'products.create', 'products.read', 'products.update',
            'categories.read', 'categories.update',
            'brands.read'
          ]
        }
      },
      ejemploCliente: {
        summary: '👤 Rol de cliente con permisos básicos',
        value: {
          name: 'Cliente',
          description: 'Acceso de cliente final',
          permissions: [
            'products.read', 'categories.read', 'brands.read'
          ]
        }
      }
    }
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Rol creado exitosamente',
    type: Role,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Super Admin',
      description: 'Acceso completo a todo el sistema',
      permissions: ['users.create', 'users.read', 'users.update', 'users.delete'],
      createdAt: '2024-01-01T12:00:00Z',
      updatedAt: '2024-01-01T12:00:00Z'
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Datos inválidos o faltantes',
    content: {
      'application/json': {
        examples: {
          nombreRequerido: {
            summary: 'Nombre del rol requerido',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'name', message: 'Role name is required' },
                { field: 'permissions', message: 'At least one permission is required' }
              ]
            }
          },
          permisoInvalido: {
            summary: 'Permiso no válido',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'permissions[0]', message: 'Permission invalid.permission does not exist' }
              ]
            }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 401, 
    description: 'No autorizado - Token inválido o ausente',
    content: {
      'application/json': {
        example: {
          message: 'Unauthorized',
          error: 'Invalid token',
          statusCode: 401
        }
      }
    }
  })
  @ApiResponse({ 
    status: 403, 
    description: 'Permisos insuficientes - Se requiere permiso roles.create',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['roles.create'],
          statusCode: 403
        }
      }
    }
  })
  create(@Body() createRoleDto: CreateRoleDto) {
    return this.rolesService.create(createRoleDto);
  }

  @Auth(PERMISSIONS.ROLES.READ)
  @Get()
  @ApiOperation({ summary: 'Obtener todos los roles con paginación y filtros' })
  @ApiQuery({ name: 'page', description: 'Número de página', required: false, example: 1, type: 'number' })
  @ApiQuery({ name: 'limit', description: 'Límite de resultados por página', required: false, example: 10, type: 'number' })
  @ApiQuery({ name: 'search', description: 'Buscar en nombre y descripción', required: false, example: 'admin', type: 'string' })
  @ApiQuery({ name: 'isActive', description: 'Filtrar por estado activo', required: false, example: true, type: 'boolean' })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Lista de roles obtenida exitosamente',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/Role' }
        },
        meta: {
          type: 'object',
          properties: {
            total: { type: 'number', example: 15 },
            page: { type: 'number', example: 1 },
            limit: { type: 'number', example: 10 },
            totalPages: { type: 'number', example: 2 }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 401, 
    description: 'No autorizado - Token inválido o ausente',
    content: {
      'application/json': {
        example: {
          message: 'Unauthorized',
          error: 'Invalid token',
          statusCode: 401
        }
      }
    }
  })
  @ApiResponse({ 
    status: 403, 
    description: 'Permisos insuficientes - Se requiere permiso roles.read',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['roles.read'],
          statusCode: 403
        }
      }
    }
  })
  findAll(@Query() getRolesDto: GetRolesDto) {
    return this.rolesService.findAll(getRolesDto);
  }

  @Auth(PERMISSIONS.ROLES.READ)
  @Get(':id')
  @ApiOperation({ summary: 'Obtener un rol por ID' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del rol a buscar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Rol encontrado exitosamente',
    type: Role,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Vendedor',
      description: 'Gestión de productos y categorías',
      permissions: ['products.create', 'products.read', 'products.update'],
      createdAt: '2024-01-01T12:00:00Z',
      updatedAt: '2024-01-01T12:00:00Z'
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Rol no encontrado - ID inválido o no existe',
    content: {
      'application/json': {
        example: {
          message: 'Role not found',
          error: 'Resource not found',
          statusCode: 404
        }
      }
    }
  })
  @ApiResponse({ 
    status: 401, 
    description: 'No autorizado - Token inválido o ausente',
    content: {
      'application/json': {
        example: {
          message: 'Unauthorized',
          error: 'Invalid token',
          statusCode: 401
        }
      }
    }
  })
  @ApiResponse({ 
    status: 403, 
    description: 'Permisos insuficientes - Se requiere permiso roles.read',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['roles.read'],
          statusCode: 403
        }
      }
    }
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolesService.findOne(id);
  }

  @Auth(PERMISSIONS.ROLES.UPDATE)
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un rol existente' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del rol a actualizar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiHeader({ name: 'Content-Type', description: 'Tipo de contenido', required: true, example: 'application/json' })
  @ApiBody({ 
    type: UpdateRoleDto,
    examples: {
      ejemploActualizarNombre: {
        summary: '✏️ Actualizar nombre y descripción',
        value: {
          name: 'Administrador Avanzado',
          description: 'Acceso extendido a funciones administrativas'
        }
      },
      ejemploAgregarPermisos: {
        summary: '➕ Agregar nuevos permisos',
        value: {
          permissions: [
            'users.create', 'users.read', 'users.update', 'users.delete',
            'roles.create', 'roles.read', 'roles.update', 'roles.delete',
            'products.create', 'products.read', 'products.update', 'products.delete',
            'categories.create', 'categories.read', 'categories.update', 'categories.delete'
          ]
        }
      },
      ejemploQuitarPermisos: {
        summary: '➖ Reducir permisos del rol',
        value: {
          permissions: ['products.read', 'categories.read']
        }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Rol actualizado exitosamente',
    type: Role,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Administrador Avanzado',
      description: 'Acceso extendido a funciones administrativas',
      permissions: ['users.create', 'users.read', 'users.update'],
      updatedAt: '2024-01-02T12:00:00Z'
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Datos inválidos',
    content: {
      'application/json': {
        examples: {
          nombreDuplicado: {
            summary: 'Nombre de rol ya existe',
            value: {
              message: 'Role name already exists',
              error: 'Conflict',
              statusCode: 409
            }
          },
          permisoInvalido: {
            summary: 'Permiso no válido',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'permissions[0]', message: 'Permission invalid.permission does not exist' }
              ]
            }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Rol no encontrado - ID inválido o no existe',
    content: {
      'application/json': {
        example: {
          message: 'Role not found',
          error: 'Resource not found',
          statusCode: 404
        }
      }
    }
  })
  @ApiResponse({ 
    status: 401, 
    description: 'No autorizado - Token inválido o ausente',
    content: {
      'application/json': {
        example: {
          message: 'Unauthorized',
          error: 'Invalid token',
          statusCode: 401
        }
      }
    }
  })
  @ApiResponse({ 
    status: 403, 
    description: 'Permisos insuficientes - Se requiere permiso roles.update',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['roles.update'],
          statusCode: 403
        }
      }
    }
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateRoleDto: UpdateRoleDto,
  ) {
    return this.rolesService.update(id, updateRoleDto);
  }

  @Auth(PERMISSIONS.ROLES.DELETE)
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un rol (borrado lógico)' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del rol a eliminar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Rol eliminado exitosamente (borrado lógico)',
    example: {
      message: 'Role deleted successfully',
      id: '123e4567-e89b-12d3-a456-426614174000',
      deletedAt: '2024-01-02T15:30:00Z'
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Rol no encontrado - ID inválido o ya eliminado',
    content: {
      'application/json': {
        example: {
          message: 'Role not found',
          error: 'Resource not found',
          statusCode: 404
        }
      }
    }
  })
  @ApiResponse({ 
    status: 409, 
    description: 'No se puede eliminar el rol - Está asignado a usuarios',
    content: {
      'application/json': {
        example: {
          message: 'Cannot delete role - it is assigned to users',
          error: 'Conflict',
          statusCode: 409,
          affectedUsers: 5
        }
      }
    }
  })
  @ApiResponse({ 
    status: 401, 
    description: 'No autorizado - Token inválido o ausente',
    content: {
      'application/json': {
        example: {
          message: 'Unauthorized',
          error: 'Invalid token',
          statusCode: 401
        }
      }
    }
  })
  @ApiResponse({ 
    status: 403, 
    description: 'Permisos insuficientes - Se requiere permiso roles.delete',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['roles.delete'],
          statusCode: 403
        }
      }
    }
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolesService.remove(id);
  }
}