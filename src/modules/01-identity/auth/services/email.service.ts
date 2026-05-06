import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('MAIL_HOST', 'smtp.gmail.com'),
      port: this.configService.get<number>('MAIL_PORT', 587),
      secure: this.configService.get<number>('MAIL_PORT') === 465,
      auth: {
        user: this.configService.get<string>('MAIL_USER'),
        pass: this.configService.get<string>('MAIL_PASSWORD'),
      },
    });
  }

  async sendVerificationEmail(email: string, code: string, fullName: string) {
    const appUrl = this.configService.get<string>('APP_URL');
    const verificationLink = `${appUrl}/api/auth/verify-email?code=${code}`;

    await this.sendMail({
      to: email,
      subject: 'Verifica tu correo electrónico',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Hola, ${fullName}</h2>
          <p>Gracias por registrarte. Para verificar tu correo electrónico, usa el siguiente código:</p>
          <div style="background: #f4f4f4; padding: 12px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 4px; border-radius: 6px; margin: 16px 0;">
            ${code}
          </div>
          <p>O haz clic en el siguiente enlace:</p>
          <a href="${verificationLink}" style="background: #4CAF50; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Verificar correo
          </a>
          <p style="color: #888; font-size: 12px; margin-top: 24px;">
            Este código expira en 15 minutos. Si no solicitaste este correo, ignóralo.
          </p>
        </div>
      `,
    });
  }

  async sendResetPasswordEmail(email: string, token: string, fullName: string) {
    const appUrl = this.configService.get<string>('FRONTEND_URL');
    const resetLink = `${appUrl}/auth/reset-password?token=${token}`;

    await this.sendMail({
      to: email,
      subject: 'Recuperar contraseña',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Hola, ${fullName}</h2>
          <p>Has solicitado restablecer tu contraseña. Haz clic en el siguiente enlace:</p>
          <a href="${resetLink}" style="background: #2196F3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Restablecer contraseña
          </a>
          <p style="color: #888; font-size: 12px; margin-top: 24px;">
            Este enlace expira en 1 hora. Si no solicitaste este correo, ignóralo.
          </p>
        </div>
      `,
    });
  }

  private async sendMail(mailOptions: nodemailer.SendMailOptions) {
    try {
      const mailFrom = this.configService.get<string>('MAIL_FROM');
      const from =
        mailFrom || this.configService.get<string>('MAIL_USER') || '';
      await this.transporter.sendMail({
        from: `"AFER Bolivia" <${from}>`,
        ...mailOptions,
      });
    } catch (error) {
      this.logger.error('Error sending email', error);
      throw error;
    }
  }
}
