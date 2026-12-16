// Exact decimal handling on digit strings, so formatting never suffers from
// floating point surprises (1.005 rounds to 1.01, 10^20 keeps every digit)
// and big amounts can be passed as strings or BigInt.

import { toLatinDigits } from './digits.js';

const DECIMAL_PATTERN = /^([+-])?(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i;

/**
 * Reads a number, BigInt or numeric string into `{ negative, int, frac }`
 * where `int` and `frac` are plain digit strings. Strings may use Urdu or
 * Arabic-Indic digits, `_` or spaces as visual separators, and exponents.
 * Throws a TypeError for anything that is not a finite number.
 */
export function toDecimal(value) {
  let text;
  if (typeof value === 'bigint') {
    text = value.toString();
  } else if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(`Expected a finite number, got ${value}`);
    text = String(value);
  } else if (typeof value === 'string') {
    text = toLatinDigits(value.trim()).replace(/[\s_]/g, '').replace(/^−/, '-');
  } else {
    throw new TypeError(`Expected a number, BigInt or numeric string, got ${value === null ? 'null' : typeof value}`);
  }

  const m = DECIMAL_PATTERN.exec(text);
  if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) {
    throw new TypeError(`Not a valid number: "${value}"`);
  }

  let digits = (m[2] || '') + (m[3] || '');
  let point = (m[2] || '').length;
  if (m[4]) point += parseInt(m[4], 10);

  if (point < 0) {
    digits = '0'.repeat(-point) + digits;
    point = 0;
  } else if (point > digits.length) {
    digits += '0'.repeat(point - digits.length);
  }

  const int = digits.slice(0, point).replace(/^0+(?=\d)/, '') || '0';
  const frac = digits.slice(point).replace(/0+$/, '');
  const negative = m[1] === '-' && (/[1-9]/.test(int) || /[1-9]/.test(frac));
  return { negative, int, frac };
}

/** Adds one to a string of digits: '199' gives '200', '99' gives '100'. */
function increment(digits) {
  const chars = digits.split('');
  for (let i = chars.length - 1; i >= 0; i--) {
    if (chars[i] === '9') {
      chars[i] = '0';
    } else {
      chars[i] = String(Number(chars[i]) + 1);
      return chars.join('');
    }
  }
  return '1' + chars.join('');
}

/**
 * Rounds to at most `decimals` fraction digits, half away from zero, the way
 * people round money by hand. Trailing zeros in the fraction are dropped.
 */
export function roundDecimal(dec, decimals) {
  if (decimals === undefined || decimals === null || dec.frac.length <= decimals) return dec;
  const keep = dec.int + dec.frac.slice(0, decimals);
  let rounded = Number(dec.frac[decimals]) >= 5 ? increment(keep) : keep;
  const intLength = rounded.length - decimals;
  const int = rounded.slice(0, intLength).replace(/^0+(?=\d)/, '') || '0';
  const frac = rounded.slice(intLength).replace(/0+$/, '');
  const negative = dec.negative && (/[1-9]/.test(int) || /[1-9]/.test(frac));
  return { negative, int, frac };
}

/**
 * Divides by 10^power exactly by moving the decimal point. A negative power
 * multiplies.
 */
export function shiftDecimal(dec, power) {
  let digits = dec.int + dec.frac;
  let point = dec.int.length - power;
  if (point < 0) {
    digits = '0'.repeat(-point) + digits;
    point = 0;
  } else if (point > digits.length) {
    digits += '0'.repeat(point - digits.length);
  }
  const int = digits.slice(0, point).replace(/^0+(?=\d)/, '') || '0';
  const frac = digits.slice(point).replace(/0+$/, '');
  return { negative: dec.negative, int, frac };
}

/** Number of digits before the decimal point, ignoring leading zeros. */
export function integerLength(dec) {
  return dec.int === '0' ? 0 : dec.int.length;
}

/** Writes a decimal back as a plain string such as '-1234.5'. */
export function decimalToString(dec) {
  return (dec.negative ? '-' : '') + dec.int + (dec.frac ? '.' + dec.frac : '');
}

/** Checks the `decimals`-style options and returns a whole number or undefined. */
export function checkDigits(name, value, max = 100) {
  if (value === undefined || value === null) return undefined;
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new RangeError(`${name} must be a whole number from 0 to ${max}, got ${value}`);
  }
  return value;
}
