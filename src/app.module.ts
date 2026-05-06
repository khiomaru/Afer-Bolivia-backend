import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from './common/common.module';
import { AllExceptionsFilter } from './common/filters/exception.filter';
import { APP_FILTER } from '@nestjs/core';
import { FilesModule } from './files/files.module';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { ClsModule } from 'nestjs-cls';
import { FavoritesModule } from './modules/03-commerce/ecommerce/favorites/favorites.module';
import { CartsModule } from './modules/03-commerce/ecommerce/carts/carts.module';
import { ProductsModule } from './modules/02-core/products/products.module';
import { CategoriesModule } from './modules/02-core/categories/categories.module';
import { BrandsModule } from './modules/02-core/brands/brands.module';
import { AuthModule } from './modules/01-identity/auth/auth.module';
import { UsersModule } from './modules/01-identity/users/users.module';
import { RolesModule } from './modules/01-identity/roles/roles.module';
import { PermissionsModule } from './modules/01-identity/permissions/permissions.module';
import { BannersModule } from './modules/03-commerce/ecommerce/banners/banners.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    // ClsModule debe estar lo más arriba posible para que el contexto esté disponible
    // desde los primeros middlewares de la petición.
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
    }),
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: +process.env.DB_PORT!,
      database: process.env.DB_NAME,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      autoLoadEntities: true,
      synchronize: process.env.NODE_ENV === 'production' ? false : true,
      // logging: true,
    }),
    ProductsModule,
    CommonModule,
    CategoriesModule,
    FilesModule,
    BrandsModule,
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    FavoritesModule,
    CartsModule,
    BannersModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
