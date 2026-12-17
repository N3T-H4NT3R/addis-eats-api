import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(
    @InjectPinoLogger(LoggingInterceptor.name)
    private readonly logger: PinoLogger,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const http = context.switchToHttp();
    const request = http.getRequest<Request & { requestId?: string }>();
    const startedAt = Date.now();

    const details = {
      method: request.method,
      path: request.url,
      handler: context.getHandler().name,
      requestId: request.requestId ?? request.header('x-request-id') ?? null,
    };

    return next.handle().pipe(
      tap(() => {
        this.logger.info(
          { ...details, outcome: 'success', durationMs: Date.now() - startedAt },
          'request completed',
        );
      }),
      catchError((error: unknown) => {
        this.logger.error(
          { ...details, outcome: 'failure', durationMs: Date.now() - startedAt, error },
          'request failed',
        );
        return throwError(() => error);
      }),
    );
  }
}
