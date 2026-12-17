// Shared query conventions. One place, applied identically to every
// collection endpoint, so that two conventions never grow in the same API.
//
// Reserved query names (no resource may name a field with one of these,
// or a filter and a control will collide):
//   limit, offset, sort, fields, q, after
import {
  registerDecorator,
  ValidatorConstraint,
  type ValidationArguments,
  type ValidationOptions,
  type ValidatorConstraintInterface,
} from 'class-validator';

export interface SortKey {
  field: string;
  descending: boolean;
}

/** Split a comma-separated sort string into ordered keys. `-` => descending. */
function splitSort(sort: string): SortKey[] {
  return sort
    .split(',')
    .map((token) => token.trim())
    .filter((token) => token !== '')
    .map((token) => {
      const descending = token.startsWith('-');
      const field = descending ? token.slice(1) : token;
      return { field, descending };
    });
}

/** Parse `sort`, falling back to a single ascending key when absent/empty. */
export function parseSort(
  sort: string | undefined,
  allowed: readonly string[],
  fallback: string,
): SortKey[] {
  const raw = (sort ?? '').trim();
  if (raw === '') return [{ field: fallback, descending: false }];
  const keys = splitSort(raw);
  return keys.length === 0 ? [{ field: fallback, descending: false }] : keys;
}

function getField<T>(obj: T, field: string): unknown {
  return (obj as Record<string, unknown>)[field];
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a ?? '').localeCompare(String(b ?? ''));
}

/** Compare two rows by a list of sort keys, left to right, first wins ties. */
export function compareBySortKeys<T>(a: T, b: T, keys: SortKey[]): number {
  for (const key of keys) {
    const cmp = compareValues(getField(a, key.field), getField(b, key.field));
    if (cmp !== 0) return key.descending ? -cmp : cmp;
  }
  return 0;
}

/** Keep only the listed fields on an object — a sparse response. */
export function projectFields<T extends object>(
  item: T,
  fields: ReadonlyArray<keyof T>,
): Partial<T> {
  const result = {} as Partial<T>;
  const source = item as Record<string, unknown>;
  const target = result as Record<string, unknown>;
  for (const field of fields) {
    const key = String(field);
    if (key in source) {
      target[key] = source[key];
    }
  }
  return result;
}

/** Normalise a query value into an array: comma-separated string, or array. */
export function toArray(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value;
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');
}

@ValidatorConstraint({ name: 'isSort', async: false })
class IsSortConstraint implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments): boolean {
    if (value === undefined || value === null || value === '') return true;
    if (typeof value !== 'string') return false;
    const allowed = args.constraints[0] as readonly string[];
    return splitSort(value).every((key) => allowed.includes(key.field));
  }

  defaultMessage(args: ValidationArguments): string {
    const allowed = args.constraints[0] as readonly string[];
    return `sort must be a comma-separated list of ${allowed.join(', ')}, optionally prefixed with - for descending`;
  }
}

/** Validates `sort`: comma-separated fields, each optionally prefixed `-`. */
export function IsSort(
  allowed: readonly string[],
  options?: ValidationOptions,
): PropertyDecorator {
  return (target, propertyKey) => {
    registerDecorator({
      name: 'isSort',
      target: target.constructor,
      propertyName: String(propertyKey),
      constraints: [allowed],
      options,
      validator: IsSortConstraint,
    });
  };
}
