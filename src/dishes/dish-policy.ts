import type { JwtPayload } from '../auth/jwt.strategy';
import type { Dish } from './dish.types';

export const DISH_ACTIONS = ['edit', 'update', 'patch'] as const;
export type DishAction = (typeof DISH_ACTIONS)[number];

export class DishPolicy {
  can(action: DishAction, user: JwtPayload, dish: Dish): boolean {
    switch (action) {
      case 'edit':
      case 'update':
      case 'patch':
        return this.canEdit(user, dish);
      default:
        return this.assertNever(action);
    }
  }

  canEdit(user: JwtPayload, dish: Dish): boolean {
    if (user.roles.includes('admin')) return true;
    return (
      user.roles.includes('staff') &&
      user.restaurantId !== undefined &&
      user.restaurantId === dish.restaurantId
    );
  }

  canUpdate(user: JwtPayload, dish: Dish): boolean {
    return this.canEdit(user, dish);
  }

  private assertNever(action: never): never {
    throw new Error(`Unhandled dish action: ${String(action)}`);
  }
}
