import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { appConfig } from '../config/app.config';
import type { UserRole } from '../users/user.types';

export interface JwtPayload {
  sub: number;
  email: string;
  roles: UserRole[];
  restaurantId?: number;
  type: 'access' | 'refresh';
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: appConfig.accessSecret,
      algorithms: ['HS256'],
      passReqToCallback: false,
    });
  }

  validate(payload: JwtPayload): JwtPayload {
    if (payload.type !== 'access') throw new UnauthorizedException();
    return payload;
  }
}
