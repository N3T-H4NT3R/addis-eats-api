import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import type { User, SafeUser } from '../users/user.types';
import type { UserRepository } from '../users/users.repository';
import { USER_REPOSITORY } from '../users/users.constants';
import { appConfig } from '../config/app.config';
import type { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly jwt: JwtService,
  ) {}

  async register(email: string, password: string): Promise<SafeUser> {
    const normalizedEmail = email.trim().toLowerCase();
    if (this.users.findByEmail(normalizedEmail)) {
      throw new ConflictException('Email already registered');
    }

    const user = this.users.create({
      email: normalizedEmail,
      passwordHash: await argon2.hash(password),
      roles: ['customer'],
      refreshHash: null,
    });

    return this.toSafeUser(user);
  }

  async login(email: string, password: string): Promise<{ accessToken: string; refreshToken: string }> {
    const user = this.users.findByEmail(email.trim().toLowerCase());
    let valid = false;
    if (user) {
      valid = await argon2.verify(user.passwordHash, password);
    }
    if (!valid || !user) throw new UnauthorizedException('Invalid email or password');

    return this.rotateTokens(user);
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    let payload: JwtPayload;
    try {
      payload = this.jwt.verify<JwtPayload>(refreshToken, {
        secret: appConfig.refreshSecret,
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (payload.type !== 'refresh') throw new UnauthorizedException('Invalid refresh token');

    const user = this.users.findById(payload.sub);
    if (!user?.refreshHash) throw new UnauthorizedException('Invalid refresh token');

    const valid = await argon2.verify(user.refreshHash, refreshToken);
    if (!valid) throw new UnauthorizedException('Invalid refresh token');

    return this.rotateTokens(user);
  }

  me(user: JwtPayload): SafeUser {
    const stored = this.users.findById(user.sub);
    if (!stored) throw new UnauthorizedException();
    return this.toSafeUser(stored);
  }

  logout(user: JwtPayload): void {
    const stored = this.users.findById(user.sub);
    if (!stored) throw new UnauthorizedException();
    this.users.updateRefreshHash(stored.id, null);
  }

  private async rotateTokens(user: User): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      restaurantId: user.restaurantId,
    };
    const accessToken = this.jwt.sign({ ...payload, type: 'access' }, {
      secret: appConfig.accessSecret,
      algorithm: 'HS256',
      expiresIn: '15m',
    });
    const refreshToken = this.jwt.sign({ ...payload, type: 'refresh' }, {
      secret: appConfig.refreshSecret,
      algorithm: 'HS256',
      expiresIn: '7d',
    });

    user.refreshHash = await argon2.hash(refreshToken);
    this.users.updateRefreshHash(user.id, user.refreshHash);
    return { accessToken, refreshToken };
  }

  private toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      email: user.email,
      roles: [...user.roles],
      restaurantId: user.restaurantId,
    };
  }
}
