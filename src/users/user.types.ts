export type UserRole = 'customer' | 'staff' | 'admin' | 'courier';

export interface User {
  id: number;
  email: string;
  passwordHash: string;
  roles: UserRole[];
  restaurantId?: number;
  refreshHash: string | null;
}

export type SafeUser = Omit<User, 'passwordHash' | 'refreshHash'>;
