import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { appConfig } from '../config/app.config';
import type { JwtPayload } from '../auth/jwt.strategy';
import type { UserRole } from '../users/user.types';

const USER_ROLES: readonly UserRole[] = [
  'customer',
  'staff',
  'admin',
  'courier',
];

@Injectable()
export class WsAuthService {
  constructor(private readonly jwt: JwtService) {}

  async authenticate(token: string): Promise<JwtPayload> {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, {
        secret: appConfig.accessSecret,
        algorithms: ['HS256'],
      });
    } catch {
      throw new Error('Invalid access token');
    }

    if (
      payload.type !== 'access' ||
      !Number.isSafeInteger(payload.sub) ||
      payload.sub <= 0 ||
      typeof payload.email !== 'string' ||
      !Array.isArray(payload.roles) ||
      payload.roles.length === 0 ||
      !payload.roles.every((role) => USER_ROLES.includes(role)) ||
      (payload.restaurantId !== undefined &&
        (!Number.isSafeInteger(payload.restaurantId) ||
          payload.restaurantId <= 0))
    ) {
      throw new Error('Invalid access token');
    }

    return payload;
  }
}