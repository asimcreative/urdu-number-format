import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toWords, amountToWords, URDU_NUMBERS } from '../src/words.js';

test('English words for small numbers', () => {
  const cases = {
    0: 'zero', 1: 'one', 9: 'nine', 10: 'ten', 11: 'eleven', 15: 'fifteen', 19: 'nineteen',
    20: 'twenty', 21: 'twenty-one', 45: 'forty-five', 80: 'eighty', 99: 'ninety-nine',
    100: 'one hundred', 101: 'one hundred one', 110: 'one hundred ten', 999: 'nine hundred ninety-nine',
  };
  for (const [n, expected] of Object.entries(cases)) assert.equal(toWords(Number(n)), expected, n);
});

test('English words with lakh and crore', () => {
  assert.equal(toWords(1000), 'one thousand');
  assert.equal(toWords(125000), 'one lakh twenty-five thousand');
  assert.equal(toWords(100000), 'one lakh');
  assert.equal(toWords(1050000), 'ten lakh fifty thousand');
  assert.equal(toWords(12345678), 'one crore twenty-three lakh forty-five thousand six hundred seventy-eight');
  assert.equal(toWords(2500000000), 'two arab fifty crore');
  assert.equal(toWords(300000000000), 'three kharab');
  assert.equal(toWords(99999999999999n), 'nine hundred ninety-nine kharab ninety-nine arab ninety-nine crore ninety-nine lakh ninety-nine thousand nine hundred ninety-nine');
});

test('very large values reuse the scales', () => {
  assert.equal(toWords(10n ** 16n), 'one lakh kharab');
  assert.equal(toWords('1000000000000000000000'), 'ten arab kharab');
});

test('international system', () => {
  const opts = { system: 'international' };
  assert.equal(toWords(1000000, opts), 'one million');
  assert.equal(toWords(125000, opts), 'one hundred twenty-five thousand');
  assert.equal(toWords(2500000000, opts), 'two billion five hundred million');
  assert.equal(toWords(7e12, opts), 'seven trillion');
});

test('and, hyphen and case options', () => {
  assert.equal(toWords(105, { and: true }), 'one hundred and five');
  assert.equal(toWords(125005, { and: true }), 'one lakh twenty-five thousand and five');
  assert.equal(toWords(1200, { and: true }), 'one thousand two hundred');
  assert.equal(toWords(25, { hyphen: false }), 'twenty five');
  assert.equal(toWords(125, { case: 'title' }), 'One Hundred Twenty-Five');
  assert.equal(toWords(105, { case: 'title', and: true }), 'One Hundred and Five');
  assert.equal(toWords(125, { case: 'upper' }), 'ONE HUNDRED TWENTY-FIVE');
  assert.equal(toWords(125, { case: 'sentence' }), 'One hundred twenty-five');
  assert.throws(() => toWords(1, { case: 'camel' }), RangeError);
});

test('negative numbers and fractions', () => {
  assert.equal(toWords(-42), 'minus forty-two');
  assert.equal(toWords(2.05), 'two point zero five');
  assert.equal(toWords('0.5'), 'zero point five');
  assert.equal(toWords(3.14159, { decimals: 2 }), 'three point one four');
  assert.equal(toWords(-0.25, { lang: 'ur' }), 'منفی صفر اعشاریہ دو پانچ');
});

test('Urdu table has 100 distinct entries in Arabic script', () => {
  assert.equal(URDU_NUMBERS.length, 100);
  assert.equal(new Set(URDU_NUMBERS).size, 100);
  for (const word of URDU_NUMBERS) assert.match(word, /^[؀-ۿ]+$/);
});

test('Urdu words for well known numbers', () => {
  const cases = {
    0: 'صفر', 1: 'ایک', 7: 'سات', 11: 'گیارہ', 19: 'انیس', 25: 'پچیس', 33: 'تینتیس',
    49: 'انچاس', 50: 'پچاس', 59: 'انسٹھ', 69: 'انہتر', 79: 'اناسی', 89: 'نواسی',
    90: 'نوے', 99: 'ننانوے',
  };
  for (const [n, expected] of Object.entries(cases)) assert.equal(toWords(Number(n), { lang: 'ur' }), expected, n);
});

test('Urdu words with lakh and crore', () => {
  const ur = { lang: 'ur' };
  assert.equal(toWords(100, ur), 'ایک سو');
  assert.equal(toWords(250, ur), 'دو سو پچاس');
  assert.equal(toWords(1947, ur), 'ایک ہزار نو سو سینتالیس');
  assert.equal(toWords(125000, ur), 'ایک لاکھ پچیس ہزار');
  assert.equal(toWords(10000000, ur), 'ایک کروڑ');
  assert.equal(toWords(35000000, ur), 'تین کروڑ پچاس لاکھ');
  assert.equal(toWords(4000000000, ur), 'چار ارب');
  assert.equal(toWords(500000000000, ur), 'پانچ کھرب');
  assert.equal(toWords(12.5, ur), 'بارہ اعشاریہ پانچ');
  assert.equal(toWords(-7, ur), 'منفی سات');
});

test('Urdu does not support the international system', () => {
  assert.throws(() => toWords(1, { lang: 'ur', system: 'international' }), RangeError);
  assert.throws(() => toWords(1, { lang: 'de' }), RangeError);
  assert.throws(() => toWords(1, { system: 'roman' }), RangeError);
});

test('amountToWords in English', () => {
  assert.equal(amountToWords(125000), 'one lakh twenty-five thousand rupees');
  assert.equal(amountToWords(1), 'one rupee');
  assert.equal(amountToWords(0), 'zero rupees');
  assert.equal(amountToWords(1250.5), 'one thousand two hundred fifty rupees and fifty paisa');
  assert.equal(amountToWords(0.75), 'seventy-five paisa');
  assert.equal(amountToWords(10.999), 'eleven rupees');
  assert.equal(amountToWords(500, { only: true }), 'five hundred rupees only');
  assert.equal(amountToWords(-500), 'minus five hundred rupees');
  assert.equal(amountToWords(500, { case: 'sentence' }), 'Five hundred rupees');
});

test('amountToWords cheque style', () => {
  assert.equal(amountToWords(125000, { cheque: true }), 'Rupees One Lakh Twenty-Five Thousand Only');
  assert.equal(amountToWords(1250.5, { cheque: true }), 'Rupees One Thousand Two Hundred Fifty and Fifty Paisa Only');
  assert.equal(amountToWords(5000, { cheque: true, case: 'upper' }), 'RUPEES FIVE THOUSAND ONLY');
  assert.equal(amountToWords(105, { cheque: true, and: true }), 'Rupees One Hundred and Five Only');
});

test('amountToWords in Urdu', () => {
  const ur = { lang: 'ur' };
  assert.equal(amountToWords(125000, ur), 'ایک لاکھ پچیس ہزار روپے');
  assert.equal(amountToWords(1, ur), 'ایک روپیہ');
  assert.equal(amountToWords(1250.5, ur), 'ایک ہزار دو سو پچاس روپے اور پچاس پیسے');
  assert.equal(amountToWords(0.01, ur), 'ایک پیسہ');
  assert.equal(amountToWords(5000, { lang: 'ur', only: true }), 'پانچ ہزار روپے صرف');
  assert.equal(amountToWords(5000, { lang: 'ur', cheque: true }), 'پانچ ہزار روپے صرف');
});
