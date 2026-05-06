import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditSubscriber } from './subscribers/audit.subscriber';
import { UserContextInterceptor } from './interceptors/user-context.interceptor';
import { AuditMapperService } from './services/audit-mapper.service';
import { User } from 'src/modules/01-identity/users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [
    AuditSubscriber,
    AuditMapperService,
    {
      provide: APP_INTERCEPTOR,
      useClass: UserContextInterceptor,
    },
  ],
  exports: [AuditMapperService],
})
export class CommonModule {}
