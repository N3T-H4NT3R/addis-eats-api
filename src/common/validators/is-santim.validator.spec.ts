import {
  IsSantimConstraint,
  SANTIM_MAX,
} from './is-santim.validator';
import type { ValidationArguments } from 'class-validator';

function argsFor(property: string): ValidationArguments {
  return {
    value: undefined,
    targetName: 'CreateDishDto',
    object: {},
    property,
    constraints: [],
  };
}

describe('IsSantimConstraint', () => {
  const constraint = new IsSantimConstraint();

  it.each([
    ['24000 santim (240.00 ETB)', 24000],
    ['one santim', 1],
    ['the ceiling', SANTIM_MAX],
  ])('accepts %s', (_label, value) => {
    expect(constraint.validate(value)).toBe(true);
  });

  it.each([
    ['not an integer', 240.5],
    ['zero is not an amount', 0],
    ['negative', -100],
    ['over the ceiling', SANTIM_MAX + 1],
    ['a string', '2500'],
    ['null', null],
    ['undefined', undefined],
    ['NaN', Number.NaN],
  ])('rejects %s', (_label, value) => {
    expect(constraint.validate(value)).toBe(false);
  });

  it('names the property and the bounds in the message', () => {
    expect(constraint.defaultMessage(argsFor('priceSantim'))).toBe(
      'priceSantim must be a whole number of santim, between 1 and 10,000,000 (100,000 ETB)',
    );
  });
});
