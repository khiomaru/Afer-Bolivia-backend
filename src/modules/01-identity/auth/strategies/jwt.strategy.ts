import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../../users/entities/user.entity';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UserStatus } from 'src/common/constants/user-status.enum';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    configService: ConfigService,
  ) {
    super({
      secretOrKey: configService.get<string>('JWT_SECRET') as string,
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    });
  }

  async validate(payload: JwtPayload): Promise<any> {
    const { id } = payload;

    // Cargamos el usuario junto con todos sus permisos efectivos:
    //  - Permisos directos (user_permissions → permission)
    //  - Permisos heredados de roles (user_roles → role → role_permissions → permission)
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.id = :id', { id })
      // Permisos directos del usuario
      .leftJoinAndSelect('user.userPermissions', 'userPermission')
      .leftJoinAndSelect('userPermission.permission', 'directPermission')
      // Permisos a través de roles
      .leftJoinAndSelect('user.userRoles', 'userRole')
      .leftJoinAndSelect('userRole.role', 'role')
      .leftJoinAndSelect('role.rolePermissions', 'rolePermission')
      .leftJoinAndSelect('rolePermission.permission', 'rolePermissionItem')
      .getOne();

    if (!user) {
      throw new UnauthorizedException('El usuario no existe');
    }

    if (user.status === UserStatus.INACTIVE) {
      throw new UnauthorizedException('El usuario no esta activo');
    }
    if (user.status === UserStatus.BLOCKED) {
      throw new UnauthorizedException('El usuario se encuentra bloqueado');
    }

    if (!user.emailVerifiedAt) {
      throw new UnauthorizedException(
        'Debes verificar tu correo electrónico para acceder a esta funcionalidad.',
      );
    }

    // Consolidar permisos efectivos en un Set para evitar duplicados
    const effectivePermissions = new Set<string>();

    // 1. Permisos directos
    const now = new Date();
    for (const up of user.userPermissions ?? []) {
      const isExpired = up.expiresAt && up.expiresAt < now; // esto uno es para ver si es null o undefined y el otro es para comparar la fecha
      if (up.permission?.slug && !isExpired) {
        effectivePermissions.add(up.permission.slug);
      }
    }

    // 2. Permisos desde roles
    for (const ur of user.userRoles ?? []) {
      for (const rp of ur.role?.rolePermissions ?? []) {
        if (rp.permission?.slug) {
          effectivePermissions.add(rp.permission.slug);
        }
      }
    }

    // Limpiamos las relaciones pesadas antes de devolver el usuario
    // para no exponerlas en el response
    delete user.userPermissions;
    delete user.userRoles;

    return {
      ...user,
      effectivePermissions: [...effectivePermissions],
    };
  }
}
