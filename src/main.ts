import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Configuración global
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // ==================== SWAGGER CONFIG ====================
  const config = new DocumentBuilder()
    .setTitle('Afer Bolivia API')
    .setDescription('API REST oficial de Afer Bolivia - Gestión completa de usuarios, comercio y más.')
    .setVersion('1.0.0')
    .setContact('Afer Bolivia Soporte', 'https://aferbolivia.com', 'soporte@aferbolivia.com')
    .addServer('http://localhost:3000', 'Desarrollo (Local)')
    .addServer('https://api.aferbolivia.com', 'Producción')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Ingrese el token JWT',
      },
      'JWT-auth',
    )
    .addTag('Auth', 'Autenticación y registro de usuarios')
    .addTag('Users', 'Gestión de usuarios del sistema')
    .addTag('Roles', 'Roles y permisos')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  await app.listen(3000);
  console.log(`🚀 Servidor corriendo en: http://localhost:3000`);
  console.log(`📄 Swagger UI: http://localhost:3000/api`);
}
bootstrap();