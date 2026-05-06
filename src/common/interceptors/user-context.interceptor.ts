import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { Observable } from 'rxjs';
import { validate as isUuid } from 'uuid';

interface RequestWithUser extends Request {
  user?: { id: string };
}

/**
 * Interceptor que captura el ID del usuario autenticado desde el request
 * y lo almacena en el ClsService (almacenamiento local de la petición).
 *
 * Se registra como global en CommonModule para que esté activo en todos los endpoints.
 * Si el endpoint es público (sin @Auth), simplemente no habrá userId en el CLS
 * y el AuditSubscriber ignorará la operación silenciosamente.
 *
 * IMPORTANTE: Solo almacena IDs que sean UUIDs válidos. El flujo de Google OAuth
 * pone en request.user.id el Google ID numérico (ej: "10333...189"), no un UUID,
 * por lo que se descarta para evitar errores en las columnas de auditoría.
 */
@Injectable()
export class UserContextInterceptor implements NestInterceptor {
  constructor(private readonly cls: ClsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const userId = request.user?.id;

    if (userId && isUuid(userId)) {
      this.cls.set('userId', userId);
    }

    return next.handle();
  }
}
