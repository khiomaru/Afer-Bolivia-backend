import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { META_PERMISSIONS } from '../decorators/permission-protected.decorator';

interface UserWithPermissions {
  id: string;
  effectivePermissions?: string[];
}

interface RequestWithUser extends Request {
  user?: UserWithPermissions;
}

@Injectable()
export class UserPermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const requiredPermissions = this.reflector.get<string[]>(
      META_PERMISSIONS,
      context.getHandler(),
    );

    // Si no se declararon permisos requeridos, acceso libre
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<RequestWithUser>();
    const user = req.user;

    if (!user) {
      throw new BadRequestException('Usuario no encontrado en el request');
    }

    const effectivePermissions: string[] = user.effectivePermissions ?? [];

    // El usuario necesita al menos uno de los permisos requeridos
    const hasPermission = requiredPermissions.some((required) =>
      effectivePermissions.includes(required),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Acceso denegado. Se requiere al menos uno de los siguientes permisos: [${requiredPermissions.join(', ')}]`,
      );
    }

    return true;
  }
}
