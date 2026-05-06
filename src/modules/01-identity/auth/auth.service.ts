import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import {
  LoginUserDto,
  CreateUserDto,
  VerifyEmailDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  UpdatePasswordDto,
  ResendVerificationDto,
} from './dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { EmailService } from './services/email.service';
import { GoogleProfile } from './strategies/google.strategy';
import { UserStatus } from 'src/common/constants/user-status.enum';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  // ─── Store temporal para flujo OAuth (código de un solo uso) ──
  private readonly tempStore = new Map<
    string,
    { tokens: Tokens; expiresAt: number }
  >();

  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
  ) {}

  //el register es solo para que el usuario se registre el mismo
  async registerUser(createUserDto: CreateUserDto) {
    const { password, ...rest } = createUserDto;

    const existingUser = await this.usersRepository.findOne({
      where: { email: rest.email },
      withDeleted: true,
    });

    if (existingUser) {
      if (!existingUser.password && existingUser.googleId) {
        throw new BadRequestException(
          'Este correo ya está registrado con Google. Inicia sesión con Google y configura una contraseña desde tu perfil.',
        );
      }
      throw new BadRequestException(
        'Este correo electrónico ya está registrado',
      );
    }

    const verificationCode = this.generateCode();
    const verificationCodeExpires = this.addMinutes(new Date(), 15);

    const user = this.usersRepository.create({
      ...rest,
      password: await bcrypt.hash(password, 10),
      verificationCode,
      verificationCodeExpires,
    });
    await this.usersRepository.save(user);

    this.emailService
      .sendVerificationEmail(user.email, verificationCode, user.fullName)
      .catch(() => {});

    const tokens = await this.getTokens({ id: user.id });
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      gender: user.gender,
      emailVerified: user.emailVerifiedAt !== null,
      status: user.status,
      ...tokens,
    };
  }

  async loginUser(loginUserDto: LoginUserDto) {
    const { email, password } = loginUserDto;
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email })
      .addSelect(['user.password', 'user.googleId', 'user.emailVerifiedAt'])
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.password) {
      throw new UnauthorizedException(
        'Esta cuenta fue registrada con Google. Usa el botón "Iniciar sesión con Google".',
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.emailVerifiedAt) {
      throw new UnauthorizedException(
        'Debes verificar tu correo electrónico antes de iniciar sesión. Revisa tu bandeja de entrada.',
      );
    }

    this.checkUserStatus(user);

    const tokens = await this.getTokens({ id: user.id });
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    await this.usersRepository.update(user.id, {
      lastLoginAt: () => 'CURRENT_TIMESTAMP',
    });

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      gender: user.gender,
      emailVerified: !!user.emailVerifiedAt,
      status: user.status,
      ...tokens,
    };
  }

  async refreshTokens(userId: string, refreshToken: string) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      select: ['id', 'hashedRefreshToken'],
    });

    if (!user || !user.hashedRefreshToken) {
      throw new UnauthorizedException('Acceso denegado');
    }

    const isRefreshTokenValid = await bcrypt.compare(
      refreshToken,
      user.hashedRefreshToken,
    );

    if (!isRefreshTokenValid) {
      throw new UnauthorizedException('Acceso denegado');
    }

    const tokens = await this.getTokens({ id: user.id });
    await this.updateRefreshToken(user.id, tokens.refreshToken);

    return tokens;
  }

  async logout(userId: string) {
    await this.usersRepository.update(userId, {
      hashedRefreshToken: null,
    });
    return { ok: true, message: 'Sesión cerrada correctamente' };
  }

  async googleAuth(googleProfile: GoogleProfile) {
    const { id: googleId, email, fullName } = googleProfile;

    // Try to find user by googleId first
    let user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.googleId = :googleId', { googleId })
      .addSelect(['user.password'])
      .getOne();

    if (user) {
      // Existing Google user → login
      this.checkUserStatus(user);

      const tokens = await this.getTokens({ id: user.id });
      await this.updateRefreshToken(user.id, tokens.refreshToken);
      await this.usersRepository.update(user.id, {
        lastLoginAt: () => 'CURRENT_TIMESTAMP',
      });

      return {
        ...user,
        ...tokens,
        emailVerified: !!user.emailVerifiedAt,
      };
    }

    // Try to find by email → link Google account
    user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email })
      .addSelect(['user.password'])
      .getOne();

    if (user) {
      // Link Google to existing account
      this.checkUserStatus(user);

      await this.usersRepository.update(user.id, {
        googleId,
        emailVerifiedAt: user.emailVerifiedAt ?? (() => 'CURRENT_TIMESTAMP'),
      });

      const tokens = await this.getTokens({ id: user.id });
      await this.updateRefreshToken(user.id, tokens.refreshToken);
      await this.usersRepository.update(user.id, {
        lastLoginAt: () => 'CURRENT_TIMESTAMP',
      });

      user.googleId = googleId;
      return {
        ...user,
        ...tokens,
        emailVerified: true,
      };
    }

    // New user → create with Google
    const newUser = this.usersRepository.create({
      email,
      fullName,
      googleId,
      emailVerifiedAt: new Date(), // Google accounts have verified email
    });
    await this.usersRepository.save(newUser);

    const tokens = await this.getTokens({ id: newUser.id });
    await this.updateRefreshToken(newUser.id, tokens.refreshToken);

    delete newUser.password;

    return {
      ...newUser,
      ...tokens,
      emailVerified: true,
    };
  }

  // ─── VERIFY EMAIL ─────────────────────────────────────────
  async verifyEmail(verifyEmailDto: VerifyEmailDto) {
    const { code } = verifyEmailDto;

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.verificationCode = :code', { code })
      .addSelect(['user.verificationCode', 'user.verificationCodeExpires'])
      .getOne();

    if (!user) {
      throw new BadRequestException('Código de verificación inválido');
    }

    if (
      !user.verificationCodeExpires ||
      user.verificationCodeExpires < new Date()
    ) {
      throw new BadRequestException(
        'El código de verificación ha expirado. Solicita uno nuevo.',
      );
    }

    await this.usersRepository.update(user.id, {
      emailVerifiedAt: () => 'CURRENT_TIMESTAMP',
      verificationCode: null,
      verificationCodeExpires: null,
    });

    return { ok: true, message: 'Correo verificado correctamente' };
  }

  async resendVerificationEmail(resendVerificationDto: ResendVerificationDto) {
    const { email } = resendVerificationDto;

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email })
      .addSelect(['user.verificationCode', 'user.verificationCodeExpires'])
      .getOne();

    // Always return same message to prevent email enumeration
    if (!user || user.emailVerifiedAt) {
      return {
        ok: true,
        message:
          'Si el correo está registrado y no está verificado, recibirás un nuevo código.',
      };
    }

    const verificationCode = this.generateCode();
    const verificationCodeExpires = this.addMinutes(new Date(), 15);

    await this.usersRepository.update(user.id, {
      verificationCode,
      verificationCodeExpires,
    });

    this.emailService
      .sendVerificationEmail(user.email, verificationCode, user.fullName)
      .catch(() => {});

    return {
      ok: true,
      message:
        'Si el correo está registrado y no está verificado, recibirás un nuevo código.',
    };
  }

  async forgotPassword(forgotPasswordDto: ForgotPasswordDto) {
    const { email } = forgotPasswordDto;

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.email = :email', { email })
      .addSelect([
        'user.password',
        'user.resetPasswordToken',
        'user.resetPasswordExpires',
      ])
      .getOne();

    // Always return same message to prevent email enumeration
    if (!user) {
      return {
        ok: true,
        message:
          'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.',
      };
    }

    // If user has no password (Google-only), still return same message
    if (!user.password) {
      return {
        ok: true,
        message:
          'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.',
      };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    const resetPasswordExpires = this.addMinutes(new Date(), 60);

    await this.usersRepository.update(user.id, {
      resetPasswordToken: hashedResetToken,
      resetPasswordExpires,
    });

    this.emailService
      .sendResetPasswordEmail(user.email, resetToken, user.fullName)
      .catch(() => {});

    return {
      ok: true,
      message:
        'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.',
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    const { token, password } = resetPasswordDto;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.resetPasswordToken = :hashedToken', { hashedToken })
      .addSelect([
        'user.password',
        'user.resetPasswordToken',
        'user.resetPasswordExpires',
      ])
      .getOne();

    if (!user) {
      throw new BadRequestException('Token inválido o expirado');
    }

    if (!user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
      throw new BadRequestException('Token inválido o expirado');
    }

    await this.usersRepository.update(user.id, {
      password: await bcrypt.hash(password, 10),
      resetPasswordToken: null,
      resetPasswordExpires: null,
      hashedRefreshToken: null, // Force re-login on all devices
    });

    return { ok: true, message: 'Contraseña restablecida correctamente' };
  }

  // ─── UPDATE PASSWORD ───────────────────────────────────────
  async updatePassword(userId: string, updatePasswordDto: UpdatePasswordDto) {
    const { currentPassword, newPassword } = updatePasswordDto;

    const user = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.id = :id', { id: userId })
      .addSelect(['user.password'])
      .getOne();

    if (!user) {
      throw new BadRequestException('Usuario no encontrado');
    }

    if (!user.password) {
      throw new BadRequestException(
        'Esta cuenta fue registrada con Google. Configura una contraseña desde tu perfil primero.',
      );
    }

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw new BadRequestException('La contraseña actual es incorrecta');
    }

    await this.usersRepository.update(user.id, {
      password: await bcrypt.hash(newPassword, 10),
      hashedRefreshToken: null, // Force re-login on all devices
    });

    return { ok: true, message: 'Contraseña actualizada correctamente' };
  }

  // ─── GOOGLE TEMP CODE ─────────────────────────────────────
  createTemporaryCode(tokens: Tokens): string {
    // Limpiar entradas expiradas antes de agregar una nueva
    const now = Date.now();
    for (const [key, value] of this.tempStore.entries()) {
      if (now > value.expiresAt) {
        this.tempStore.delete(key);
      }
    }

    const code = crypto.randomBytes(16).toString('hex');
    const expiresAt = now + 2 * 60 * 1000; // expira en 2 minutos
    this.tempStore.set(code, { tokens, expiresAt });
    return code;
  }

  exchangeTemporaryCode(code: string): Tokens {
    // Validar primero que el código fue enviado
    if (!code) {
      throw new BadRequestException('Código requerido');
    }

    const entry = this.tempStore.get(code);

    if (!entry) {
      throw new UnauthorizedException('Código inválido o ya utilizado');
    }

    if (Date.now() > entry.expiresAt) {
      this.tempStore.delete(code);
      throw new UnauthorizedException('El código ha expirado');
    }

    this.tempStore.delete(code); // un solo uso
    return entry.tokens;
  }

  // ─── HELPERS ───────────────────────────────────────────────
  private checkUserStatus(user: User) {
    if (user.status === UserStatus.INACTIVE) {
      throw new BadRequestException(
        'Tu cuenta está inactiva. Contacta al soporte técnico para más información.',
      );
    }
    if (user.status === UserStatus.BLOCKED) {
      throw new BadRequestException(
        'Tu cuenta está bloqueada. Contacta al soporte técnico para más información.',
      );
    }
  }

  private async updateRefreshToken(userId: string, refreshToken: string) {
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.usersRepository.update(userId, { hashedRefreshToken });
  }

  private async getTokens(payload: JwtPayload) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, {
        secret:
          this.configService.get<string>('JWT_REFRESH_SECRET') ||
          this.configService.get<string>('JWT_SECRET'),
        expiresIn: '7d',
      }),
    ]);
    return { accessToken, refreshToken };
  }

  private generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  private addMinutes(date: Date, minutes: number): Date {
    return new Date(date.getTime() + minutes * 60000);
  }
}
