import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  process.env.TZ = 'UTC';
  // ─── Cookie Parser ─────────────────────────────────────────
  app.use(cookieParser());

  // ─── Seguridad HTTP ────────────────────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: false, // evita romper Angular/React/Vue
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // ─── CORS ──────────────────────────────────────────────────
  app.enableCors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  });

  app.setGlobalPrefix('api');
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Afer Bolivia API')
    .setDescription('Afer Bolivia API description')
    .setVersion('1.0')
    .addBearerAuth() // Access Token → @ApiBearerAuth() en los endpoints
    .addCookieAuth('refresh_token') // Refresh Token → @ApiCookieAuth() en /auth/refresh
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory, {
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
