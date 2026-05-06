import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { BannersService } from './banners.service';
import { CreateBannerDto } from './dto/create-banner.dto';
import { UpdateBannerDto } from './dto/update-banner.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiQuery, ApiHeader, ApiConsumes, ApiProduces } from '@nestjs/swagger';
import { Banner } from './entities/banner.entity';

import { GetBannersDto } from './dto/get-banners.dto';

import { ReorderBannersDto } from './dto/reorder-banners.dto';
import { Auth } from 'src/modules/01-identity/auth/decorators/auth.decorator';

@ApiTags('Banners')
@Controller('banners')
export class BannersController {
  constructor(private readonly bannersService: BannersService) {}

  @Auth('banners.create')
  @Post()
  @ApiOperation({ summary: 'Crear un nuevo banner' })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiHeader({ name: 'Content-Type', description: 'Tipo de contenido', required: true, example: 'application/json' })
  @ApiBody({ 
    type: CreateBannerDto,
    examples: {
      ejemploCompleto: {
        summary: '✅ Banner completo con todas las opciones',
        value: {
          title: 'CyberMonday 2024',
          description: 'Los mejores descuentos del año en tecnología',
          image: 'https://cdn.example.com/banners/cybermonday.jpg',
          ctaLabel: 'Ver Ofertas',
          ctaUrl: '/products?category=tech',
          order: 1,
          isActive: true,
          startsAt: '2024-11-25T00:00:00Z',
          endsAt: '2024-11-30T23:59:59Z',
          categoriesIds: ['123e4567-e89b-12d3-a456-426614174000'],
          productsIds: ['456e7890-e89b-12d3-a456-426614174000'],
          brandsIds: ['789e0123-e89b-12d3-a456-426614174000']
        }
      },
      ejemploSimple: {
        summary: '📝 Banner simple solo con campos requeridos',
        value: {
          title: 'Banner Simple',
          image: 'https://cdn.example.com/banners/simple.jpg'
        }
      },
      ejemploTemporal: {
        summary: '⏰ Banner con fechas de campaña',
        value: {
          title: 'Oferta Verano',
          description: 'Aprovecha nuestras ofertas de verano',
          image: 'https://cdn.example.com/banners/verano.jpg',
          isActive: true,
          startsAt: '2024-06-01T00:00:00Z',
          endsAt: '2024-08-31T23:59:59Z'
        }
      }
    }
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Banner creado exitosamente',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', example: '123e4567-e89b-12d3-a456-426614174000' },
        title: { type: 'string', example: 'CyberMonday 2024' },
        description: { type: 'string', example: 'Los mejores descuentos del año' },
        image: { type: 'string', example: 'https://cdn.example.com/banners/cybermonday.jpg' },
        isActive: { type: 'boolean', example: true },
        createdAt: { type: 'string', example: '2024-01-01T12:00:00Z' }
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Datos inválidos o faltantes',
    content: {
      'application/json': {
        examples: {
          tituloFaltante: {
            summary: 'Título requerido',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'title', message: 'Title is required' },
                { field: 'image', message: 'Image URL is required' }
              ]
            }
          },
          formatoInvalido: {
            summary: 'Formato de URL inválido',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'image', message: 'Invalid URL format' },
                { field: 'order', message: 'Order must be a positive number' }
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
    description: 'Permisos insuficientes - Se requiere permiso banners.create',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['banners.create'],
          statusCode: 403
        }
      }
    }
  })
  create(@Body() createBannerDto: CreateBannerDto) {
    return this.bannersService.create(createBannerDto);
  }

  @Auth('banners.read')
  @Get()
  @ApiOperation({ summary: 'Obtener todos los banners con paginación y filtros' })
  @ApiQuery({ name: 'page', description: 'Número de página', required: false, example: 1, type: 'number' })
  @ApiQuery({ name: 'limit', description: 'Límite de resultados por página', required: false, example: 10, type: 'number' })
  @ApiQuery({ name: 'isActive', description: 'Filtrar por estado activo', required: false, example: true, type: 'boolean' })
  @ApiQuery({ name: 'search', description: 'Buscar en título y descripción', required: false, example: 'cyber', type: 'string' })
  @ApiQuery({ name: 'showDeleted', description: 'Incluir banners eliminados', required: false, example: false, type: 'boolean' })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Lista de banners obtenida exitosamente',
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/Banner' }
        },
        meta: {
          type: 'object',
          properties: {
            total: { type: 'number', example: 25 },
            page: { type: 'number', example: 1 },
            limit: { type: 'number', example: 10 },
            totalPages: { type: 'number', example: 3 }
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
    description: 'Permisos insuficientes - Se requiere permiso banners.read',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['banners.read'],
          statusCode: 403
        }
      }
    }
  })
  findAll(@Query() getBannersDto: GetBannersDto) {
    return this.bannersService.findAll(getBannersDto);
  }

  @Auth('banners.update')
  @Patch('reorder')
  @ApiOperation({ summary: 'Reordenar banners - Actualiza el orden de múltiples banners' })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiHeader({ name: 'Content-Type', description: 'Tipo de contenido', required: true, example: 'application/json' })
  @ApiBody({ 
    type: ReorderBannersDto,
    examples: {
      ejemploTresBanners: {
        summary: '🔄 Reordenar 3 banners',
        value: {
          bannerIds: [
            '123e4567-e89b-12d3-a456-426614174000',
            '456e7890-e89b-12d3-a456-426614174000',
            '789e0123-e89b-12d3-a456-426614174000'
          ]
        }
      },
      ejemploUnBanner: {
        summary: '📍 Mover un banner al principio',
        value: {
          bannerIds: ['456e7890-e89b-12d3-a456-426614174000']
        }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Banners reordenados exitosamente',
    example: {
      message: 'Banners reordenados correctamente',
      updatedCount: 3
    }
  })
  @ApiResponse({ status: 400, description: 'Datos inválidos - Lista vacía o IDs inválidos' })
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
    description: 'Permisos insuficientes - Se requiere permiso banners.update',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['banners.update'],
          statusCode: 403
        }
      }
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Uno o más banners no encontrados',
    content: {
      'application/json': {
        example: {
          message: 'One or more banners not found',
          error: 'Resource not found',
          statusCode: 404
        }
      }
    }
  })
  reorder(@Body() reorderBannersDto: ReorderBannersDto) {
    return this.bannersService.reorder(reorderBannersDto);
  }

  @Auth('banners.read')
  @Get(':id')
  @ApiOperation({ summary: 'Obtener un banner por ID' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del banner a buscar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Banner encontrado exitosamente',
    type: Banner,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      title: 'Oferta Especial',
      description: 'Descuentos de hasta 50%',
      image: 'https://example.com/banner.jpg',
      ctaLabel: 'Ver Ofertas',
      ctaUrl: '/products',
      order: 1,
      isActive: true,
      startsAt: '2024-01-01T00:00:00Z',
      endsAt: '2024-12-31T23:59:59Z',
      createdAt: '2024-01-01T12:00:00Z',
      updatedAt: '2024-01-01T12:00:00Z'
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Banner no encontrado - ID inválido o no existe',
    content: {
      'application/json': {
        example: {
          message: 'Banner not found',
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
    description: 'Permisos insuficientes - Se requiere permiso banners.read',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['banners.read'],
          statusCode: 403
        }
      }
    }
  })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.bannersService.findOne(id);
  }

  @Auth('banners.update')
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un banner existente' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del banner a actualizar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiHeader({ name: 'Content-Type', description: 'Tipo de contenido', required: true, example: 'application/json' })
  @ApiBody({ 
    type: UpdateBannerDto,
    examples: {
      ejemploActualizarTitulo: {
        summary: '✏️ Actualizar título y descripción',
        value: {
          title: 'Nuevo Título',
          description: 'Nueva descripción actualizada'
        }
      },
      ejemploActivar: {
        summary: '🟢 Activar banner',
        value: {
          isActive: true
        }
      },
      ejemploActualizarCTA: {
        summary: '🔗 Actualizar botón de llamada a la acción',
        value: {
          ctaLabel: 'Comprar Ahora',
          ctaUrl: '/checkout'
        }
      },
      ejemploActualizarImagen: {
        summary: '🖼️ Cambiar imagen del banner',
        value: {
          image: 'https://cdn.example.com/banners/nueva-imagen.jpg'
        }
      }
    }
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Banner actualizado exitosamente',
    type: Banner,
    example: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      title: 'Oferta Actualizada',
      description: 'Nueva descripción',
      image: 'https://example.com/new-banner.jpg',
      ctaLabel: 'Comprar Ahora',
      ctaUrl: '/checkout',
      isActive: true,
      updatedAt: '2024-01-02T12:00:00Z'
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'Datos inválidos',
    content: {
      'application/json': {
        examples: {
          tituloInvalido: {
            summary: 'Título demasiado largo',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'title', message: 'Title must be less than 255 characters' }
              ]
            }
          },
          formatoInvalido: {
            summary: 'Formato de fecha inválido',
            value: {
              message: 'Validation failed',
              errors: [
                { field: 'startsAt', message: 'Invalid date format' }
              ]
            }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Banner no encontrado - ID inválido o no existe',
    content: {
      'application/json': {
        example: {
          message: 'Banner not found',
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
    description: 'Permisos insuficientes - Se requiere permiso banners.update',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['banners.update'],
          statusCode: 403
        }
      }
    }
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateBannerDto: UpdateBannerDto,
  ) {
    return this.bannersService.update(id, updateBannerDto);
  }

  @Auth('banners.delete')
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un banner (borrado lógico)' })
  @ApiParam({ 
    name: 'id', 
    description: 'UUID del banner a eliminar (v4)', 
    required: true, 
    example: '123e4567-e89b-12d3-a456-426614174000',
    schema: { type: 'string', format: 'uuid' }
  })
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true, example: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @ApiProduces('application/json')
  @ApiResponse({ 
    status: 200, 
    description: 'Banner eliminado exitosamente (borrado lógico)',
    example: {
      message: 'Banner eliminado correctamente',
      id: '123e4567-e89b-12d3-a456-426614174000',
      deletedAt: '2024-01-02T15:30:00Z'
    }
  })
  @ApiResponse({ 
    status: 404, 
    description: 'Banner no encontrado - ID inválido o ya eliminado',
    content: {
      'application/json': {
        example: {
          message: 'Banner not found',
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
    description: 'Permisos insuficientes - Se requiere permiso banners.delete',
    content: {
      'application/json': {
        example: {
          message: 'Forbidden resource',
          error: 'Insufficient permissions',
          required: ['banners.delete'],
          statusCode: 403
        }
      }
    }
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.bannersService.remove(id);
  }
}
