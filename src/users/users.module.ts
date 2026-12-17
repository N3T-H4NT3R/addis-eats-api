import { Module } from '@nestjs/common';
import * as argon2 from 'argon2';
import { InMemoryUserRepository } from './users.repository';
import { USER_REPOSITORY } from './users.constants';
import { usersSeed } from './users.seed';

@Module({
  providers: [
    {
      provide: USER_REPOSITORY,
      useFactory: async () => {
        const users = await Promise.all(
          usersSeed.map(async (user) => ({
            ...user,
            passwordHash: await argon2.hash('Password123!'),
            roles: [...user.roles],
          })),
        );
        return new InMemoryUserRepository(users);
      },
    },
  ],
  exports: [USER_REPOSITORY],
})
export class UsersModule {}
