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
  @Auth(PERMISSIONS.USERS.CREATE)
  @ApiOperation({ summary: 'Crear un nuevo usuario' })
  @ApiConsumes('application/json')
  @ApiProduces('application/json')
  @ApiHeader({ name: 'Authorization', description: 'Token de autenticación Bearer', required: true })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: 'Usuario creado exitosamente', type: User })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'Email ya registrado' })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @Auth(PERMISSIONS.USERS.READ)
  @ApiOperation({ summary: 'Obtener todos los usuarios con paginación y filtros' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'isActive', required: false })
  @ApiQuery({ name: 'role', required: false })
  findAll(@Query() getUsersDto: GetUsersDto) {
    return this.usersService.findAll(getUsersDto);
  }

  @Get('me')
  @Auth()
  @ApiOperation({ summary: 'Obtener perfil del usuario autenticado' })
  getProfile(@GetUser('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch('me')
  @Auth()
  @ApiOperation({ summary: 'Actualizar perfil del usuario autenticado' })
  updateProfile(
    @GetUser('id') id: string,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(id, updateProfileDto);
  }

  @Auth()
  @Delete('me')
  @ApiOperation({ summary: 'Eliminar mi propio perfil' })
  removeProfile(@GetUser('id') id: string) {
    return this.usersService.remove(id, id);
  }

  @Get(':id')
  @Auth(PERMISSIONS.USERS.READ)
  @ApiOperation({ summary: 'Obtener un usuario por ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @Auth(PERMISSIONS.USERS.UPDATE)
  @ApiOperation({ summary: 'Actualizar un usuario existente (solo administradores)' })
  @ApiParam({ name: 'id', description: 'UUID del usuario', required: true })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: 'Usuario actualizado exitosamente' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.updateUserByAdmin(id, updateUserDto);
  }

  @Auth(PERMISSIONS.USERS.ASSIGN_ACCESS)
  @Patch(':id/access')
  updateUserAccess(
    @Param('id', ParseUUIDPipe) idUser: string,
    @GetUser('id') idBy: string,
    @Body() updateUserAccessDto: UpdateUserAccessDto,
  ) {
    return this.usersService.updateUserAccess(idUser, updateUserAccessDto, idBy);
  }

  @Delete(':id')
  @Auth(PERMISSIONS.USERS.DELETE)
  @ApiOperation({ summary: 'Eliminar un usuario (borrado lógico)' })
  @ApiParam({ name: 'id', description: 'UUID del usuario', required: true })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser('id') idBy: string,
  ) {
    return this.usersService.remove(id, idBy);
  }
}