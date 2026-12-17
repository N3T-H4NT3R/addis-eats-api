import type { JwtPayload } from '../auth/jwt.strategy';
import { DishPolicy } from './dish-policy';
import type { Dish } from './dish.types';

const dish: Dish = {
  id: 1,
  restaurantId: 7,
  name: 'Doro Wat',
  priceSantim: 12000,
};

const user = (roles: JwtPayload['roles'], restaurantId?: number): JwtPayload => ({
  sub: 1,
  email: 'staff@example.test',
  roles,
  restaurantId,
  type: 'access',
});

describe('DishPolicy', () => {
  const policy = new DishPolicy();

  it.each([
    ['admin', user(['admin']), true],
    ['staff at the dish restaurant', user(['staff'], 7), true],
    ['staff at another restaurant', user(['staff'], 8), false],
    ['staff without a restaurant', user(['staff']), false],
    ['customer', user(['customer'], 7), false],
    ['courier', user(['courier'], 7), false],
    ['admin plus customer', user(['admin', 'customer']), true],
    ['staff plus customer at own restaurant', user(['staff', 'customer'], 7), true],
    ['staff plus customer at another restaurant', user(['staff', 'customer'], 8), false],
    ['empty roles', user([]), false],
    ['update action', user(['staff'], 7), true],
    ['patch action', user(['staff'], 8), false],
  ])('%s', (_name, actor, expected) => {
    const action = _name === 'update action'
      ? 'update'
      : _name === 'patch action'
        ? 'patch'
        : 'edit';
    expect(policy.can(action, actor, dish)).toBe(expected);
  });
});
