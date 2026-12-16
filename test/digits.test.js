import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  convertDigits,
  toUrduDigits,
  toArabicDigits,
  toLatinDigits,
  hasEasternDigits,
} from '../src/digits.js';

test('toUrduDigits converts numbers and strings', () => {
  assert.equal(toUrduDigits(2026), '۲۰۲۶');
  assert.equal(toUrduDigits('0123456789'), '۰۱۲۳۴۵۶۷۸۹');
  assert.equal(toUrduDigits('Rs 1,25,000.50'), 'Rs ۱,۲۵,۰۰۰.۵۰');
});

test('toUrduDigits leaves other text alone', () => {
  assert.equal(toUrduDigits('کل رقم: 500 روپے'), 'کل رقم: ۵۰۰ روپے');
  assert.equal(toUrduDigits(''), '');
  assert.equal(toUrduDigits('abc'), 'abc');
});

test('Arabic-Indic digits are converted to Urdu digits', () => {
  assert.equal(toUrduDigits('٠١٢٣٤٥٦٧٨٩'), '۰۱۲۳۴۵۶۷۸۹');
});

test('toArabicDigits gives the Arabic-Indic set', () => {
  assert.equal(toArabicDigits(1947), '١٩٤٧');
  assert.equal(toArabicDigits('۱۹۴۷'), '١٩٤٧');
});

test('toLatinDigits converts both sets and the Arabic separators', () => {
  assert.equal(toLatinDigits('۱۲۳۴۵۶۷۸۹۰'), '1234567890');
  assert.equal(toLatinDigits('١٢٣'), '123');
  assert.equal(toLatinDigits('۱٬۲۵٬۰۰۰٫۵۰'), '1,25,000.50');
  assert.equal(toLatinDigits('mixed ۱ and ١ and 1'), 'mixed 1 and 1 and 1');
});

test('round trip keeps the value', () => {
  for (const n of [0, 7, 42, 1000, 9876543210]) {
    assert.equal(toLatinDigits(toUrduDigits(n)), String(n));
  }
});

test('convertDigits rejects unknown sets', () => {
  assert.throws(() => convertDigits('1', 'roman'), RangeError);
  assert.equal(convertDigits('۵', 'latin'), '5');
});

test('hasEasternDigits', () => {
  assert.equal(hasEasternDigits('۵'), true);
  assert.equal(hasEasternDigits('٥'), true);
  assert.equal(hasEasternDigits('5'), false);
  assert.equal(hasEasternDigits('پانچ'), false);
});
