import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, parseWords } from '../src/parse.js';
import { formatNumber, } from '../src/format.js';
import { formatPKR } from '../src/currency.js';
import { formatCompact } from '../src/compact.js';
import { toWords, amountToWords } from '../src/words.js';

test('invisible direction marks from right-to-left text are ignored', () => {
  assert.equal(parseNumber('\u200F۵۰۰ روپے'), 500);
  assert.equal(parseNumber('\u061C-٥'), -5);
  assert.equal(parseNumber('\u200E-\u200E1,25,000\u200F'), -125000);
  assert.equal(parseNumber('\u2067۱٫۲۵ لاکھ\u2069', { as: 'string' }), '125000');
  assert.equal(parseWords('\u200Fایک لاکھ\u200F پچیس ہزار\u200F'), 125000);
  assert.equal(parseWords('\u202Bمنفی سات\u202C'), -7);
});

test('parseNumber reads grouped numbers', () => {
  assert.equal(parseNumber('1,25,000'), 125000);
  assert.equal(parseNumber('1,250,000'), 1250000);
  assert.equal(parseNumber('12 34 567'), 1234567);
  assert.equal(parseNumber('1,234.56'), 1234.56);
  assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber('  42  '), 42);
  assert.equal(parseNumber(42), 42);
});

test('parseNumber reads Urdu and Arabic-Indic digits', () => {
  assert.equal(parseNumber('۱٬۲۵٬۰۰۰'), 125000);
  assert.equal(parseNumber('۱٬۲۳۴٫۵۰'), 1234.5);
  assert.equal(parseNumber('١٢٣'), 123);
  assert.equal(parseNumber('۱,۲۵,۰۰۰'), 125000);
});

test('parseNumber reads rupee amounts', () => {
  assert.equal(parseNumber('Rs 1,25,000'), 125000);
  assert.equal(parseNumber('Rs. 1,250.50'), 1250.5);
  assert.equal(parseNumber('PKR 5,000'), 5000);
  assert.equal(parseNumber('₨5000'), 5000);
  assert.equal(parseNumber('5,000/-'), 5000);
  assert.equal(parseNumber('Rs 5,000/- only'), 5000);
  assert.equal(parseNumber('۱٬۲۵٬۰۰۰ روپے'), 125000);
  assert.equal(parseNumber('500 rupees'), 500);
});

test('parseNumber reads signs and brackets', () => {
  assert.equal(parseNumber('-1,000'), -1000);
  assert.equal(parseNumber('−1,000'), -1000);
  assert.equal(parseNumber('+1,000'), 1000);
  assert.equal(parseNumber('-Rs 500'), -500);
  assert.equal(parseNumber('(Rs 500)'), -500);
  assert.equal(parseNumber('-0'), 0);
  assert.ok(Object.is(parseNumber('-0'), 0));
});

test('parseNumber reads compact units', () => {
  assert.equal(parseNumber('25K'), 25000);
  assert.equal(parseNumber('25 k'), 25000);
  assert.equal(parseNumber('1.25 lakh'), 125000);
  assert.equal(parseNumber('25 Lac'), 2500000);
  assert.equal(parseNumber('3 crore'), 30000000);
  assert.equal(parseNumber('1.2 Cr'), 12000000);
  assert.equal(parseNumber('2 crores'), 20000000);
  assert.equal(parseNumber('4.5 arab'), 4500000000);
  assert.equal(parseNumber('7 kharab'), 700000000000);
  assert.equal(parseNumber('2.5 million'), 2500000);
  assert.equal(parseNumber('3bn'), 3000000000);
  assert.equal(parseNumber('۱٫۲۵ لاکھ'), 125000);
  assert.equal(parseNumber('۳ کروڑ'), 30000000);
  assert.equal(parseNumber('Rs 1.25 crore'), 12500000);
  assert.equal(parseNumber('۱٫۲۵ کروڑ روپے'), 12500000);
  assert.equal(parseNumber('-1.25 lakh'), -125000);
});

test('parseNumber returns NaN for text that is not a number', () => {
  for (const bad of ['', 'abc', '12abc', '5 apples', '1.2.3', 'Rs', '--5', '1,25,000 lakh crore', null, undefined, {}]) {
    assert.ok(Number.isNaN(parseNumber(bad)), String(bad));
  }
});

test('parseNumber as string and bigint keeps every digit', () => {
  assert.equal(parseNumber('1,23,45,67,89,01,23,45,67,890', { as: 'string' }), '12345678901234567890');
  assert.equal(parseNumber('1,23,45,67,89,01,23,45,67,890', { as: 'bigint' }), 12345678901234567890n);
  assert.equal(parseNumber('0.1 lakh', { as: 'string' }), '10000');
  assert.equal(parseNumber('1.005', { as: 'string' }), '1.005');
  assert.equal(parseNumber('nope', { as: 'string' }), null);
  assert.equal(parseNumber('nope', { as: 'bigint' }), null);
  assert.throws(() => parseNumber('1.5', { as: 'bigint' }), RangeError);
  assert.throws(() => parseNumber('1', { as: 'float' }), RangeError);
});

