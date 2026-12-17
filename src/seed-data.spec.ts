import { InMemoryOrderRepository } from './orders/orders.repository';
import { ordersSeed } from './orders/orders.seed';
import { InMemoryUserRepository } from './users/users.repository';
import { usersSeed } from './users/users.seed';

describe('application seed fixtures', () => {
  it('reconstructs the same distinct user set on repeated startup', () => {
    const firstRun = new InMemoryUserRepository(usersSeed);
    const secondRun = new InMemoryUserRepository(usersSeed);
    const expectedRoles = new Set(['customer', 'staff', 'admin', 'courier']);
    const firstUsers = usersSeed.map((user) => firstRun.findById(user.id));
    const secondUsers = usersSeed.map((user) => secondRun.findById(user.id));

    expect(new Set(usersSeed.map((user) => user.id)).size).toBe(usersSeed.length);
    expect(new Set(usersSeed.map((user) => user.email)).size).toBe(usersSeed.length);
    expect(secondUsers).toEqual(firstUsers);
    expect(new Set(usersSeed.flatMap((user) => user.roles))).toEqual(expectedRoles);
    expect(
      usersSeed.filter(
        (user) => user.roles.length === 1 && user.roles[0] === 'customer',
      ),
    ).toHaveLength(2);
  });

  it('reconstructs the same unique orders and includes each lifecycle status', () => {
    const firstRun = new InMemoryOrderRepository(ordersSeed);
    const secondRun = new InMemoryOrderRepository(ordersSeed);
    const expectedStatuses = new Set([
      'PENDING',
      'PREPARING',
      'READY',
      'DELIVERED',
      'CANCELLED',
    ]);

    expect(firstRun.all()).toHaveLength(ordersSeed.length);
    expect(secondRun.all()).toEqual(firstRun.all());
    expect(new Set(ordersSeed.map((order) => order.id)).size).toBe(ordersSeed.length);
    expect(new Set(ordersSeed.map((order) => order.status))).toEqual(expectedStatuses);
  });
});