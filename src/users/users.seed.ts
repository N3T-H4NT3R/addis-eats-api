import type { User } from './user.types';

export const usersSeed: User[] = [
  {
    id: 1,
    email: 'customer@addiseats.test',
    passwordHash: '$argon2id$seed-placeholder-not-for-production',
    roles: ['customer'],
    refreshHash: null,
  },
  {
    id: 2,
    email: 'staff@addiseats.test',
    passwordHash: '$argon2id$seed-placeholder-not-for-production',
    roles: ['customer', 'staff'],
    restaurantId: 1,
    refreshHash: null,
  },
  {
    id: 3,
    email: 'admin@addiseats.test',
    passwordHash: '$argon2id$seed-placeholder-not-for-production',
    roles: ['admin'],
    refreshHash: null,
  },
  {
    id: 4,
    email: 'courier@addiseats.test',
    passwordHash: '$argon2id$seed-placeholder-not-for-production',
    roles: ['courier'],
    refreshHash: null,
  },
  {
    id: 5,
    email: 'customer2@addiseats.test',
    passwordHash: '$argon2id$seed-placeholder-not-for-production',
    roles: ['customer'],
    refreshHash: null,
  },
  {
    id: 6,
    email: 'staff2@addiseats.test',
    passwordHash: '$argon2id$seed-placeholder-not-for-production',
    roles: ['customer', 'staff'],
    restaurantId: 2,
    refreshHash: null,
  },
];
