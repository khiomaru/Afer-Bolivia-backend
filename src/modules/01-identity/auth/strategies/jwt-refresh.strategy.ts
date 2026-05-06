import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(configService: ConfigService) {
    super({
      // Lee el refresh token desde la cookie httpOnly (no desde el header)
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request): string | null => {
          return (
            (req.cookies as Record<string, string>)?.['refresh_token'] ?? null
          );
        },
      ]),
      secretOrKey: (configService.get<string>('JWT_REFRESH_SECRET') ||
        configService.get<string>('JWT_SECRET')) as string,
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: JwtPayload) {
    const refreshToken = (req.cookies as Record<string, string>)?.[
      'refresh_token'
    ];
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token ausente o inválido');
    }
    return { ...payload, refreshToken };
  }
}
