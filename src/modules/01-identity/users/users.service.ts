import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import {
  UpdateProfileDto,
  GetUsersDto,
  UpdateUserAccessDto,
  CreateUserDto,
  UpdateUserDto,
} from './dto';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { DataSource, In, Repository } from 'typeorm';
import { UserRole } from './entities/user-role.entity';
import { UserPermission } from './entities/user-permission.entity';
import { Role } from '../roles/entities/role.entity';
import { Permission } from '../permissions/entities/permission.entity';
import { AuditMapperService } from 'src/common/services/audit-mapper.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly auditMapper: AuditMapperService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    const { password, ...rest } = createUserDto;
    const existingUser = await this.userRepository.findOne({
      where: { email: rest.email },
    });

    if (existingUser) {
      throw new BadRequestException('El usuario ya existe');
    }

    const user = this.userRepository.create({
      ...rest,
      password: await bcrypt.hash(password, 10),
      emailVerifiedAt: new Date(), // verificado directamente al ser creado por admin
    });

    const savedUser = await this.userRepository.save(user);

    // sanitisar el usuario antes de devolverlo osea solo devolver lo necesario
    return {
      id: savedUser.id,
      email: savedUser.email,
      fullName: savedUser.fullName,
      phone: savedUser.phone,
      gender: savedUser.gender,
      status: savedUser.status,
      createdAt: savedUser.createdAt,
      audit: await this.auditMapper.resolve({ createdBy: savedUser.createdBy }),
    };
  }

  async findAll(getUsersDto: GetUsersDto) {
    const {
      limit = 10,
      offset = 0,
      search,
      status,
      roleId,
      order = 'DESC',
      sortBy = 'createdAt',
      showDeleted = false,
    } = getUsersDto;

    const allowedSortFields = ['createdAt', 'email', 'fullName', 'status'];
    const validSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';

    const validOrder = ['ASC', 'DESC'].includes(order.toUpperCase())
      ? (order.toUpperCase() as 'ASC' | 'DESC')
      : 'DESC';

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.userRoles', 'userRole')
      .leftJoinAndSelect('userRole.role', 'role');

    if (roleId) {
      queryBuilder.andWhere('userRole.roleId = :roleId', { roleId });
    }

    if (search && search.trim() !== '') {
      queryBuilder.andWhere(
        '(user.email ILIKE :search OR user.fullName ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (status) {
      queryBuilder.andWhere('user.status = :status', { status });
    }

    // ✅ Usar variables validadas
    queryBuilder.orderBy(`user.${validSortBy}`, validOrder);

    if (showDeleted) {
      queryBuilder.withDeleted().andWhere('user.deletedAt IS NOT NULL');
    }

    const [users, total] = await queryBuilder
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const audits = await this.auditMapper.resolveList(
      users.map((u) => ({ createdBy: u.createdBy, updatedBy: u.updatedBy })),
    );

    const sanitizedUsers = users.map((user, i) => ({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      gender: user.gender,
      status: user.status,
      createdAt: user.createdAt,
      audit: audits[i],
      roles: user.userRoles?.map((userRole) => {
        return {
          id: userRole.role.id,
          name: userRole.role.name,
        };
      }),
    }));

    return {
      data: sanitizedUsers,
      meta: {
        total,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: [
        'userRoles',
        'userRoles.role',
        'userRoles.role.rolePermissions',
        'userRoles.role.rolePermissions.permission',
        'userPermissions',
        'userPermissions.permission',
      ],
      select: {
        password: false,
        hashedRefreshToken: false,
        verificationCode: false,
        verificationCodeExpires: false,
        resetPasswordToken: false,
        resetPasswordExpires: false,
      },
      withDeleted: true,
    });
    if (!user) {
      throw new NotFoundException(`El usuario con ID ${id} no fue encontrado`);
    }

    const { userRoles, userPermissions, ...rest } = user;

    const audit = await this.auditMapper.resolve({
      createdBy: user.createdBy,
      updatedBy: user.updatedBy,
      deletedBy: user.deletedBy,
    });

    const roles = userRoles?.map((ur) => {
      const { rolePermissions, ...roleRest } = ur.role;
      const permissions = rolePermissions?.map((rp) => rp.permission.name);
      delete roleRest.createdAt;
      delete roleRest.updatedAt;
      delete roleRest.deletedAt;
      delete roleRest.createdBy;
      delete roleRest.updatedBy;
      delete roleRest.deletedBy;
      return { ...roleRest, permissions };
    });
    const permissions = userPermissions?.map((up) => {
      const { permission } = up;

      return permission.name;
    });

    delete rest.createdBy;
    delete rest.updatedBy;
    delete rest.deletedBy;
    delete rest.googleId;

    return {
      ...rest,
      audit,
      roles,
      permissions,
    };
  }

  // Usado por usuarios normales en /me — NO puede cambiar email
  async updateProfile(id: string, updateProfileDto: UpdateProfileDto) {
    const user = await this.userRepository.preload({ id, ...updateProfileDto });
    if (!user) {
      throw new NotFoundException(`El usuario con ID ${id} no fue encontrado`);
    }
    // El AuditSubscriber setea updatedBy automáticamente desde el CLS
    await this.userRepository.save(user);
    return this.findOne(id);
  }

  // Usado por admins en /:id — PUEDE cambiar email y status
  async updateUserByAdmin(id: string, updateUserDto: UpdateUserDto) {
    const { email, ...rest } = updateUserDto;

    const user = await this.userRepository.preload({ id, ...rest });
    if (!user) {
      throw new NotFoundException(`El usuario con ID ${id} no fue encontrado`);
    }

    if (email && email !== user.email) {
      const emailTaken = await this.userRepository.findOne({
        where: { email },
      });
      if (emailTaken) {
        throw new BadRequestException(
          'El correo electrónico ya está en uso por otro usuario',
        );
      }
      user.email = email.toLowerCase().trim();
      user.emailVerifiedAt = new Date(); // el admin valida el correo directamente
    }

    // El AuditSubscriber setea updatedBy automáticamente desde el CLS
    await this.userRepository.save(user);

    return this.findOne(id);
  }

  async updateUserAccess(
    userId: string,
    updateAccessDto: UpdateUserAccessDto,
    idBy: string,
  ) {
    const { rolesIds, permissions } = updateAccessDto;

    await this.dataSource.transaction(async (manager) => {
      const userRepo = manager.getRepository(User);
      const userRoleRepo = manager.getRepository(UserRole);
      const userPermissionRepo = manager.getRepository(UserPermission);
      const roleRepo = manager.getRepository(Role);
      const permissionRepo = manager.getRepository(Permission);

      // Verificar que el usuario existe
      const user = await userRepo.findOne({ where: { id: userId } });
      if (!user) {
        throw new NotFoundException(
          `El usuario con ID ${userId} no fue encontrado`,
        );
      }

      // ==================== SYNC DE ROLES ====================
      if (rolesIds !== undefined) {
        // Validar que los roles existen
        if (rolesIds.length > 0) {
          const existingRoles = await roleRepo.findBy({
            id: In(rolesIds),
          });

          if (existingRoles.length !== rolesIds.length) {
            throw new NotFoundException(
              'Uno o más roles especificados no existen',
            );
          }
        }

        // Obtener roles actuales
        const currentRoles = await userRoleRepo.find({
          where: { userId },
        });

        const currentRoleIds = currentRoles.map((r) => r.roleId);

        // Roles a agregar
        const rolesToAdd = rolesIds.filter(
          (roleId) => !currentRoleIds.includes(roleId),
        );

        // Roles a eliminar
        const rolesToRemove = currentRoles.filter(
          (r) => !rolesIds.includes(r.roleId),
        );

        if (rolesToRemove.length > 0) {
          await userRoleRepo.remove(rolesToRemove);
        }

        if (rolesToAdd.length > 0) {
          const newRoles = rolesToAdd.map((roleId) =>
            userRoleRepo.create({
              userId,
              roleId,
              assignedBy: idBy, // 👈 AUDITORÍA: Quién asignó el rol
            }),
          );

          await userRoleRepo.save(newRoles);
        }
      }

      // ==================== SYNC DE PERMISOS ====================
      if (permissions !== undefined) {
        const permissionIds = permissions.map((p) => p.permissionId);

        // Validar que los permisos existen
        if (permissionIds.length > 0) {
          const existingPermissions = await permissionRepo.findBy({
            id: In(permissionIds),
          });

          if (existingPermissions.length !== permissionIds.length) {
            throw new NotFoundException(
              'Uno o más permisos especificados no existen',
            );
          }
        }

        // Obtener permisos actuales
        const currentPermissions = await userPermissionRepo.find({
          where: { userId },
        });

        // Permisos a eliminar
        const permissionsToRemove = currentPermissions.filter(
          (cp) => !permissionIds.includes(cp.permissionId),
        );

        if (permissionsToRemove.length > 0) {
          await userPermissionRepo.remove(permissionsToRemove);
        }

        // Procesar permisos (actualizar existentes o crear nuevos)
        for (const pDto of permissions) {
          const current = currentPermissions.find(
            (cp) => cp.permissionId === pDto.permissionId,
          );

          if (current) {
            // Si existe, actualizamos la fecha de expiración
            current.expiresAt = pDto.expiresAt
              ? new Date(pDto.expiresAt)
              : undefined;
            await userPermissionRepo.save(current);
          } else {
            // Si no existe, lo creamos
            const newPermission = userPermissionRepo.create({
              userId,
              permissionId: pDto.permissionId,
              expiresAt: pDto.expiresAt ? new Date(pDto.expiresAt) : undefined,
              grantedBy: idBy,
            });
            await userPermissionRepo.save(newPermission);
          }
        }
      }

      // Actualizar updatedBy del usuario
      user.updatedBy = idBy;
      user.updatedAt = new Date();
      await userRepo.save(user);
    });
    return this.findOne(userId);
  }

  async remove(id: string, idBy: string) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`El usuario con ID ${id} no fue encontrado`);
    }
    // modifico el correo para evitar conflictos al eliminar y guardar de nuevo el usuario
    const emailBefore = user.email;
    user.email = `${emailBefore}_deleted_${Date.now()}`;
    user.deletedBy = idBy;

    await this.userRepository.save(user);

    await this.userRepository.softDelete(user.id); // si el usuario se habilita sus roles y permisos estaran intactos

    const audit = await this.auditMapper.resolve({
      deletedBy: user.deletedBy,
    });

    const deletedBy = audit.deletedBy;
    return {
      success: true,
      message: `El usuario ${user.fullName} ha sido eliminado correctamente`,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: emailBefore,
        deletedAt: new Date(),
        deletedBy,
      },
    };
  }
}
