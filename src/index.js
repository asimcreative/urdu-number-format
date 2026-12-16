// urdu-number-format: Pakistani number formatting, Urdu digits, number words
// in English and Urdu, PKR amounts and parsing. No dependencies.

import {
  URDU_DIGITS,
  ARABIC_DIGITS,
  convertDigits,
  toUrduDigits,
  toArabicDigits,
  toLatinDigits,
  hasEasternDigits,
} from './digits.js';
import { groupDigits, formatNumber, createFormatter } from './format.js';
import { formatCompact } from './compact.js';
import { formatPKR } from './currency.js';
import { toWords, amountToWords, URDU_NUMBERS } from './words.js';
import { parseNumber, parseWords } from './parse.js';

export const VERSION = '1.0.0';

export {
  URDU_DIGITS,
  ARABIC_DIGITS,
  URDU_NUMBERS,
  convertDigits,
  toUrduDigits,
  toArabicDigits,
  toLatinDigits,
  hasEasternDigits,
  groupDigits,
  formatNumber,
  createFormatter,
  formatCompact,
  formatPKR,
  toWords,
  amountToWords,
  parseNumber,
  parseWords,
};

const urduNumberFormat = {
  VERSION,
  URDU_DIGITS,
  ARABIC_DIGITS,
  URDU_NUMBERS,
  convertDigits,
  toUrduDigits,
  toArabicDigits,
  toLatinDigits,
  hasEasternDigits,
  groupDigits,
  formatNumber,
  createFormatter,
  formatCompact,
  formatPKR,
  toWords,
  amountToWords,
  parseNumber,
  parseWords,
};

export default urduNumberFormat;
