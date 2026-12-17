import {
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from 'class-validator';


export const SANTIM_MAX = 10_000_000;

@ValidatorConstraint({ name: 'isSantim', async: false })
export class IsSantimConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return (
      Number.isInteger(value) &&
      (value as number) > 0 &&
      (value as number) <= SANTIM_MAX
    );
  }

  defaultMessage(args: ValidationArguments): string {
    return `${args.property} must be a whole number of santim, between 1 and 10,000,000 (100,000 ETB)`;
  }
}
