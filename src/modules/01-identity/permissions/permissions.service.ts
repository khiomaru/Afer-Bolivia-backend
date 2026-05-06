import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { validate as isUUID } from 'uuid';
import { Permission } from './entities/permission.entity';
import {
  PERMISSIONS,
  PERMISSION_METADATA,
} from 'src/common/constants/permissions';

@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);

  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  async seedPermissions(): Promise<string> {
    this.logger.log('🌱 Iniciando seed de permisos...');

    // 1. Obtener todos los slugs válidos desde las constantes
    const validSlugs = new Set<string>();
    for (const moduleKey of Object.keys(PERMISSIONS)) {
      const module = PERMISSIONS[moduleKey as keyof typeof PERMISSIONS];
      for (const actionKey of Object.keys(module)) {
        validSlugs.add(module[actionKey as keyof typeof module] as string);
      }
    }

    // 2. Obtener todos los permisos actuales en la base de datos
    const existingPermissions = await this.permissionRepository.find();

    // 3. Determinar cuáles eliminar (existen en BD pero no en constantes)
    const permissionsToDelete = existingPermissions.filter(
      (permission) => !validSlugs.has(permission.slug),
    );

    if (permissionsToDelete.length > 0) {
      // Eliminar los obsoletos
      await this.permissionRepository.remove(permissionsToDelete);
      this.logger.log(
        `🧹 Se eliminaron ${permissionsToDelete.length} permisos obsoletos.`,
      );
    }

    // 4. Determinar cuáles crear (existen en constantes pero no en BD)
    const existingSlugs = new Set(existingPermissions.map((p) => p.slug));
    const permissionsToCreate: Partial<Permission>[] = [];

    for (const slug of validSlugs) {
      if (!existingSlugs.has(slug)) {
        const metadata =
          PERMISSION_METADATA[slug as keyof typeof PERMISSION_METADATA];

        const [moduleSlug, actionSlug] = slug.split('.');

        permissionsToCreate.push({
          slug,
          name: metadata?.name || slug,
          description: metadata?.description || '',
          module: moduleSlug,
          action: actionSlug,
        });
      }
    }

    if (permissionsToCreate.length > 0) {
      await this.permissionRepository.save(permissionsToCreate);
      this.logger.log(
        `✨ Se crearon ${permissionsToCreate.length} permisos nuevos.`,
      );
    } else {
      this.logger.log(
        '✅ Todos los permisos ya existen, nada nuevo que crear.',
      );
    }

    return 'Seed completed';
  }

  async findAll(): Promise<Permission[]> {
    const permissions = await this.permissionRepository.find({
      order: { module: 'ASC', action: 'ASC' },
    });

    return permissions.map((permission) => {
      delete permission.updatedAt;
      delete permission.deletedAt;
      return permission;
    });
  }

  async findBySlugs(slugs: string[]): Promise<Permission[]> {
    const permissions = await this.permissionRepository
      .createQueryBuilder('permission')
      .where('permission.slug IN (:...slugs)', { slugs })
      .getMany();
    return permissions.map((permission) => {
      delete permission.updatedAt;
      delete permission.deletedAt;
      return permission;
    });
  }

  async findOne(term: string): Promise<Permission> {
    const permission = isUUID(term)
      ? await this.permissionRepository.findOne({ where: { id: term } })
      : await this.permissionRepository.findOne({ where: { slug: term } });

    if (!permission) {
      throw new NotFoundException(
        `Permiso con id o slug "${term}" no encontrado`,
      );
    }

    delete permission.updatedAt;
    delete permission.deletedAt;
    return permission;
  }
}
