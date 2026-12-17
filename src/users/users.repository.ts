import type { User } from './user.types';

export interface UserRepository {
  findByEmail(email: string): User | undefined;
  findById(id: number): User | undefined;
  create(user: Omit<User, 'id'>): User;
  updateRefreshHash(id: number, refreshHash: string | null): void;
}

export class InMemoryUserRepository implements UserRepository {
  private users: User[];
  private nextId: number;

  constructor(users: User[] = []) {
    this.users = users.map((user) => ({ ...user, roles: [...user.roles] }));
    this.nextId = users.reduce((maximum, user) => Math.max(maximum, user.id), 0) + 1;
  }

  findByEmail(email: string): User | undefined {
    return this.users.find((user) => user.email === email);
  }

  findById(id: number): User | undefined {
    return this.users.find((user) => user.id === id);
  }

  create(user: Omit<User, 'id'>): User {
    const created = { ...user, id: this.nextId++, roles: [...user.roles] };
    this.users.push(created);
    return created;
  }

  updateRefreshHash(id: number, refreshHash: string | null): void {
    const user = this.findById(id);
    if (user) user.refreshHash = refreshHash;
  }
}
