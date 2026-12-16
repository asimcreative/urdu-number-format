import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupDigits, formatNumber, createFormatter } from '../src/format.js';

test('groupDigits uses lakh and crore grouping by default', () => {
  const cases = {
    '0': '0',
    '999': '999',
    '1000': '1,000',
    '10000': '10,000',
    '100000': '1,00,000',
    '1000000': '10,00,000',
    '10000000': '1,00,00,000',
    '100000000': '10,00,00,000',
    '1000000000': '1,00,00,00,000',
    '123456789012': '1,23,45,67,89,012',
  };
  for (const [input, expected] of Object.entries(cases)) {
    assert.equal(groupDigits(input), expected, input);
  }
});

test('groupDigits international and none', () => {
  assert.equal(groupDigits('1234567', 'international'), '1,234,567');
  assert.equal(groupDigits('123', 'international'), '123');
  assert.equal(groupDigits('1234567', 'none'), '1234567');
  assert.equal(groupDigits('1234567', false), '1234567');
  assert.equal(groupDigits('1234567', 'lakh', ' '), '12 34 567');
  assert.equal(groupDigits('1234567', 'western'), '1,234,567');
});

test('groupDigits rejects bad input', () => {
  assert.throws(() => groupDigits('12a'), TypeError);
  assert.throws(() => groupDigits('-12'), TypeError);
  assert.throws(() => groupDigits('123', 'chinese'), RangeError);
});

test('matches Intl en-IN grouping for many integers', () => {
  const intl = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  let n = 1;
  for (let i = 0; i < 200; i++) {
    n = (n * 7919 + i * 104729) % 9007199254740991;
    assert.equal(formatNumber(n), intl.format(n), String(n));
    assert.equal(formatNumber(-n), intl.format(-n), String(-n));
  }
});

test('formatNumber with Urdu digits uses Arabic separators', () => {
  assert.equal(formatNumber(12500000, { digits: 'urdu' }), '۱٬۲۵٬۰۰٬۰۰۰');
  assert.equal(formatNumber(1234.5, { digits: 'urdu', decimals: 2 }), '۱٬۲۳۴٫۵۰');
  assert.equal(formatNumber(1234.5, { digits: 'arabic' }), '١٬٢٣٤٫٥');
});

test('separators can be overridden', () => {
  assert.equal(formatNumber(125000, { digits: 'urdu', groupSeparator: ',' }), '۱,۲۵,۰۰۰');
  assert.equal(formatNumber(1234.5, { groupSeparator: '.', decimalSeparator: ',' }), '1.234,5');
  assert.equal(formatNumber(1234567, { groupSeparator: ' ' }), '12 34 567');
});

test('fraction digits', () => {
  assert.equal(formatNumber(1 / 3), '0.333');
  assert.equal(formatNumber(2.5, { decimals: 2 }), '2.50');
  assert.equal(formatNumber(2.555, { decimals: 2 }), '2.56');
  assert.equal(formatNumber(2, { minimumFractionDigits: 1 }), '2.0');
  assert.equal(formatNumber(2.123456, { maximumFractionDigits: 5 }), '2.12346');
  assert.equal(formatNumber(2.1, { minimumFractionDigits: 5 }), '2.10000');
  assert.equal(formatNumber(1999.999, { decimals: 0 }), '2,000');
  assert.throws(() => formatNumber(1, { minimumFractionDigits: 3, maximumFractionDigits: 1 }), RangeError);
});

test('accepts strings and BigInt without losing digits', () => {
  assert.equal(formatNumber('123456789012345678901234'), '1,23,45,67,89,01,23,45,67,89,01,234');
  assert.equal(formatNumber(10n ** 15n), '1,00,00,00,00,00,00,000');
  assert.equal(formatNumber('۱۲۵۰۰۰'), '1,25,000');
  assert.equal(formatNumber('0.1', { decimals: 1 }), '0.1');
});

test('signs', () => {
  assert.equal(formatNumber(-125000), '-1,25,000');
  assert.equal(formatNumber(-0), '0');
  assert.equal(formatNumber(-0.0001), '0');
  assert.equal(formatNumber(5, { signDisplay: 'always' }), '+5');
  assert.equal(formatNumber(0, { signDisplay: 'always' }), '+0');
  assert.equal(formatNumber(0, { signDisplay: 'exceptZero' }), '0');
  assert.equal(formatNumber(-5, { signDisplay: 'never' }), '5');
  assert.equal(formatNumber(-5, { minusSign: '−' }), '−5');
});

test('invalid values throw', () => {
  assert.throws(() => formatNumber(NaN), TypeError);
  assert.throws(() => formatNumber('12abc'), TypeError);
  assert.throws(() => formatNumber(1, { digits: 'roman' }), RangeError);
  assert.throws(() => formatNumber(1, { decimals: -2 }), RangeError);
});

test('createFormatter reuses options', () => {
  const fmt = createFormatter({ digits: 'urdu', decimals: 1 });
  assert.equal(fmt(100000), '۱٬۰۰٬۰۰۰٫۰');
  assert.equal(fmt(0.25), '۰٫۳');
  assert.throws(() => createFormatter({ digits: 'x' }), RangeError);
});
