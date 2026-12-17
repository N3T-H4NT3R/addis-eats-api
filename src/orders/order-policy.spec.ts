import { OrderPolicy } from './order-policy';
import type { JwtPayload } from '../auth/jwt.strategy';
import type { Order } from './order.types';

const pendingOrder: Order = {
  id: 1,
  customer: 'Selam',
  area: 'Bole',
  status: 'PENDING',
  restaurantId: 1,
  totalSantim: 12000,
  lines: [{ dishId: 1, quantity: 1, unitPriceSantim: 12000 }],
  customerId: 1,
  courierId: 4,
};

const user = (sub: number, roles: JwtPayload['roles']): JwtPayload => ({
  sub,
  email: `user${sub}@addiseats.test`,
  roles,
  type: 'access',
});

describe('OrderPolicy', () => {
  const policy = new OrderPolicy();

  it('lets a customer read their own order', () => {
    expect(policy.can('read', user(1, ['customer']), pendingOrder)).toBe(true);
  });

  it('refuses to reveal a stranger customer order', () => {
    expect(policy.can('read', user(2, ['customer']), pendingOrder)).toBe(false);
  });

  it('lets a customer cancel their own pending order', () => {
    expect(policy.can('cancel', user(1, ['customer']), pendingOrder)).toBe(true);
  });

  it('refuses cancellation after the order leaves pending', () => {
    expect(
      policy.can('cancel', user(1, ['customer']), {
        ...pendingOrder,
        status: 'PREPARING',
      }),
    ).toBe(false);
  });

  it('refuses cancellation of another customer’s order', () => {
    expect(policy.can('cancel', user(2, ['customer']), pendingOrder)).toBe(false);
  });

  it('refuses customer status updates', () => {
    expect(policy.can('updateStatus', user(1, ['customer']), pendingOrder)).toBe(false);
  });

  it('lets the assigned courier update status', () => {
    expect(policy.can('updateStatus', user(4, ['courier']), pendingOrder)).toBe(true);
  });

  it('refuses status updates by an unassigned courier', () => {
    expect(policy.can('updateStatus', user(5, ['courier']), pendingOrder)).toBe(false);
  });

  it('applies the staff bypass before the action-specific rules', () => {
    expect(policy.can('cancel', user(9, ['staff']), pendingOrder)).toBe(true);
  });
});