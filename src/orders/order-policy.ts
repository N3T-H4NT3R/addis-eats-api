import type { JwtPayload } from '../auth/jwt.strategy';
import type { Order } from './order.types';

export const ORDER_ACTIONS = ['read', 'cancel', 'updateStatus'] as const;
export type OrderAction = (typeof ORDER_ACTIONS)[number];

export class OrderPolicy {
  can(action: OrderAction, user: JwtPayload, order: Order): boolean {
    // Staff may operate across the order lifecycle.
    if (user.roles.includes('staff')) return true;

    switch (action) {
      case 'read':
        return this.read(user, order);
      case 'cancel':
        return this.cancel(user, order);
      case 'updateStatus':
        return this.updateStatus(user, order);
      default:
        return this.assertNever(action);
    }
  }

  read(user: JwtPayload, order: Order): boolean {
    if (user.roles.includes('admin')) return true;
    if (user.roles.includes('customer') && order.customerId === user.sub) return true;
    return user.roles.includes('courier') && order.courierId === user.sub;
  }

  cancel(user: JwtPayload, order: Order): boolean {
    if (user.roles.includes('admin')) return true;
    return (
      user.roles.includes('customer') &&
      order.customerId === user.sub &&
      order.status === 'PENDING'
    );
  }

  updateStatus(user: JwtPayload, order: Order): boolean {
    if (user.roles.includes('admin')) return true;
    return user.roles.includes('courier') && order.courierId === user.sub;
  }

  private assertNever(action: never): never {
    throw new Error(`Unhandled order action: ${String(action)}`);
  }
}