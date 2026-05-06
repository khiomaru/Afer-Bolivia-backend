import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  UseGuards,
  Req,
  Res,
  Headers,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  CreateUserDto,
  LoginUserDto,
  VerifyEmailDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  UpdatePasswordDto,
  ResendVerificationDto,
} from './dto';
import { ExchangeGoogleCodeDto } from './dto/exchange-google-code.dto';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from './decorators/get-user.decorator';
import { User } from '../users/entities/user.entity';
import { RawHeaders } from './decorators/raw-headers.decorator';
import { IncomingHttpHeaders } from 'http';
import { Auth } from './decorators/auth.decorator';
import { PERMISSIONS } from 'src/common/constants/permissions';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { RequestWithGoogleUser } from './interfaces';
import { setRefreshCookie, clearRefreshCookie } from './utils/cookie.utils';
import { ApiBearerAuth, ApiCookieAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('register')
  async registerUser(
    @Body() createUserDto: CreateUserDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.registerUser(createUserDto);
    const { refreshToken, ...data } = result;
    setRefreshCookie(res, refreshToken);
    return data;
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  async loginUser(
    @Body() loginUserDto: LoginUserDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.loginUser(loginUserDto);
    const { refreshToken, ...data } = result;
    setRefreshCookie(res, refreshToken);
    return data;
  }

  // El refresh token viene automáticamente en la cookie, no en el body
  @ApiCookieAuth('refresh_token')
  @UseGuards(AuthGuard('jwt-refresh'))
  @Post('refresh')
  async refreshTokens(
    @GetUser('id') userId: string,
    @GetUser('refreshToken') refreshToken: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.refreshTokens(userId, refreshToken);
    const { refreshToken: newRefreshToken, ...data } = result;
    setRefreshCookie(res, newRefreshToken);
    return data;
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Post('logout')
  async logout(
    @GetUser('id') userId: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    clearRefreshCookie(res);
    return this.authService.logout(userId);
  }

  // ─── Google OAuth ──────────────────────────────────────────
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {
    // passport redirige a Google
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(
    @Req() req: RequestWithGoogleUser,
    @Res() res: Response,
  ) {
    const googleProfile = req.user;
    const result = await this.authService.googleAuth(googleProfile!);

    // Generamos un código temporal de un solo uso (expira en 2 min)
    // Los tokens NUNCA van en la URL por seguridad
    const code = this.authService.createTemporaryCode({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });

    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');

    // Sanitización: evitar Open Redirect si FRONTEND_URL fuera manipulado
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(frontendUrl);
    } catch {
      throw new Error('FRONTEND_URL inválido en la configuración del servidor');
    }

    // Solo permite redirección al protocolo+host configurado (sin path extraño)
    const safeBase = `${parsedUrl.protocol}//${parsedUrl.host}`;
    const redirectUrl = `${safeBase}/auth/google-callback?code=${code}`;

    // Nota: @Res() manual → NestJS no maneja esta respuesta automáticamente
    return res.redirect(redirectUrl);
  }

  // El frontend envía el code → recibe accessToken en JSON + cookie con refreshToken
  @Throttle({ short: {} })
  @Post('google/exchange')
  exchangeGoogleCode(
    @Body() exchangeDto: ExchangeGoogleCodeDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = this.authService.exchangeTemporaryCode(exchangeDto.code);
    setRefreshCookie(res, tokens.refreshToken);
    return { accessToken: tokens.accessToken };
  }

  // ─── Email ─────────────────────────────────────────────────
  @Get('verify-email')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  verifyEmail(@Query() verifyEmailDto: VerifyEmailDto) {
    return this.authService.verifyEmail(verifyEmailDto);
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post('resend-verification')
  resendVerification(@Body() resendVerificationDto: ResendVerificationDto) {
    return this.authService.resendVerificationEmail(resendVerificationDto);
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post('forgot-password')
  forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto);
  }

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('reset-password')
  resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }

  @ApiBearerAuth()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseGuards(AuthGuard('jwt'))
  @Post('update-password')
  updatePassword(
    @GetUser('id') userId: string,
    @Body() updatePasswordDto: UpdatePasswordDto,
  ) {
    return this.authService.updatePassword(userId, updatePasswordDto);
  }

  // ─── Rutas de prueba ───────────────────────────────────────
  @Get('private')
  @Auth(PERMISSIONS.PRODUCTS.UPDATE)
  testingPrivateRoute(
    @GetUser() user: User,
    @GetUser('fullName') fullName: string,
    @RawHeaders() rawHeaders: string[],
    @Headers() headers: IncomingHttpHeaders,
  ) {
    return {
      ok: true,
      message: 'Acceso concedido privado',
      user,
      fullName,
      rawHeaders,
      headers,
    };
  }

  @Get('private3')
  @Auth(PERMISSIONS.USERS.READ)
  testingPrivateRoute3(@GetUser() user: User) {
    return {
      ok: true,
      message: 'Acceso concedido privado',
      user,
    };
  }
}
