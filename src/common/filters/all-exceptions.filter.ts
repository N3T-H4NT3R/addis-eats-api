import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { Request, Response } from 'express';
import { OrderNotFoundError, InvalidTransitionError } from '../../orders/orders.errors';
import {
  RestaurantNotFoundError,
  RestaurantClosedError,
} from '../../restaurants/restaurants.errors';
import { DishNotFoundError, DishNotOnMenuError } from '../../dishes/dish.errors';
import { getRequestId } from '../request-context';
import { createApiError } from '../api-error';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(@InjectPinoLogger(AllExceptionsFilter.name) private readonly logger: PinoLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const { status, message } = this.translate(exception);

    if (status === HttpStatus.TOO_MANY_REQUESTS && !res.hasHeader('Retry-After')) {
      res.setHeader('Retry-After', '60');
    }

    if (status >= 500) {
      this.logger.error(
        { requestId: getRequestId(), status, path: req.url, exception },
        'server error',
      );
    }

    res
      .status(status)
      .json(
        createApiError(
          status,
          message,
          req.url,
          (req as Request & { requestId?: string }).requestId ?? null,
        ),
      );
  }

  private translate(
    exception: unknown,
  ): { status: number; message: unknown } {
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const message =
        typeof body === 'object' &&
        body !== null &&
        'message' in body
          ? (body as { message: unknown }).message
          : exception.message;
      return { status: exception.getStatus(), message };
    }

    // 2 — our domain errors, mapped to status codes.
    if (exception instanceof OrderNotFoundError) {
      return { status: HttpStatus.NOT_FOUND, message: exception.message };
    }
    if (exception instanceof RestaurantNotFoundError) {
      return { status: HttpStatus.NOT_FOUND, message: exception.message };
    }
    if (exception instanceof DishNotFoundError) {
      return { status: HttpStatus.NOT_FOUND, message: exception.message };
    }
    if (exception instanceof InvalidTransitionError) {
      return { status: HttpStatus.CONFLICT, message: exception.message };
    }
    if (exception instanceof RestaurantClosedError) {
      return { status: HttpStatus.CONFLICT, message: exception.message };
    }
    if (exception instanceof DishNotOnMenuError) {
      return { status: HttpStatus.UNPROCESSABLE_ENTITY, message: exception.message };
    }

    return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };
  }
}
