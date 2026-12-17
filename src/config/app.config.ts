import { randomBytes } from 'node:crypto';
import { join, resolve } from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const environment = process.env;
const mode = environment.NODE_ENV?.trim() || 'development';
const validModes = ['development', 'test', 'production'] as const;
const validLogLevels = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

function requiredUrl(name: string, value: string, protocols: string[]): string {
  try {
    const url = new URL(value);
    if (!protocols.includes(url.protocol)) throw new Error();
    return url.toString().replace(/\/$/, '');
  } catch {
    throw new Error(`${name} must be a valid URL using ${protocols.join(' or ')}`);
  }
}

function secret(name: string, fallback: string): string {
  const value = environment[name]?.trim() || fallback;
  if (value.length < 32) {
    throw new Error(`${name} must contain at least 32 characters`);
  }
  return value;
}

if (!(validModes as readonly string[]).includes(mode)) {
  throw new Error(`NODE_ENV must be one of: ${validModes.join(', ')}`);
}

const port = Number(environment.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

const logLevel = environment.LOG_LEVEL?.trim() || 'info';
if (!(validLogLevels as readonly string[]).includes(logLevel)) {
  throw new Error(`LOG_LEVEL must be one of: ${validLogLevels.join(', ')}`);
}

const corsOrigins = (environment.CORS_ORIGINS ??
  'http://localhost:5173,http://localhost:5500,http://127.0.0.1:5500')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
for (const origin of corsOrigins) requiredUrl('CORS_ORIGINS entry', origin, ['http:', 'https:']);

const fallbackSecret = () => randomBytes(32).toString('hex');
if (
  mode === 'production' &&
  (!environment.JWT_ACCESS_SECRET?.trim() || !environment.JWT_REFRESH_SECRET?.trim())
) {
  throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET are required in production');
}

const redisUrl = environment.REDIS_URL?.trim() || 'redis://127.0.0.1:6379';
requiredUrl('REDIS_URL', redisUrl, ['redis:', 'rediss:']);

export const appConfig = Object.freeze({
  mode,
  isProduction: mode === 'production',
  port,
  accessSecret: secret('JWT_ACCESS_SECRET', fallbackSecret()),
  refreshSecret: secret('JWT_REFRESH_SECRET', fallbackSecret()),
  corsOrigins: Object.freeze(corsOrigins),
  redisUrl,
  mailOutputDirectory:
    environment.MAIL_OUTPUT_DIR?.trim() || join(process.cwd(), 'tmp', 'mail'),
  appUrl: requiredUrl(
    'APP_URL',
    environment.APP_URL?.trim() || 'http://localhost:3000',
    ['http:', 'https:'],
  ),
  logLevel,
  uploadStorageDirectory: resolve(
    environment.UPLOAD_STORAGE_DIR?.trim() || join(process.cwd(), 'storage'),
  ),
  aiApiKey: environment.AI_API_KEY?.trim() || undefined,
  aiModel: environment.AI_MODEL?.trim() || 'gpt-4o-mini',
  aiApiUrl: requiredUrl(
    'AI_API_URL',
    environment.AI_API_URL?.trim() || 'https://api.openai.com/v1/chat/completions',
    ['http:', 'https:'],
  ),
});