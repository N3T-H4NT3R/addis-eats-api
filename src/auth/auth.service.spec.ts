import { jest } from '@jest/globals';
import type { JwtService } from '@nestjs/jwt';
import type { UserRepository } from '../users/users.repository';
import { AuthService } from './auth.service';
import type { JwtPayload } from './jwt.strategy';

describe('AuthService logout', () => {
  it('revokes the refresh token for the authenticated user', () => {
    const updateRefreshHash = jest.fn();
    const users = {
      findById: jest.fn(() => ({
        id: 4,
        email: 'staff@example.test',
        passwordHash: 'hash',
        roles: ['staff'],
        refreshHash: 'refresh',
      })),
      updateRefreshHash,
    } as unknown as UserRepository;
    const auth = new AuthService(users, {} as JwtService);
    const user: JwtPayload = {
      sub: 4,
      email: 'staff@example.test',
      roles: ['staff'],
      type: 'access',
    };

    auth.logout(user);

    expect(updateRefreshHash).toHaveBeenCalledWith(4, null);
  });
});
