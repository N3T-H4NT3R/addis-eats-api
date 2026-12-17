import { ScheduledNeedsTime } from './scheduled-needs-time.validator';
import type { ValidationArguments } from 'class-validator';
import type { CreateOrderDto } from '../../orders/dto/create-order.dto';


function argsFor(
  value: unknown,
  object: Partial<CreateOrderDto>,
): ValidationArguments {
  return {
    value,
    targetName: 'CreateOrderDto',
    object,
    property: 'scheduledFor',
    constraints: [],
  };
}

describe('ScheduledNeedsTime (cross-field rule)', () => {
  const constraint = new ScheduledNeedsTime();
  const soon = new Date(Date.now() + 5 * 60 * 1000); // 5 min out — under lead time
  const later = new Date(Date.now() + 60 * 60 * 1000); // 60 min out — over lead time

  it('ignores scheduledFor when the order is not scheduled', () => {
    expect(
      constraint.validate(undefined, argsFor(undefined, { isScheduled: false })),
    ).toBe(true);
  });

  it('rejects a missing time when the order is scheduled', () => {
    expect(
      constraint.validate(undefined, argsFor(undefined, { isScheduled: true })),
    ).toBe(false);
  });

  it('rejects a time inside the 30-minute lead time', () => {
    expect(
      constraint.validate(soon, argsFor(soon, { isScheduled: true })),
    ).toBe(false);
  });

  it('accepts a time past the lead time', () => {
    expect(
      constraint.validate(later, argsFor(later, { isScheduled: true })),
    ).toBe(true);
  });

  it('rejects a non-Date value for a scheduled order', () => {
    expect(
      constraint.validate('tomorrow', argsFor('tomorrow', { isScheduled: true })),
    ).toBe(false);
  });

  it('names scheduledFor — the field the client must fix', () => {
    expect(constraint.defaultMessage()).toBe(
      'scheduledFor must be a time at least 30 minutes from now when isScheduled is true',
    );
  });
});
