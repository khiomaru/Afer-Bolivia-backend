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
import { UsersService } from './users.service';
import {
  UpdateProfileDto,
  GetUsersDto,
  UpdateUserDto,
  UpdateUserAccessDto,
  CreateUserDto,
} from './dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { PERMISSIONS } from 'src/common/constants/permissions';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiQuery, ApiHeader, ApiConsumes, ApiProduces } from '@nestjs/swagger';
import { User } from './entities/user.entity';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo usuario' })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiHeader({ name: 'Content-Type', description: 'Tipo de contenido', required: true, example: 'application/json' })
  @ApiBody({ 
    type: CreateUserDto,
    examples: {
      ejemploAdmin: {
        summary: '👑 Usuario administrador',
        value: {
          fullName: 'Administrador Principal',
          email: 'admin@afer.com',
          password: 'Admin123!',
          phone: '+591 70000000',
          isActive: true,
          rolesIds: ['123e4567-e89b-12d3-a456-426614174000']
        }
      },
      ejemploVendedor: {
        summary: '🛒 Usuario vendedor',
        value: {
          fullName: 'Juan Pérez',
          email: 'juan.perez@afer.com',
          password: 'Vendedor123!',
          phone: '+591 71000001',
          isActive: true,
          rolesIds: ['456e7890-e89b-12d3-a456-426614174000']
        }
      },
      ejemploCliente: {
        summary: '👤 Usuario cliente',
        value: {
          fullName: 'María García',
          email: 'maria.garcia@email.com',
          password: 'Cliente123!',
          phone: '+591 71000002',
          isActive: true,
          rolesIds: ['789e0123-e89b-12d3-a456-426614174000']
        }
      }
    }
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Usuario creado exitosamente',
    type: User,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      fullName: 'Administrador Principal',
      email: 'admin@afer.com',
      phone: '+591 70000000',
      isActive: true,
      roles: [{ id: '456e7890-e89b-12d3-a456-426614174000', name: 'Admin' }],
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
          emailRequerido: {
            summary: 'Email y contraseña requeridos',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'email', message: 'Email is required' },
                { field: 'password', message: 'Password is required' }
              ]
            }
          },
          emailInvalido: {
            summary: 'Formato de email inválido',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'email', message: 'Invalid email format' }
              ]
            }
          },
          emailDuplicado: {
            summary: 'Email ya registrado',
            value: {
              message: 'Email already exists',
              error: 'Conflict',
              statusCode: 409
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
    description: 'Permisos insuficientes - Se requiere permiso users.create',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['users.create'],
          statusCode: 403
        }
      }
    }
  })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todos los usuarios con paginación y filtros' })
  @ApiQuery({ name: 'page', description: 'Número de página', required: false, example: 1, type: 'number' })
  @ApiQuery({ name: 'limit', description: 'Límite de resultados por página', required: false, example: 10, type: 'number' })
  @ApiQuery({ name: 'search', description: 'Buscar en nombre, email y teléfono', required: false, example: 'juan', type: 'string' })
  @ApiQuery({ name: 'isActive', description: 'Filtrar por estado activo', required: false, example: true, type: 'boolean' })
  @ApiQuery({ name: 'role', description: 'Filtrar por rol específico', required: false, example: 'admin', type: 'string' })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Lista de usuarios obtenida exitosamente',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/User' }
        },
        meta: {
          type: 'object',
          properties: {
            total: { type: 'number', example: 150 },
            page: { type: 'number', example: 1 },
            limit: { type: 'number', example: 10 },
            totalPages: { type: 'number', example: 15 }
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
    description: 'Permisos insuficientes - Se requiere permiso users.read',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['users.read'],
          statusCode: 403
        }
      }
    }
  })
  findAll(@Query() getUsersDto: GetUsersDto) {
    return this.usersService.findAll(getUsersDto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Obtener perfil del usuario autenticado' })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Perfil del usuario obtenido exitosamente',
    type: User,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      fullName: 'Juan Pérez',
      email: 'juan.perez@afer.com',
      phone: '+591 71000001',
      isActive: true,
      roles: [{ id: '456e7890-e89b-12d3-a456-426614174000', name: 'Vendedor' }],
      createdAt: '2024-01-01T12:00:00Z',
      updatedAt: '2024-01-01T12:00:00Z'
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
    status: 404, 
    description: 'Usuario no encontrado',
    content: {
      'application/json': {
        example: {
          message: 'User not found',
          error: 'Resource not found',
          statusCode: 404
        }
      }
    }
  })
  getProfile(@GetUser('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Actualizar perfil del usuario autenticado' })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiHeader({ name: 'Content-Type', description: 'Tipo de contenido', required: true, example: 'application/json' })
  @ApiBody({ 
    type: UpdateProfileDto,
    examples: {
      ejemploActualizarDatos: {
        summary: '✏️ Actualizar datos personales',
        value: {
          fullName: 'Juan Carlos Pérez',
          phone: '+591 71000001'
        }
      },
      ejemploActualizarPassword: {
        summary: '🔐 Cambiar contraseña',
        value: {
          currentPassword: 'OldPassword123!',
          newPassword: 'NewPassword456!'
        }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Perfil actualizado exitosamente',
    type: User,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      fullName: 'Juan Carlos Pérez',
      email: 'juan.perez@afer.com',
      phone: '+591 71000001',
      updatedAt: '2024-01-02T12:00:00Z'
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Datos inválidos',
    content: {
      'application/json': {
        examples: {
          passwordIncorrecta: {
            summary: 'Contraseña actual incorrecta',
            value: {
              message: 'Current password is incorrect',
              error: 'Unauthorized',
              statusCode: 401
            }
          },
          passwordDebil: {
            summary: 'Nueva contraseña muy débil',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'newPassword', message: 'Password must be at least 8 characters long' }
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
    status: 404, 
    description: 'Usuario no encontrado',
    content: {
      'application/json': {
        example: {
          message: 'User not found',
          error: 'Resource not found',
          statusCode: 404
        }
      }
    }
  })
  updateProfile(
    @GetUser('id') id: string,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(id, updateProfileDto);
  }

  @Auth()
  @Delete('me')
  remove(@GetUser('id') id: string) {
    const idBy = id;
    return this.usersService.remove(id, idBy);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un usuario por ID (solo administradores)' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del usuario a buscar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Usuario encontrado exitosamente',
    type: User,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      fullName: 'Juan Pérez',
      email: 'juan.perez@afer.com',
      phone: '+591 71000001',
      isActive: true,
      roles: [{ id: '456e7890-e89b-12d3-a456-426614174000', name: 'Vendedor' }],
      createdAt: '2024-01-01T12:00:00Z',
      updatedAt: '2024-01-01T12:00:00Z'
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Usuario no encontrado - ID inválido o no existe',
    content: {
      'application/json': {
        example: {
          message: 'User not found',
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
    description: 'Permisos insuficientes - Se requiere permiso users.read',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['users.read'],
          statusCode: 403
        }
      }
    }
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un usuario existente (solo administradores)' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del usuario a actualizar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiHeader({ name: 'Content-Type', description: 'Tipo de contenido', required: true, example: 'application/json' })
  @ApiBody({ 
    type: UpdateUserDto,
    examples: {
      ejemploActualizarDatos: {
        summary: '✏️ Actualizar información del usuario',
        value: {
          fullName: 'Juan Carlos Pérez',
          phone: '+591 71000001',
          isActive: true
        }
      },
      ejemploActualizarRoles: {
        summary: '🔄 Cambiar roles del usuario',
        value: {
          rolesIds: ['456e7890-e89b-12d3-a456-426614174000', '789e0123-e89b-12d3-a456-426614174000']
        }
      },
      ejemploDesactivar: {
        summary: '🔇 Desactivar usuario',
        value: {
          isActive: false
        }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Usuario actualizado exitosamente',
    type: User,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      fullName: 'Juan Carlos Pérez',
      email: 'juan.perez@afer.com',
      phone: '+591 71000001',
      isActive: true,
      roles: [{ id: '456e7890-e89b-12d3-a456-426614174000', name: 'Admin' }],
      updatedAt: '2024-01-02T12:00:00Z'
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Datos inválidos',
    content: {
      'application/json': {
        examples: {
          emailDuplicado: {
            summary: 'Email ya existe',
            value: {
              message: 'Email already exists',
              error: 'Conflict',
              statusCode: 409
            }
          },
          rolesInvalidos: {
            summary: 'Roles no válidos',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'rolesIds[0]', message: 'Role not found' }
              ]
            }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Usuario no encontrado - ID inválido o no existe',
    content: {
      'application/json': {
        example: {
          message: 'User not found',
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
    description: 'Permisos insuficientes - Se requiere permiso users.update',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['users.update'],
          statusCode: 403
        }
      }
    }
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(id, updateUserDto);
  }

  @Auth(PERMISSIONS.USERS.ASSIGN_ACCESS)
  @Patch(':id/access')
  updateUserAccess(
    @Param('id', ParseUUIDPipe) idUser: string,
    @GetUser('id') idBy: string,
    @Body() updateUserAccessDto: UpdateUserAccessDto,
  ) {
    return this.usersService.updateUserAccess(
      idUser,
      updateUserAccessDto,
      idBy,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un usuario (borrado lógico)' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del usuario a eliminar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Usuario eliminado exitosamente (borrado lógico)',
    example: {
      message: 'User deleted successfully',
      id: '123e4567-e89b-12d3-a456-426614174000',
      deletedAt: '2024-01-02T15:30:00Z'
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Usuario no encontrado - ID inválido o ya eliminado',
    content: {
      'application/json': {
        example: {
          message: 'User not found',
          error: 'Resource not found',
          statusCode: 404
        }
      }
    }
  })
  @ApiResponse({ 
    status: 409, 
    description: 'No se puede eliminar el usuario - Tiene datos asociados',
    content: {
      'application/json': {
        example: {
          message: 'Cannot delete user - has associated data',
          error: 'Conflict',
          statusCode: 409,
          associatedData: ['orders', 'cart', 'favorites']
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
    description: 'Permisos insuficientes - Se requiere permiso users.delete',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['users.delete'],
          statusCode: 403
        }
      }
    }
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.remove(id);
  }
}
