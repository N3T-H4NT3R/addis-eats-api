import {
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from 'class-validator';
import type { CreateOrderDto } from '../../orders/dto/create-order.dto';


export const SCHEDULED_LEAD_TIME_MS = 30 * 60 * 1000;

@ValidatorConstraint({ name: 'scheduledNeedsTime', async: false })
export class ScheduledNeedsTime implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments): boolean {
    const dto = args.object as CreateOrderDto;
    // Rule does not apply to an order the customer did not schedule.
    if (!dto.isScheduled) return true;
    return (
      value instanceof Date &&
      Number.isFinite(value.getTime()) &&
      value.getTime() >= Date.now() + SCHEDULED_LEAD_TIME_MS
    );
  }

  defaultMessage(): string {
    return 'scheduledFor must be a time at least 30 minutes from now when isScheduled is true';
  }
}
