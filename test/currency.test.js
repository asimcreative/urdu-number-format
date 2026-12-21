import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPKR } from '../src/currency.js';

test('English rupees with lakh grouping', () => {
  assert.equal(formatPKR(0), 'Rs 0');
  assert.equal(formatPKR(999), 'Rs 999');
  assert.equal(formatPKR(125000), 'Rs 1,25,000');
  assert.equal(formatPKR(12500000), 'Rs 1,25,00,000');
  assert.equal(formatPKR('2500000000'), 'Rs 2,50,00,00,000');
});

test('paisa: two decimals unless the amount is whole', () => {
  assert.equal(formatPKR(1250.5), 'Rs 1,250.50');
  assert.equal(formatPKR(1250.567), 'Rs 1,250.57');
  assert.equal(formatPKR(1250.001), 'Rs 1,250');
  assert.equal(formatPKR(1250, { hideZeroDecimals: false }), 'Rs 1,250.00');
  assert.equal(formatPKR(1250.5, { decimals: 0 }), 'Rs 1,251');
  assert.equal(formatPKR(1250.4, { decimals: 0 }), 'Rs 1,250');
});

test('Urdu rupees', () => {
  assert.equal(formatPKR(125000, { lang: 'ur' }), '۱٬۲۵٬۰۰۰ روپے');
  assert.equal(formatPKR(99.5, { lang: 'ur' }), '۹۹٫۵۰ روپے');
  assert.equal(formatPKR(125000, { lang: 'ur', digits: 'latin' }), '1,25,000 روپے');
  assert.equal(formatPKR(125000, { lang: 'ur', display: 'code' }), 'PKR ۱٬۲۵٬۰۰۰');
});

test('display styles', () => {
  assert.equal(formatPKR(5000, { display: 'code' }), 'PKR 5,000');
  assert.equal(formatPKR(5000, { display: 'name' }), '5,000 rupees');
  assert.equal(formatPKR(1, { display: 'name' }), '1 rupee');
  assert.equal(formatPKR(1.5, { display: 'name' }), '1.50 rupees');
});

test('exactly one rupee is singular in both languages and in compact amounts', () => {
  assert.equal(formatPKR(1, { lang: 'ur' }), '۱ روپیہ');
  assert.equal(formatPKR(1, { lang: 'ur', compact: true }), '۱ روپیہ');
  assert.equal(formatPKR(1, { display: 'name', compact: true }), '1 rupee');
  assert.equal(formatPKR(1.001, { display: 'name', compact: true }), '1 rupee');
  assert.equal(formatPKR(-1, { lang: 'ur' }), '-۱ روپیہ');
  // Everything else stays plural, also one lakh.
  assert.equal(formatPKR(1.5, { lang: 'ur' }), '۱٫۵۰ روپے');
  assert.equal(formatPKR(100000, { display: 'name', compact: true }), '1 lakh rupees');
  assert.equal(formatPKR(100000, { lang: 'ur', compact: true }), '۱ لاکھ روپے');
});

test('custom symbol, position and spacing', () => {
  assert.equal(formatPKR(5000, { symbol: 'Rs.' }), 'Rs. 5,000');
  assert.equal(formatPKR(5000, { symbol: '₨', spacing: false }), '₨5,000');
  assert.equal(formatPKR(5000, { symbol: '/-', symbolPosition: 'after', spacing: false }), '5,000/-');
  assert.equal(formatPKR(5000, { symbol: '' }), '5,000');
});

test('negative amounts', () => {
  assert.equal(formatPKR(-500), '-Rs 500');
  assert.equal(formatPKR(-500, { negative: 'parentheses' }), '(Rs 500)');
  assert.equal(formatPKR(-500, { lang: 'ur' }), '-۵۰۰ روپے');
  assert.equal(formatPKR(-0.001), 'Rs 0');
});

test('compact amounts', () => {
  assert.equal(formatPKR(12500000, { compact: true }), 'Rs 1.25 crore');
  assert.equal(formatPKR(2500000, { compact: true, style: 'short' }), 'Rs 25 Lac');
  assert.equal(formatPKR(12500000, { compact: true, lang: 'ur' }), '۱٫۲۵ کروڑ روپے');
  assert.equal(formatPKR(-300000, { compact: true }), '-Rs 3 lakh');
  assert.equal(formatPKR(-300000, { compact: true, negative: 'parentheses' }), '(Rs 3 lakh)');
  assert.equal(formatPKR(750, { compact: true }), 'Rs 750');
});

test('international grouping is still available', () => {
  assert.equal(formatPKR(1250000, { grouping: 'international' }), 'Rs 1,250,000');
});

test('bad options throw', () => {
  assert.throws(() => formatPKR(1, { lang: 'pa' }), RangeError);
  assert.throws(() => formatPKR(1, { display: 'emoji' }), RangeError);
  assert.throws(() => formatPKR(1, { negative: 'red' }), RangeError);
  assert.throws(() => formatPKR(1, { decimals: 1.5 }), RangeError);
  assert.throws(() => formatPKR('Rs 5'), TypeError);
});