test('formatted output parses back to the same value', () => {
  const values = [0, 7, 999, 1000, 125000, 1234567.89, -42.5, 98765432101];
  for (const v of values) {
    assert.equal(parseNumber(formatNumber(v)), v, `formatNumber ${v}`);
    assert.equal(parseNumber(formatNumber(v, { digits: 'urdu' })), v, `urdu ${v}`);
    assert.equal(parseNumber(formatNumber(v, { grouping: 'international' })), v, `intl ${v}`);
    assert.equal(parseNumber(formatPKR(v)), Math.round(v * 100) / 100, `pkr ${v}`);
    assert.equal(parseNumber(formatPKR(v, { lang: 'ur' })), Math.round(v * 100) / 100, `pkr ur ${v}`);
    assert.equal(parseNumber(formatPKR(v, { negative: 'parentheses' })), Math.round(v * 100) / 100, `brackets ${v}`);
  }
  for (const v of [25000, 125000, 30000000, 4500000000, 700000000000]) {
    assert.equal(parseNumber(formatCompact(v)), v, `compact ${v}`);
    assert.equal(parseNumber(formatCompact(v, { lang: 'ur' })), v, `compact ur ${v}`);
    assert.equal(parseNumber(formatCompact(v, { style: 'short' })), v, `compact short ${v}`);
  }
});

test('parseWords reads English words', () => {
  assert.equal(parseWords('zero'), 0);
  assert.equal(parseWords('forty-two'), 42);
  assert.equal(parseWords('forty two'), 42);
  assert.equal(parseWords('one hundred and five'), 105);
  assert.equal(parseWords('One Lakh Twenty-Five Thousand'), 125000);
  assert.equal(parseWords('one crore twenty-three lakh forty-five thousand six hundred seventy-eight'), 12345678);
  assert.equal(parseWords('two arab fifty crore'), 2500000000);
  assert.equal(parseWords('nineteen hundred forty-seven'), 1947);
  assert.equal(parseWords('lakh'), 100000);
});

test('parseWords reads the international system', () => {
  assert.equal(parseWords('one hundred twenty-five thousand'), 125000);
  assert.equal(parseWords('two billion five hundred million'), 2500000000);
  assert.equal(parseWords('three million, four hundred thousand'), 3400000);
});

test('parseWords reads Urdu words', () => {
  assert.equal(parseWords('ایک لاکھ پچیس ہزار'), 125000);
  assert.equal(parseWords('ایک ہزار نو سو سینتالیس'), 1947);
  assert.equal(parseWords('تین کروڑ پچاس لاکھ'), 35000000);
  assert.equal(parseWords('ننانوے'), 99);
  assert.equal(parseWords('منفی سات'), -7);
  assert.equal(parseWords('بارہ اعشاریہ پانچ'), 12.5);
});

test('parseWords reads rupee amounts', () => {
  assert.equal(parseWords('five hundred rupees'), 500);
  assert.equal(parseWords('one thousand two hundred fifty rupees and fifty paisa'), 1250.5);
  assert.equal(parseWords('seventy-five paisa'), 0.75);
  assert.equal(parseWords('Rupees One Lakh Twenty-Five Thousand Only'), 125000);
  assert.equal(parseWords('Rupees One Thousand Two Hundred Fifty and Fifty Paisa Only'), 1250.5);
  assert.equal(parseWords('Rupees fifty paisa'), 0.5);
  assert.equal(parseWords('ایک ہزار دو سو پچاس روپے اور پچاس پیسے'), 1250.5);
  assert.equal(parseWords('پانچ ہزار روپے صرف'), 5000);
  assert.equal(parseWords('ایک پیسہ'), 0.01);
});

test('parseWords rejects text that is not a number', () => {
  const bad = [
    '', 'hello', 'five twenty', 'ten ten', 'one lakh two lakh', 'twenty forty',
    'point five', 'two point', 'two point twelve', 'minus minus one', 'one hundred paisa',
    'five rupees six rupees', 'five paisa six', 42,
  ];
  for (const text of bad) assert.ok(Number.isNaN(parseWords(text)), String(text));
  assert.equal(parseWords('nope', { as: 'string' }), null);
});

test('words round trip for many values', () => {
  let n = 3;
  for (let i = 0; i < 300; i++) {
    n = (n * 48271 + i) % 2147483647;
    const v = n * (i % 7) + i;
    assert.equal(parseWords(toWords(v)), v, `en ${v}`);
    assert.equal(parseWords(toWords(v, { lang: 'ur' })), v, `ur ${v}`);
    assert.equal(parseWords(toWords(v, { system: 'international', and: true })), v, `intl ${v}`);
  }
  for (const v of [0.01, 0.5, 1, 99.99, 1250.5, 125000, -42.25]) {
    assert.equal(parseWords(amountToWords(v)), v, `amount ${v}`);
    assert.equal(parseWords(amountToWords(v, { lang: 'ur' })), v, `amount ur ${v}`);
    assert.equal(parseWords(amountToWords(v, { cheque: true })), v, `cheque ${v}`);
  }
});

test('BigInt word round trip', () => {
  const big = 98765432109876543210n;
  assert.equal(parseWords(toWords(big), { as: 'bigint' }), big);
  assert.equal(parseWords(toWords(big, { lang: 'ur' }), { as: 'bigint' }), big);
});

test('words that every JavaScript object knows are not numbers', () => {
  for (const word of ['constructor', 'valueof', '__proto__']) {
    assert.ok(Number.isNaN(parseWords(word)), word);
    assert.ok(Number.isNaN(parseWords(`five ${word}`)), word);
    assert.ok(Number.isNaN(parseNumber(`5 ${word}`)), word);
  }
  assert.equal(parseWords('constructor', { as: 'bigint' }), null);
});

test('parseNumber reads back every unit formatCompact writes', () => {
  for (const system of ['pk', 'international']) {
    for (const lang of ['en', 'ur']) {
      for (const style of ['long', 'short']) {
        for (const value of [2e3, 2e5, 2e6, 2e7, 2e9, 2e11, 2e12]) {
          const text = formatCompact(value, { system, lang, style });
          assert.equal(parseNumber(text), value, text);
        }
      }
    }
  }
});
