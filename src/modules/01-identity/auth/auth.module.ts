import { forwardRef, Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { UsersModule } from '../users/users.module';
import { UserPermissionGuard } from './guards/user-permission.guard';
import { EmailService } from './services/email.service';

@Module({
  imports: [
    ConfigModule,
    forwardRef(() => UsersModule), // esto es para evitar la dependencia circular
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        return {
          secret: configService.get('JWT_SECRET'),
          signOptions: {
            expiresIn: '2h',
          },
        };
      },
    }),
  ],

  controllers: [AuthController],
  providers: [
    AuthService,
    EmailService,
    JwtStrategy,
    JwtRefreshStrategy,
    GoogleStrategy,
    UserPermissionGuard,
  ],
  exports: [
    JwtStrategy,
    JwtRefreshStrategy,
    PassportModule,
    JwtModule,
    UserPermissionGuard,
  ],
})
export class AuthModule {}
