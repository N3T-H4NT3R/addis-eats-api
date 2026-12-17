import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  RequestTimeoutException,
} from '@nestjs/common';
import { Observable, catchError, throwError, timeout } from 'rxjs';

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (_context.getType() !== 'http') return next.handle();
    return next.handle().pipe(
      timeout(5000),
      catchError((error: unknown) =>
        throwError(() =>
          error instanceof Error && error.name === 'TimeoutError'
            ? new RequestTimeoutException('Request timed out')
            : error,
        ),
      ),
    );
  }
}
