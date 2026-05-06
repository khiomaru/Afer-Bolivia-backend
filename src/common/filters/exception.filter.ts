import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

// Interfaz para errores de PostgreSQL
interface PostgresError {
  code: string;
  detail?: string;
  message: string;
  stack?: string;
}

// Type guard para verificar si es un error de Postgres
function isPostgresError(exception: unknown): exception is PostgresError {
  return (
    typeof exception === 'object' &&
    exception !== null &&
    'code' in exception &&
    typeof (exception as PostgresError).code === 'string'
  );
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Error de registro duplicado (unique constraint)
    if (isPostgresError(exception) && exception.code === '23505') {
      this.logger.warn(`Registro duplicado: ${exception.detail}`);
      response.status(400).json({
        statusCode: 400,
        message: exception.detail ?? 'El registro ya existe',
        path: request.url,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // Error de clave foránea
    if (isPostgresError(exception) && exception.code === '23503') {
      this.logger.warn(`Violación de clave foránea: ${exception.detail}`);
      response.status(400).json({
        statusCode: 400,
        message: 'No puedes eliminar este registro porque otros lo usan 1',
        path: request.url,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // Error HTTP de NestJS
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      const message =
        typeof exceptionResponse === 'object' && exceptionResponse !== null
          ? (exceptionResponse as Record<string, unknown>)['message']
          : exceptionResponse;

      this.logger.warn(`HTTP ${status}: ${JSON.stringify(exceptionResponse)}`);

      response.status(status).json({
        statusCode: status,
        message,
        path: request.url,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // Error no controlado
    const unknownError = exception as { message?: string; stack?: string };

    this.logger.error(
      `Error no controlado: ${unknownError.message ?? 'Sin mensaje'}`,
      unknownError.stack,
    );

    response.status(500).json({
      statusCode: 500,
      message: 'Error interno del servidor. Revisa los logs.',
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
