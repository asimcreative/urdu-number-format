import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatCompact, compactParts } from '../src/compact.js';

test('Pakistani units in English', () => {
  assert.equal(formatCompact(950), '950');
  assert.equal(formatCompact(1000), '1 thousand');
  assert.equal(formatCompact(25000), '25 thousand');
  assert.equal(formatCompact(125000), '1.25 lakh');
  assert.equal(formatCompact(2500000), '25 lakh');
  assert.equal(formatCompact(30000000), '3 crore');
  assert.equal(formatCompact(4.5e9), '4.5 arab');
  assert.equal(formatCompact(7e11), '7 kharab');
});

test('beyond kharab the count keeps lakh grouping', () => {
  assert.equal(formatCompact('1000000000000000'), '10,000 kharab');
  assert.equal(formatCompact(10n ** 18n), '1,00,00,000 kharab');
});

test('Urdu output uses Urdu digits and unit names', () => {
  assert.equal(formatCompact(125000, { lang: 'ur' }), '۱٫۲۵ لاکھ');
  assert.equal(formatCompact(30000000, { lang: 'ur' }), '۳ کروڑ');
  assert.equal(formatCompact(25000, { lang: 'ur' }), '۲۵ ہزار');
  assert.equal(formatCompact(4.5e9, { lang: 'ur' }), '۴٫۵ ارب');
  assert.equal(formatCompact(7e11, { lang: 'ur' }), '۷ کھرب');
  assert.equal(formatCompact(500, { lang: 'ur' }), '۵۰۰');
  assert.equal(formatCompact(125000, { lang: 'ur', digits: 'latin' }), '1.25 لاکھ');
});

test('short labels', () => {
  assert.equal(formatCompact(25000, { style: 'short' }), '25K');
  assert.equal(formatCompact(2500000, { style: 'short' }), '25 Lac');
  assert.equal(formatCompact(12000000, { style: 'short' }), '1.2 Cr');
  assert.equal(formatCompact(3e9, { style: 'short' }), '3 Arab');
});

test('rounding moves up to the next unit', () => {
  assert.equal(formatCompact(9999999), '1 crore');
  assert.equal(formatCompact(99999), '1 lakh');
  assert.equal(formatCompact(99_999_999_999), '1 kharab');
  assert.equal(formatCompact(9999999, { decimals: 5 }), '99.99999 lakh');
});

test('an amount just below the smallest unit that rounds up to it uses the unit', () => {
  assert.equal(formatCompact(999.996), '1 thousand');
  assert.equal(formatCompact(-999.999), '-1 thousand');
  assert.equal(formatCompact(999.996, { lang: 'ur' }), '۱ ہزار');
  assert.equal(formatCompact(99999.996, { thousands: false }), '1 lakh');
  assert.equal(formatCompact(999.996, { system: 'international' }), '1 thousand');
  // Kept when the fraction digits allow it, or when it does not round up.
  assert.equal(formatCompact(999.996, { maximumFractionDigits: 3 }), '999.996');
  assert.equal(formatCompact(999.994), '999.99');
});

test('fraction digit options', () => {
  assert.equal(formatCompact(123456), '1.23 lakh');
  assert.equal(formatCompact(123456, { maximumFractionDigits: 1 }), '1.2 lakh');
  assert.equal(formatCompact(123456, { maximumFractionDigits: 0 }), '1 lakh');
  assert.equal(formatCompact(100000, { decimals: 2 }), '1.00 lakh');
  assert.equal(formatCompact(12.345), '12.35');
});

test('thousands: false keeps small amounts as grouped numbers', () => {
  assert.equal(formatCompact(85000, { thousands: false }), '85,000');
  assert.equal(formatCompact(150000, { thousands: false }), '1.5 lakh');
});

test('international system', () => {
  assert.equal(formatCompact(2500000, { system: 'international' }), '2.5 million');
  assert.equal(formatCompact(3.2e9, { system: 'international' }), '3.2 billion');
  assert.equal(formatCompact(4e12, { system: 'international' }), '4 trillion');
  assert.equal(formatCompact(999999, { system: 'international' }), '1 million');
  assert.equal(formatCompact(2500000, { system: 'international', style: 'short' }), '2.5M');
  assert.equal(formatCompact(2500000, { system: 'international', lang: 'ur' }), '۲٫۵ ملین');
});

test('negative amounts', () => {
  assert.equal(formatCompact(-125000), '-1.25 lakh');
  assert.equal(formatCompact(-125000, { lang: 'ur' }), '-۱٫۲۵ لاکھ');
  assert.equal(formatCompact(-0.001), '0');
});

test('compactParts exposes the unit', () => {
  const { dec, unit } = compactParts(35000000);
  assert.equal(unit.name, 'crore');
  assert.deepEqual(dec, { negative: false, int: '3', frac: '5' });
  assert.equal(compactParts(12).unit, null);
});

test('bad options throw', () => {
  assert.throws(() => formatCompact(1, { lang: 'fr' }), RangeError);
  assert.throws(() => formatCompact(1, { style: 'tiny' }), RangeError);
  assert.throws(() => formatCompact(1, { system: 'chinese' }), RangeError);
  assert.throws(() => formatCompact('lots'), TypeError);
});
