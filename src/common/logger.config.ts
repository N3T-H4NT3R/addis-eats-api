import type { Params } from 'nestjs-pino';
import { appConfig } from '../config/app.config';

export function createLoggerConfig(): Params {
  const level = appConfig.logLevel;
  const development = !appConfig.isProduction;

  return {
    pinoHttp: {
      level,
      customProps: (req: unknown) => ({
        requestId:
          typeof req === 'object' && req !== null && 'requestId' in req
            ? ((req as { requestId?: string }).requestId ?? null)
            : null,
      }),
      redact: {
        paths: [
          'req.remoteAddress',
          'req.socket.remoteAddress',
          'req.headers.host',
          'req.headers.authorization',
          'req.body.password',
          'req.body.refreshToken',
          'req.body.phone',
          'phone',
          'passwordHash',
          'refreshHash',
        ],
        censor: '[REDACTED]',
      },
      ...(development
        ? {
            transport: {
              target: 'pino-pretty',
              options: {
                colorize: true,
                translateTime: 'SYS:standard',
                singleLine: true,
              },
            },
          }
        : {}),
    },
  };
}
