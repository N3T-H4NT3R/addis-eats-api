import { TELEBIRR } from './is-telebirr-number.validator';

describe('TELEBIRR (TeleBirr number pattern)', () => {
  it.each([
    '0912345678',
    '+251912345678',
  ])('accepts %s', (value) => {
    expect(TELEBIRR.test(value)).toBe(true);
  });

  it.each([
    ['no + and no leading 0', '251912345678'],
    ['second digit is 8, not 9', '0812345678'],
    ['nine digits after the 9', '09123456789'],
    ['seven digits after the 9', '091234567'],
    ['landline prefix', '0112345678'],
    ['empty string', ''],
    ['letters', '09abcdefgh'],
  ])('rejects %s', (_reason, value) => {
    expect(TELEBIRR.test(value)).toBe(false);
  });
});
