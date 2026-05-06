import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Role } from './entities/role.entity';
import {
  DataSource,
  ILike,
  In,
  IsNull,
  Not,
  Repository,
  FindOptionsWhere,
} from 'typeorm';
import { validate as isUUID } from 'uuid';
import { GetRolesDto } from './dto/get-roles.dto';
import { PermissionsService } from '../permissions/permissions.service';
import { RolePermission } from './entities/role-permission.entity';
import { Permission } from '../permissions/entities/permission.entity';
import { AuditMapperService } from 'src/common/services/audit-mapper.service';

@Injectable()
export class RolesService {
  private readonly logger = new Logger(RolesService.name);

  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    private readonly permissionService: PermissionsService,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    private readonly dataSource: DataSource,
    private readonly auditMapper: AuditMapperService,
  ) {}

  async seedRoles(): Promise<string> {
    this.logger.log('🌱 Iniciando seed de roles...');

    // 1. Asegurar que los permisos estén seeded primero
    await this.permissionService.seedPermissions();

    // 2. Obtener todos los permisos de la BD
    const allPermissions = await this.permissionService.findAll();
    this.logger.log(`📋 Permisos disponibles: ${allPermissions.length}`);

    // 3. Upsert rol super-admin (con TODOS los permisos)
    await this.upsertRoleWithPermissions(
      {
        name: 'Super Admin',
        slug: 'super-admin',
        description: 'Rol con acceso total al sistema',
        isSystem: true,
      },
      allPermissions,
    );

    // 4. Upsert rol user (SIN permisos)
    await this.upsertRoleWithPermissions(
      {
        name: 'User',
        slug: 'user',
        description: 'Rol de usuario estándar sin permisos adicionales',
        isSystem: true,
      },
      [],
    );

    this.logger.log('✅ Seed de roles completado.');
    return 'Seed de roles completado: super-admin (todos los permisos) y user (sin permisos)';
  }

  private async upsertRoleWithPermissions(
    roleData: {
      name: string;
      slug: string;
      description: string;
      isSystem: boolean;
    },
    permissions: Permission[],
  ): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Buscar si ya existe
      let role = await queryRunner.manager.findOne(Role, {
        where: { slug: roleData.slug },
      });

      if (!role) {
        role = queryRunner.manager.create(Role, roleData);
        role = await queryRunner.manager.save(Role, role);
        this.logger.log(`✨ Rol creado: ${roleData.slug}`);
      } else {
        await queryRunner.manager.update(
          Role,
          { id: role.id },
          {
            name: roleData.name,
            description: roleData.description,
            isSystem: roleData.isSystem,
          },
        );
        this.logger.log(`🔄 Rol actualizado: ${roleData.slug}`);
      }

      // Eliminar permisos anteriores del rol
      await queryRunner.manager.delete(RolePermission, { roleId: role.id });

      // Asignar los nuevos permisos
      if (permissions.length > 0) {
        const rolePermissions = permissions.map((permission) =>
          queryRunner.manager.create(RolePermission, {
            roleId: role.id,
            permissionId: permission.id,
          }),
        );
        await queryRunner.manager.save(RolePermission, rolePermissions);
        this.logger.log(
          `🔑 Permisos asignados a '${roleData.slug}': ${permissions.length}`,
        );
      } else {
        this.logger.log(`🚫 Rol '${roleData.slug}' sin permisos asignados`);
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async create(createRoleDto: CreateRoleDto) {
    const { permissionSlugs, permissionIds, ...roleData } = createRoleDto;

    let permissions: Permission[] = [];

    if (permissionIds !== undefined && permissionIds.length > 0) {
      permissions = await this.dataSource.manager.findBy(Permission, {
        id: In(permissionIds),
      });

      if (permissions.length !== permissionIds.length) {
        throw new BadRequestException(
          `Algunos IDs de permisos propuestos no existen o son inválidos.`,
        );
      }
    } else if (permissionSlugs !== undefined && permissionSlugs.length > 0) {
      permissions = await this.permissionService.findBySlugs(permissionSlugs);

      if (permissions.length !== permissionSlugs.length) {
        const foundSlugs = permissions.map((p) => p.slug);
        const missingSlugs = permissionSlugs.filter(
          (slug) => !foundSlugs.includes(slug),
        );
        throw new BadRequestException(
          `Los siguientes permisos no existen o son inválidos: ${missingSlugs.join(', ')}`,
        );
      }
    }

    const role = this.roleRepository.create({
      ...roleData,
    });

    const savedRole = await this.roleRepository.save(role);

    if (permissions.length > 0) {
      const rolePermissions = permissions.map((permission) =>
        this.rolePermissionRepository.create({
          role: savedRole,
          permission,
        }),
      );

      await this.rolePermissionRepository.save(rolePermissions);
    }

    const permissionsSanitized = permissions.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
    }));

    const audit = await this.auditMapper.resolve({
      createdBy: savedRole.createdBy,
    });

    const createdBy = audit.createdBy;

    delete savedRole.createdBy;
    delete savedRole.updatedBy;
    delete savedRole.deletedBy;
    delete savedRole.updatedAt;
    delete savedRole.deletedAt;

    return { ...savedRole, permissions: permissionsSanitized, createdBy };
  }

  async findAll(getRolesDto: GetRolesDto) {
    const {
      limit = 10,
      offset = 0,
      sortBy = 'createdAt',
      order = 'DESC',
      search,
      isSystem,
      showDeleted = false,
    } = getRolesDto;

    const where: FindOptionsWhere<Role> = {};

    if (search && search.trim() !== '') {
      where.name = ILike(`%${search}%`);
    }

    if (isSystem !== undefined) {
      where.isSystem = isSystem;
    }

    if (showDeleted) {
      where.deletedAt = Not(IsNull()); // esto es para mostrar los roles eliminados
    }

    const relations = ['rolePermissions', 'rolePermissions.permission'];

    const [roles, total] = await this.roleRepository.findAndCount({
      where,
      take: limit,
      skip: offset,
      order: {
        [sortBy]: order.toUpperCase() as 'ASC' | 'DESC',
      },
      relations,
      withDeleted: showDeleted,
    });

    const audits = await this.auditMapper.resolveList(
      roles.map((r) => ({ createdBy: r.createdBy, updatedBy: r.updatedBy })),
    );

    // transformar los datos para mostrar solo nombres de permisos
    const transformedRoles = roles.map((role, i) => {
      const { rolePermissions, ...roleData } = role;

      delete roleData.createdBy;
      delete roleData.updatedBy;
      delete roleData.deletedBy;

      return {
        ...roleData,
        audit: audits[i],
        permissions: rolePermissions.map((rp) => rp.permission.name),
      };
    });

    return {
      data: transformedRoles,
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
    let role: Role | null;

    if (isUUID(id)) {
      role = await this.roleRepository.findOne({
        where: { id },
        relations: ['rolePermissions', 'rolePermissions.permission'],
        withDeleted: true,
      });
    } else {
      const queryBuilder = this.roleRepository.createQueryBuilder('role');
      role = await queryBuilder
        .leftJoinAndSelect('role.rolePermissions', 'rolePermissions')
        .leftJoinAndSelect('rolePermissions.permission', 'permission')
        .where(
          'LOWER(role.name) = LOWER(:term) OR LOWER(role.slug) = LOWER(:term)',
          { term: id },
        )
        .getOne();
    }

    if (!role) {
      throw new NotFoundException(`El rol con ID ${id} no fue encontrado`);
    }

    const { rolePermissions, ...roleData } = role;

    const audit = await this.auditMapper.resolve({
      createdBy: role.createdBy,
      updatedBy: role.updatedBy,
      deletedBy: role.deletedBy,
    });

    delete roleData.createdBy;
    delete roleData.updatedBy;
    delete roleData.deletedBy;

    return {
      ...roleData,
      audit,
      permissions: rolePermissions.map((rp) => rp.permission.name),
    };
  }

  async update(id: string, updateRoleDto: UpdateRoleDto) {
    const { permissionSlugs, permissionIds, ...roleData } = updateRoleDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      let permissions: Permission[] = [];

      if (permissionIds !== undefined) {
        if (permissionIds.length > 0) {
          permissions = await queryRunner.manager.findBy(Permission, {
            id: In(permissionIds),
          });

          if (permissions.length !== permissionIds.length) {
            const foundIds = permissions.map((p) => p.id);
            const missingIds = permissionIds.filter(
              (id) => !foundIds.includes(id),
            );
            throw new BadRequestException(
              `Algunos IDs de permisos propuestos no existen o son inválidos: ${missingIds.join(', ')}`,
            );
          }
        }
      } else if (permissionSlugs !== undefined) {
        if (permissionSlugs.length > 0) {
          permissions =
            await this.permissionService.findBySlugs(permissionSlugs);

          if (permissions.length !== permissionSlugs.length) {
            const foundSlugs = permissions.map((p) => p.slug);
            const missingSlugs = permissionSlugs.filter(
              (slug) => !foundSlugs.includes(slug),
            );
            throw new BadRequestException(
              `Los siguientes permisos no existen o son inválidos: ${missingSlugs.join(', ')}`,
            );
          }
        }
      }

      const role = await this.roleRepository.preload({
        id,
        ...roleData,
      });

      if (!role) {
        throw new NotFoundException(`Role con id ${id} no fue encontrado`);
      }

      const hasPermissionsToUpdate =
        permissionIds !== undefined || permissionSlugs !== undefined;

      if (hasPermissionsToUpdate) {
        const currentRolePermissions = await queryRunner.manager.find(
          RolePermission,
          { where: { role: { id } }, relations: { permission: true } },
        );

        const incomingPermissionIds = new Set(permissions.map((p) => p.id));
        const existingPermissionIds = new Set(
          currentRolePermissions.map((rp) => rp.permission.id),
        );

        const toAdd = permissions.filter(
          (p) => !existingPermissionIds.has(p.id),
        );
        if (toAdd.length > 0) {
          const newRolePermissions = toAdd.map((permission) =>
            queryRunner.manager.create(RolePermission, {
              role,
              permission: { id: permission.id },
            }),
          );
          await queryRunner.manager.save(RolePermission, newRolePermissions);
        }

        const toRemove = currentRolePermissions.filter(
          (rp) => !incomingPermissionIds.has(rp.permission.id),
        );
        if (toRemove.length > 0) {
          await queryRunner.manager.remove(RolePermission, toRemove);
        }

        role.updatedAt = new Date();
      }

      await queryRunner.manager.save(Role, role);
      await queryRunner.commitTransaction();

      if (hasPermissionsToUpdate) {
        return {
          ...role,
          permissions: permissions,
        };
      }

      return this.findOne(id);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async remove(id: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const role = await queryRunner.manager.findOne(Role, {
        where: { id },
        relations: { rolePermissions: true },
      });

      if (!role) {
        throw new NotFoundException(`Role con id ${id} no fue encontrado`);
      }

      if (role.isSystem) {
        throw new BadRequestException(
          `No se puede eliminar un rol del sistema`,
        );
      }

      // hacer soft-remove de role y reescribir slugs/names para evitar restricciones unique
      const beforeName = role.name;
      const beforeSlug = role.slug;

      role.name = `${beforeName}-ELIMINADO-${role.id}`;
      role.slug = `${beforeSlug}-eliminado-${role.id}`;

      // role.deletedBy = idBy;
      await queryRunner.manager.softRemove(role);

      await queryRunner.commitTransaction();

      const audit = await this.auditMapper.resolve({
        deletedBy: role.deletedBy,
      });
      const deletedBy = audit.deletedBy;

      return {
        success: true,
        message: `El rol ${beforeName} ha sido eliminado correctamente`,
        role: {
          id: id,
          name: beforeName,
          slug: beforeSlug,
          deletedAt: role.deletedAt,
          deletedBy,
        },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
