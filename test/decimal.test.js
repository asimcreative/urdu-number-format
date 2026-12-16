import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDecimal, roundDecimal, decimalToString, checkDigits } from '../src/decimal.js';

const str = (v, d) => decimalToString(roundDecimal(toDecimal(v), d));

test('reads numbers, strings and BigInt', () => {
  assert.deepEqual(toDecimal(1234.5), { negative: false, int: '1234', frac: '5' });
  assert.deepEqual(toDecimal('-0.25'), { negative: true, int: '0', frac: '25' });
  assert.deepEqual(toDecimal(12345678901234567890n), { negative: false, int: '12345678901234567890', frac: '' });
  assert.deepEqual(toDecimal('+42'), { negative: false, int: '42', frac: '' });
});

test('strips leading and trailing zeros', () => {
  assert.equal(str('000123.4500'), '123.45');
  assert.equal(str('.5'), '0.5');
  assert.equal(str('7.'), '7');
});

test('negative zero becomes zero', () => {
  assert.equal(str(-0), '0');
  assert.equal(str('-0.000'), '0');
  assert.equal(str('-0.004', 2), '0');
});

test('expands exponents', () => {
  assert.equal(str(1e21), '1000000000000000000000');
  assert.equal(str(1.5e-7), '0.00000015');
  assert.equal(str('2.5e3'), '2500');
  assert.equal(str('25E-1'), '2.5');
});

test('accepts Urdu digits, underscores and spaces in strings', () => {
  assert.equal(str('۱۲۳۴٫۵'), '1234.5');
  assert.equal(str('1_00_000'), '100000');
  assert.equal(str(' 12 345 '), '12345');
  assert.equal(str('−5'), '-5');
});

test('rejects anything that is not a finite number', () => {
  for (const bad of [NaN, Infinity, -Infinity, '', 'abc', '1.2.3', '1,000', '-', '.', null, undefined, {}, []]) {
    assert.throws(() => toDecimal(bad), TypeError, String(bad));
  }
});

test('rounds half away from zero', () => {
  assert.equal(str(1.005, 2), '1.01');
  assert.equal(str(2.675, 2), '2.68');
  assert.equal(str(-2.5, 0), '-3');
  assert.equal(str(2.4999, 0), '2');
  assert.equal(str(0.5, 0), '1');
});

test('rounding carries into the integer part', () => {
  assert.equal(str(9.995, 2), '10');
  assert.equal(str('99999.99', 1), '100000');
  assert.equal(str(0.96, 1), '1');
});

test('no rounding needed leaves the value alone', () => {
  assert.equal(str(1.5, 2), '1.5');
  assert.equal(str(1.5), '1.5');
  assert.equal(str('123456789012345678901234.123', 3), '123456789012345678901234.123');
});

test('checkDigits validates option values', () => {
  assert.equal(checkDigits('decimals', undefined), undefined);
  assert.equal(checkDigits('decimals', 2), 2);
  assert.throws(() => checkDigits('decimals', -1), RangeError);
  assert.throws(() => checkDigits('decimals', 1.5), RangeError);
  assert.throws(() => checkDigits('decimals', 101), RangeError);
});
