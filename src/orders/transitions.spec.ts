import { ORDER_STATUSES, type OrderStatus } from './order.types';
import { TRANSITIONS } from './transitions';

const ALLOWED_PAIRS = new Set<string>([
  'PENDING->PREPARING',
  'PENDING->CANCELLED',
  'PREPARING->READY',
  'PREPARING->CANCELLED',
  'READY->DELIVERED',
  'READY->CANCELLED',
]);

const pairs = ORDER_STATUSES.flatMap((from) =>
  ORDER_STATUSES.map((to) => ({
    from,
    to,
    allowed: ALLOWED_PAIRS.has(`${from}->${to}`),
  })),
);

describe('TRANSITIONS', () => {
  it('covers all twenty-five status pairs', () => {
    expect(pairs).toHaveLength(25);
  });

  it.each(pairs)(
    '$from -> $to is $allowed',
    ({ from, to, allowed }: {
      from: OrderStatus;
      to: OrderStatus;
      allowed: boolean;
    }) => {
      expect(TRANSITIONS[from].includes(to)).toBe(allowed);
    },
  );
});
