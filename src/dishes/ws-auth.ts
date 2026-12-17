import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { appConfig } from '../config/app.config';
import type { JwtPayload } from '../auth/jwt.strategy';

@Injectable()
export class DishesWsAuthService {
  constructor(private readonly jwt: JwtService) {}

  async authenticate(token: string): Promise<JwtPayload> {
    return this.jwt.verifyAsync<JwtPayload>(token, {
      secret: appConfig.accessSecret,
      algorithms: ['HS256'],
    });
  }
}
