import { NestFactory } from '@nestjs/core';
import {
  BadRequestException,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { randomUUID } from 'node:crypto';
import { json, urlencoded } from 'express';
import type { ErrorRequestHandler } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { Logger } from 'nestjs-pino';
import { setupSwagger } from './common/swagger.setup.js';
import { appConfig } from './config/app.config';
import { createApiError } from './common/api-error';

function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): string[] {
  return errors.flatMap((error) => {
    const path = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;
    const ownMessages = Object.values(error.constraints ?? {}).map((message) =>
      message.startsWith(error.property)
        ? `${path}${message.slice(error.property.length)}`
        : `${path}: ${message}`,
    );
    return [
      ...ownMessages,
      ...flattenValidationErrors(error.children ?? [], path),
    ];
  });
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  app.enableShutdownHooks(['SIGINT', 'SIGTERM']);
  app.useLogger(app.get(Logger));
  app.use(helmet());
  app.enableCors({
    origin: [...appConfig.corsOrigins],
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.use(json({ limit: '100kb' }));
  app.use(urlencoded({ extended: true, limit: '100kb' }));
  const parserErrorHandler: ErrorRequestHandler = (error, req, res, next) => {
    if (!error) {
      next();
      return;
    }
    const parserError = error as Error & { status?: number; type?: string };
    if (parserError.type !== 'entity.too.large' && parserError.type !== 'entity.parse.failed') {
      next(error);
      return;
    }
    const status = parserError.type === 'entity.too.large' ? 413 : 400;
    const requestId = req.header('x-request-id')?.trim() || randomUUID();
    res.setHeader('x-request-id', requestId);
    res
      .status(status)
      .json(
        createApiError(
          status,
          status === 413 ? 'Request body too large' : 'Invalid request body',
          req.originalUrl,
          requestId,
        ),
      );
  };
  app.use(parserErrorHandler);
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
      stopAtFirstError: false,
      disableErrorMessages: false,
      exceptionFactory: (errors) =>
        new BadRequestException(flattenValidationErrors(errors)),
    }),
  );
  setupSwagger(app);
  await app.listen(appConfig.port);
}
void bootstrap();
