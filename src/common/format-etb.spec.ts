import { formatEtb } from './format-etb';

describe('formatEtb', () => {
  it('formats santim as ETB with two decimal places', () => {
    expect(formatEtb(24_000)).toBe('ETB 240.00');
  });

  it('formats amounts below one birr without losing the santim value', () => {
    expect(formatEtb(1)).toBe('ETB 0.01');
  });

  it('uses grouped whole-birr digits for larger amounts', () => {
    expect(formatEtb(1_234_567)).toBe('ETB 12,345.67');
  });
});
