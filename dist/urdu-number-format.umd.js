/*! urdu-number-format v1.0.4 | MIT License | (c) 2026 Muhammad Asim Saleem | https://github.com/asimcreative/urdu-number-format */
(function (root, factory) {
  if (typeof exports === 'object' && typeof module !== 'undefined') module.exports = factory();
  else if (typeof define === 'function' && define.amd) define(factory);
  else (root = typeof globalThis !== 'undefined' ? globalThis : root || self).urduNumberFormat = factory();
})(this, function () {
'use strict';

// ---- src/digits.js ----

// Digit conversion between Latin (0-9), Urdu / Persian style Eastern Arabic
// digits (۰-۹, U+06F0 to U+06F9) and Arabic-Indic digits (٠-٩, U+0660 to
// U+0669). Urdu text uses the ۰-۹ set; the ٠-٩ set is accepted on input
// because keyboards and copied text often mix the two.

const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Arabic thousands separator (U+066C) and decimal separator (U+066B). */
const ARABIC_THOUSANDS_SEPARATOR = '٬';
const ARABIC_DECIMAL_SEPARATOR = '٫';

const DIGIT_SETS = {
  latin: '0123456789',
  urdu: URDU_DIGITS,
  arabic: ARABIC_DIGITS,
};

function digitSet(name) {
  const set = DIGIT_SETS[name || 'latin'];
  if (!set) throw new RangeError(`Unknown digit set "${name}". Use "latin", "urdu" or "arabic".`);
  return set;
}

/**
 * Replaces every digit in `value` (any of the three sets) with the same digit
 * from the `to` set. Everything else is left as it is.
 */
function convertDigits(value, to = 'urdu') {
  const target = digitSet(to);
  return String(value).replace(/[0-9۰-۹٠-٩]/g, (ch) => {
    const code = ch.charCodeAt(0);
    let n;
    if (code <= 57) n = code - 48;
    else if (code >= 0x06f0) n = code - 0x06f0;
    else n = code - 0x0660;
    return target[n];
  });
}

/** `toUrduDigits(2026)` gives `'۲۰۲۶'`. */
function toUrduDigits(value) {
  return convertDigits(value, 'urdu');
}

/** `toArabicDigits(2026)` gives `'٢٠٢٦'`. */
function toArabicDigits(value) {
  return convertDigits(value, 'arabic');
}

/**
 * Turns Urdu and Arabic-Indic digits back into 0-9, and the Arabic
 * thousands and decimal separators into `,` and `.`.
 */
function toLatinDigits(value) {
  return convertDigits(value, 'latin')
    .replace(/٬/g, ',')
    .replace(/٫/g, '.');
}

/** True when the text contains at least one Urdu or Arabic-Indic digit. */
function hasEasternDigits(value) {
  return /[۰-۹٠-٩]/.test(String(value));
}

// ---- src/decimal.js ----

// Exact decimal handling on digit strings, so formatting never suffers from
// floating point surprises (1.005 rounds to 1.01, 10^20 keeps every digit)
// and big amounts can be passed as strings or BigInt.


const DECIMAL_PATTERN = /^([+-])?(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i;

/**
 * Reads a number, BigInt or numeric string into `{ negative, int, frac }`
 * where `int` and `frac` are plain digit strings. Strings may use Urdu or
 * Arabic-Indic digits, `_` or spaces as visual separators, and exponents.
 * Throws a TypeError for anything that is not a finite number.
 */
function toDecimal(value) {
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
function roundDecimal(dec, decimals) {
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
function shiftDecimal(dec, power) {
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
function integerLength(dec) {
  return dec.int === '0' ? 0 : dec.int.length;
}

/** Writes a decimal back as a plain string such as '-1234.5'. */
function decimalToString(dec) {
  return (dec.negative ? '-' : '') + dec.int + (dec.frac ? '.' + dec.frac : '');
}

/** Checks the `decimals`-style options and returns a whole number or undefined. */
function checkDigits(name, value, max = 100) {
  if (value === undefined || value === null) return undefined;
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new RangeError(`${name} must be a whole number from 0 to ${max}, got ${value}`);
  }
  return value;
}

// ---- src/format.js ----

// Number formatting with Pakistani (lakh / crore) or international digit
// grouping, a choice of digit set and exact rounding.


const GROUPINGS = ['pk', 'international', 'none'];

/**
 * Inserts separators into a string of digits.
 *   'pk'            12,34,56,789  (last three, then pairs: lakh and crore)
 *   'international' 123,456,789
 *   'none'          123456789
 */
function groupDigits(digits, grouping = 'pk', separator = ',') {
  const text = String(digits);
  if (!/^\d+$/.test(text)) throw new TypeError(`groupDigits expects a string of digits, got "${digits}"`);
  const style = normaliseGrouping(grouping);
  if (style === 'none' || text.length <= 3) return text;

  if (style === 'international') {
    return text.replace(/\B(?=(\d{3})+$)/g, separator);
  }
  const head = text.slice(0, -3);
  const tail = text.slice(-3);
  return head.replace(/\B(?=(\d{2})+$)/g, separator) + separator + tail;
}

function normaliseGrouping(grouping) {
  if (grouping === false) return 'none';
  if (grouping === true || grouping === undefined || grouping === null) return 'pk';
  const aliases = { lakh: 'pk', indian: 'pk', south_asian: 'pk', western: 'international', intl: 'international' };
  const style = aliases[grouping] || grouping;
  if (!GROUPINGS.includes(style)) {
    throw new RangeError(`Unknown grouping "${grouping}". Use "pk", "international" or "none".`);
  }
  return style;
}

/** Resolves digit set and separators shared by every formatter. */
function resolveSymbols(options = {}) {
  const digits = options.digits || 'latin';
  if (!['latin', 'urdu', 'arabic'].includes(digits)) {
    throw new RangeError(`Unknown digit set "${digits}". Use "latin", "urdu" or "arabic".`);
  }
  const eastern = digits === 'urdu' || digits === 'arabic';
  return {
    digits,
    grouping: normaliseGrouping(options.grouping),
    groupSeparator: options.groupSeparator ?? (eastern ? ARABIC_THOUSANDS_SEPARATOR : ','),
    decimalSeparator: options.decimalSeparator ?? (eastern ? ARABIC_DECIMAL_SEPARATOR : '.'),
    minusSign: options.minusSign ?? '-',
  };
}

/**
 * Formats an already rounded decimal. Returns the parts so currency and
 * compact formatting can place their own symbols around the number.
 */
function formatDecimalParts(dec, minFraction, symbols) {
  const frac = dec.frac.padEnd(minFraction, '0');
  let body = groupDigits(dec.int, symbols.grouping, symbols.groupSeparator);
  if (frac) body += symbols.decimalSeparator + frac;
  return { negative: dec.negative, body: convertDigits(body, symbols.digits) };
}

/** Works out the minimum and maximum fraction digits from the options. */
function fractionRange(options, defaultMax = 3) {
  const decimals = checkDigits('decimals', options.decimals);
  let min = checkDigits('minimumFractionDigits', options.minimumFractionDigits);
  let max = checkDigits('maximumFractionDigits', options.maximumFractionDigits);
  if (decimals !== undefined) return { min: decimals, max: decimals };
  if (max === undefined) max = Math.max(defaultMax, min ?? 0);
  if (min === undefined) min = 0;
  if (min > max) throw new RangeError('minimumFractionDigits cannot be larger than maximumFractionDigits');
  return { min, max };
}

function applySign(negative, body, options, symbols, isZero) {
  const display = options.signDisplay || 'auto';
  if (display === 'never') return body;
  if (negative) return symbols.minusSign + body;
  if (display === 'always' || (display === 'exceptZero' && !isZero)) return '+' + body;
  return body;
}

/**
 * Formats a number with lakh and crore grouping by default.
 *
 *   formatNumber(12500000)                      '1,25,00,000'
 *   formatNumber(12500000, { digits: 'urdu' })  '۱٬۲۵٬۰۰٬۰۰۰'
 *   formatNumber(1234.5, { decimals: 2 })       '1,234.50'
 */
function formatNumber(value, options = {}) {
  const symbols = resolveSymbols(options);
  const { min, max } = fractionRange(options);
  const dec = roundDecimal(toDecimal(value), max);
  const { negative, body } = formatDecimalParts(dec, min, symbols);
  const isZero = dec.int === '0' && dec.frac === '';
  return applySign(negative, body, options, symbols, isZero);
}

/**
 * Builds a reusable formatter, like Intl.NumberFormat:
 *   const fmt = createFormatter({ digits: 'urdu' }); fmt(5000)
 */
function createFormatter(options = {}) {
  resolveSymbols(options);
  fractionRange(options);
  const frozen = { ...options };
  return (value) => formatNumber(value, frozen);
}

// ---- src/compact.js ----

// Compact amounts the way they are said in Pakistan: 1.25 lakh, 3 crore,
// 2.5 arab, or in Urdu ۱٫۲۵ لاکھ. International millions and billions are
// available too.


/** Pakistani units, largest first. `power` is the power of ten. */
const PK_UNITS = [
  { name: 'kharab', power: 11, en: 'kharab', short: 'Kharab', ur: 'کھرب' },
  { name: 'arab', power: 9, en: 'arab', short: 'Arab', ur: 'ارب' },
  { name: 'crore', power: 7, en: 'crore', short: 'Cr', ur: 'کروڑ' },
  { name: 'lakh', power: 5, en: 'lakh', short: 'Lac', ur: 'لاکھ' },
  { name: 'thousand', power: 3, en: 'thousand', short: 'K', ur: 'ہزار' },
];

const INTERNATIONAL_UNITS = [
  { name: 'trillion', power: 12, en: 'trillion', short: 'T', ur: 'ٹریلین' },
  { name: 'billion', power: 9, en: 'billion', short: 'B', ur: 'ارب' },
  { name: 'million', power: 6, en: 'million', short: 'M', ur: 'ملین' },
  { name: 'thousand', power: 3, en: 'thousand', short: 'K', ur: 'ہزار' },
];

function checkLang(lang) {
  if (lang !== 'en' && lang !== 'ur') throw new RangeError(`Unknown language "${lang}". Use "en" or "ur".`);
  return lang;
}

/**
 * Splits a value into a rounded number and the unit it is counted in.
 * Returns `{ dec, unit }`; `unit` is null for amounts below the smallest unit.
 */
function compactParts(value, options = {}) {
  const system = options.system || 'pk';
  if (system !== 'pk' && system !== 'international') {
    throw new RangeError(`Unknown system "${system}". Use "pk" or "international".`);
  }
  let units = system === 'pk' ? PK_UNITS : INTERNATIONAL_UNITS;
  if (options.thousands === false) units = units.filter((u) => u.name !== 'thousand');

  const { max } = fractionRange(options, 2);
  const dec = toDecimal(value);
  const length = integerLength(dec);

  let index = units.findIndex((u) => length > u.power);
  if (index === -1) {
    // 999.996 rounds to 1,000, which reads better as 1 thousand.
    const rounded = roundDecimal(dec, max);
    if (integerLength(rounded) <= units[units.length - 1].power) return { dec: rounded, unit: null };
    index = units.length - 1;
  }

  for (;;) {
    const unit = units[index];
    const rounded = roundDecimal(shiftDecimal(dec, unit.power), max);
    const bigger = units[index - 1];
    // 99.999 lakh rounds to 100 lakh, which reads better as 1 crore.
    if (bigger && integerLength(rounded) > bigger.power - unit.power) {
      index -= 1;
      continue;
    }
    return { dec: rounded, unit };
  }
}

/**
 * Formats an amount in lakh, crore, arab and kharab.
 *
 *   formatCompact(125000)                          '1.25 lakh'
 *   formatCompact(30000000, { lang: 'ur' })        '۳ کروڑ'
 *   formatCompact(2500000, { style: 'short' })     '25 Lac'
 *   formatCompact(2500000, { system: 'international' })  '2.5 million'
 */
function formatCompact(value, options = {}) {
  const lang = checkLang(options.lang || 'en');
  const style = options.style || 'long';
  if (style !== 'long' && style !== 'short') throw new RangeError(`Unknown style "${style}". Use "long" or "short".`);

  const symbols = resolveSymbols({ ...options, digits: options.digits || (lang === 'ur' ? 'urdu' : 'latin') });
  const { min } = fractionRange(options, 2);
  const { dec, unit } = compactParts(value, options);
  const { negative, body } = formatDecimalParts(dec, min, symbols);
  const sign = negative ? symbols.minusSign : '';
  if (!unit) return sign + body;

  if (lang === 'ur') return `${sign}${body} ${unit.ur}`;
  if (style === 'short') {
    return unit.short.length === 1 ? `${sign}${body}${unit.short}` : `${sign}${body} ${unit.short}`;
  }
  return `${sign}${body} ${unit.en}`;
}

// ---- src/currency.js ----

// Pakistani rupee (PKR) formatting: Rs 1,25,000 in English, ۱٬۲۵٬۰۰۰ روپے
// in Urdu, with paisa, accounting brackets and compact lakh/crore amounts.


const DISPLAYS = ['symbol', 'code', 'name'];

function currencyLabel(lang, display, amountIsOne) {
  if (display === 'code') return { text: 'PKR', position: 'before' };
  if (lang === 'ur') return { text: amountIsOne ? 'روپیہ' : 'روپے', position: 'after' };
  if (display === 'name') return { text: amountIsOne ? 'rupee' : 'rupees', position: 'after' };
  return { text: 'Rs', position: 'before' };
}

/**
 * Formats a rupee amount.
 *
 *   formatPKR(125000)                       'Rs 1,25,000'
 *   formatPKR(1250.5)                       'Rs 1,250.50'
 *   formatPKR(125000, { lang: 'ur' })       '۱٬۲۵٬۰۰۰ روپے'
 *   formatPKR(12500000, { compact: true })  'Rs 1.25 crore'
 *   formatPKR(-500, { negative: 'parentheses' })  '(Rs 500)'
 *
 * Options: lang ('en' | 'ur'), display ('symbol' | 'code' | 'name'),
 * symbol, symbolPosition ('before' | 'after'), spacing, decimals (default 2),
 * hideZeroDecimals (default true), negative ('minus' | 'parentheses'),
 * compact, plus the digits / grouping / separator options of formatNumber.
 */
function formatPKR(value, options = {}) {
  const lang = options.lang || 'en';
  if (lang !== 'en' && lang !== 'ur') throw new RangeError(`Unknown language "${lang}". Use "en" or "ur".`);
  const display = options.display || 'symbol';
  if (!DISPLAYS.includes(display)) throw new RangeError(`Unknown display "${display}". Use "symbol", "code" or "name".`);
  const negativeStyle = options.negative || 'minus';
  if (negativeStyle !== 'minus' && negativeStyle !== 'parentheses') {
    throw new RangeError(`Unknown negative style "${negativeStyle}". Use "minus" or "parentheses".`);
  }

  const digits = options.digits || (lang === 'ur' ? 'urdu' : 'latin');
  const symbols = resolveSymbols({ ...options, digits });

  let negative;
  let body;
  let isOne;

  if (options.compact) {
    const { dec, unit } = compactParts(value, options);
    isOne = !unit && dec.int === '1' && dec.frac === '';
    const text = formatCompact(value, { ...options, lang, digits, minusSign: '-' });
    negative = text.startsWith('-');
    body = negative ? text.slice(1) : text;
  } else {
    const decimals = checkDigits('decimals', options.decimals) ?? 2;
    const dec = roundDecimal(toDecimal(value), decimals);
    const hideZeros = options.hideZeroDecimals !== false;
    const min = hideZeros && dec.frac === '' ? 0 : decimals;
    ({ negative, body } = formatDecimalParts(dec, min, symbols));
    isOne = dec.int === '1' && dec.frac === '';
  }

  const label = currencyLabel(lang, display, isOne);
  const text = options.symbol ?? label.text;
  const position = options.symbolPosition || label.position;
  const space = options.spacing === false || text === '' ? '' : ' ';

  const amount = text === '' ? body : position === 'after' ? `${body}${space}${text}` : `${text}${space}${body}`;

  if (!negative) return amount;
  return negativeStyle === 'parentheses' ? `(${amount})` : symbols.minusSign + amount;
}

// ---- src/words.js ----

// Numbers to words in English and Urdu with the lakh / crore system:
//   toWords(125000)                 'one lakh twenty-five thousand'
//   toWords(125000, { lang: 'ur' }) 'ایک لاکھ پچیس ہزار'
// and rupee amounts for cheques and invoices:
//   amountToWords(1250.5)           'one thousand two hundred fifty rupees and fifty paisa'


const EN_ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/**
 * Urdu has a separate word for every number from 0 to 99, so they are listed
 * in full rather than built from tens and ones.
 */
const URDU_NUMBERS = [
  'صفر', 'ایک', 'دو', 'تین', 'چار', 'پانچ', 'چھ', 'سات', 'آٹھ', 'نو',
  'دس', 'گیارہ', 'بارہ', 'تیرہ', 'چودہ', 'پندرہ', 'سولہ', 'سترہ', 'اٹھارہ', 'انیس',
  'بیس', 'اکیس', 'بائیس', 'تئیس', 'چوبیس', 'پچیس', 'چھبیس', 'ستائیس', 'اٹھائیس', 'انتیس',
  'تیس', 'اکتیس', 'بتیس', 'تینتیس', 'چونتیس', 'پینتیس', 'چھتیس', 'سینتیس', 'اڑتیس', 'انتالیس',
  'چالیس', 'اکتالیس', 'بیالیس', 'تینتالیس', 'چوالیس', 'پینتالیس', 'چھیالیس', 'سینتالیس', 'اڑتالیس', 'انچاس',
  'پچاس', 'اکاون', 'باون', 'ترپن', 'چون', 'پچپن', 'چھپن', 'ستاون', 'اٹھاون', 'انسٹھ',
  'ساٹھ', 'اکسٹھ', 'باسٹھ', 'ترسٹھ', 'چونسٹھ', 'پینسٹھ', 'چھیاسٹھ', 'سڑسٹھ', 'اڑسٹھ', 'انہتر',
  'ستر', 'اکہتر', 'بہتر', 'تہتر', 'چوہتر', 'پچہتر', 'چھہتر', 'ستتر', 'اٹھہتر', 'اناسی',
  'اسی', 'اکیاسی', 'بیاسی', 'تراسی', 'چوراسی', 'پچاسی', 'چھیاسی', 'ستاسی', 'اٹھاسی', 'نواسی',
  'نوے', 'اکانوے', 'بانوے', 'ترانوے', 'چورانوے', 'پچانوے', 'چھیانوے', 'ستانوے', 'اٹھانوے', 'ننانوے',
];

/** Scale words, largest first. Values are BigInt powers of ten. */
const PK_SCALES = [
  { value: 10n ** 11n, en: 'kharab', ur: 'کھرب' },
  { value: 10n ** 9n, en: 'arab', ur: 'ارب' },
  { value: 10n ** 7n, en: 'crore', ur: 'کروڑ' },
  { value: 10n ** 5n, en: 'lakh', ur: 'لاکھ' },
  { value: 10n ** 3n, en: 'thousand', ur: 'ہزار' },
  { value: 10n ** 2n, en: 'hundred', ur: 'سو' },
];

const INTERNATIONAL_SCALES = [
  { value: 10n ** 12n, en: 'trillion' },
  { value: 10n ** 9n, en: 'billion' },
  { value: 10n ** 6n, en: 'million' },
  { value: 10n ** 3n, en: 'thousand' },
  { value: 10n ** 2n, en: 'hundred' },
];

const WORDS = {
  en: { minus: 'minus', point: 'point', and: 'and' },
  ur: { minus: 'منفی', point: 'اعشاریہ', and: 'اور' },
};

function below100(n, lang, hyphen) {
  if (lang === 'ur') return URDU_NUMBERS[n];
  if (n < 20) return EN_ONES[n];
  const tens = EN_TENS[Math.floor(n / 10)];
  const ones = n % 10;
  return ones ? tens + (hyphen ? '-' : ' ') + EN_ONES[ones] : tens;
}

/** Words for a whole BigInt >= 0, as an array of chunks. */
function integerChunks(n, lang, scales, opts) {
  if (n === 0n) return [below100(0, lang, opts.hyphen)];
  const chunks = [];
  let rest = n;
  for (const scale of scales) {
    if (rest >= scale.value) {
      const count = rest / scale.value;
      rest %= scale.value;
      chunks.push(...integerChunks(count, lang, scales, { ...opts, and: false }), scale[lang]);
    }
  }
  if (rest > 0n) {
    if (opts.and && chunks.length) chunks.push(WORDS[lang].and);
    chunks.push(below100(Number(rest), lang, opts.hyphen));
  }
  return chunks;
}

function applyCase(text, mode) {
  switch (mode || 'lower') {
    case 'lower':
      return text;
    case 'upper':
      return text.toUpperCase();
    case 'sentence':
      return text.charAt(0).toUpperCase() + text.slice(1);
    case 'title':
      return text.replace(/(^|[\s-])([a-z])/g, (m, sep, ch) => sep + ch.toUpperCase())
        .replace(/ And /g, ' and ');
    default:
      throw new RangeError(`Unknown case "${mode}". Use "lower", "upper", "sentence" or "title".`);
  }
}

function resolveWordOptions(options) {
  const lang = options.lang || 'en';
  if (lang !== 'en' && lang !== 'ur') throw new RangeError(`Unknown language "${lang}". Use "en" or "ur".`);
  const system = options.system || 'pk';
  if (system !== 'pk' && system !== 'international') {
    throw new RangeError(`Unknown system "${system}". Use "pk" or "international".`);
  }
  if (lang === 'ur' && system === 'international') {
    throw new RangeError('Urdu words use the lakh and crore system only.');
  }
  return {
    lang,
    scales: system === 'pk' ? PK_SCALES : INTERNATIONAL_SCALES,
    hyphen: options.hyphen !== false,
    and: lang === 'en' && options.and === true,
  };
}

/** Words for the whole part of a decimal; exported for amountToWords. */
function wholeWords(int, opts) {
  return integerChunks(BigInt(int), opts.lang, opts.scales, opts).join(' ');
}

/**
 * Spells out a number.
 *
 * Options: lang ('en' | 'ur'), system ('pk' | 'international', English only),
 * and (true for "one hundred and five"), hyphen (false for "twenty five"),
 * case ('lower' | 'upper' | 'sentence' | 'title', English only),
 * decimals (round to this many fraction digits first).
 *
 * Fractions are read digit by digit: 2.05 is "two point zero five".
 */
function toWords(value, options = {}) {
  const opts = resolveWordOptions(options);
  const dec = roundDecimal(toDecimal(value), options.decimals);
  const words = WORDS[opts.lang];

  let text = wholeWords(dec.int, opts);
  if (dec.frac) {
    const digits = dec.frac.split('').map((d) => below100(Number(d), opts.lang, opts.hyphen));
    text += ` ${words.point} ${digits.join(' ')}`;
  }
  if (dec.negative) text = `${words.minus} ${text}`;
  return opts.lang === 'en' ? applyCase(text, options.case) : text;
}

/**
 * Spells out a rupee amount, rounded to whole paisa.
 *
 *   amountToWords(125000)                       'one lakh twenty-five thousand rupees'
 *   amountToWords(125000.5, { only: true })     '... rupees and fifty paisa only'
 *   amountToWords(5000, { cheque: true })       'Rupees Five Thousand Only'
 *   amountToWords(125000, { lang: 'ur' })       'ایک لاکھ پچیس ہزار روپے'
 *
 * Options: lang, system, and, hyphen, case (see toWords), only (add
 * "only" / "صرف"), cheque (English: "Rupees ... Only" in title case).
 */
function amountToWords(value, options = {}) {
  const opts = resolveWordOptions(options);
  const dec = roundDecimal(toDecimal(value), 2);
  const rupees = BigInt(dec.int);
  const paisa = Number(dec.frac.padEnd(2, '0'));
  const ur = opts.lang === 'ur';
  const parts = [];

  if (options.cheque && !ur) {
    parts.push('rupees', wholeWords(dec.int, opts));
    if (paisa) parts.push('and', wholeWords(String(paisa), { ...opts, and: false }), 'paisa');
    parts.push('only');
  } else {
    if (rupees > 0n || paisa === 0) {
      const one = rupees === 1n;
      parts.push(wholeWords(dec.int, opts), ur ? (one ? 'روپیہ' : 'روپے') : one ? 'rupee' : 'rupees');
    }
    if (paisa) {
      if (parts.length) parts.push(WORDS[opts.lang].and);
      const paisaWords = wholeWords(String(paisa), { ...opts, and: false });
      parts.push(paisaWords, ur ? (paisa === 1 ? 'پیسہ' : 'پیسے') : 'paisa');
    }
    if (options.only || options.cheque) parts.push(ur ? 'صرف' : 'only');
  }

  let text = parts.join(' ');
  if (dec.negative) text = `${WORDS[opts.lang].minus} ${text}`;
  if (ur) return text;
  return applyCase(text, options.case || (options.cheque ? 'title' : 'lower'));
}

// ---- src/parse.js ----

// Reading formatted numbers and number words back into values:
//   parseNumber('Rs 1,25,000')        125000
//   parseNumber('۱٬۲۵٬۰۰۰ روپے')      125000
//   parseNumber('1.5 crore')          15000000
//   parseWords('ایک لاکھ پچیس ہزار')   125000


/** Unit words accepted after a number, mapped to their power of ten. */
const UNIT_POWERS = {
  k: 3, thousand: 3, thousands: 3, hazar: 3, hazaar: 3, 'ہزار': 3,
  lakh: 5, lakhs: 5, lac: 5, lacs: 5, 'لاکھ': 5,
  cr: 7, crore: 7, crores: 7, karor: 7, 'کروڑ': 7,
  arab: 9, arabs: 9, 'ارب': 9,
  kharab: 11, kharabs: 11, 'کھرب': 11,
  m: 6, mn: 6, million: 6, millions: 6, 'ملین': 6,
  b: 9, bn: 9, billion: 9, billions: 9,
  t: 12, tn: 12, trillion: 12, trillions: 12, 'ٹریلین': 12,
};

// Looks up own keys only: with `in`, words such as "constructor" are found on
// every object.
const has = (table, word) => Object.prototype.hasOwnProperty.call(table, word);

const CURRENCY = /(?<![a-z])(?:pkr|rs\.?|rupees?)(?![a-z])|₨|روپے|روپیہ|روپئے/gu;

// Invisible direction marks, embeddings and isolates. Text copied from
// right-to-left pages (and Intl output for some locales) carries them.
const BIDI_CONTROLS = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/** Converts the parsed decimal to the requested type. */
function output(dec, as) {
  switch (as || 'number') {
    case 'number':
      return Number(decimalToString(dec));
    case 'string':
      return decimalToString(dec);
    case 'bigint':
      if (dec.frac) throw new RangeError(`${decimalToString(dec)} is not a whole number, so it cannot be a BigInt`);
      return BigInt(decimalToString(dec));
    default:
      throw new RangeError(`Unknown output type "${as}". Use "number", "string" or "bigint".`);
  }
}

function invalid(as) {
  if (as === 'string' || as === 'bigint') return null;
  return NaN;
}

/**
 * Parses a formatted number, rupee amount or compact amount.
 *
 * Understands Latin, Urdu and Arabic-Indic digits; `,` `٬` and spaces as
 * group separators; `.` and `٫` as the decimal point; Rs, PKR, ₨, روپے and
 * a trailing /- ; leading + or -, a Unicode minus, or (brackets) for negative;
 * and units such as K, lakh, lac, crore, cr, arab, kharab, million, ہزار,
 * لاکھ, کروڑ, ارب, کھرب.
 *
 * Returns NaN (or null when `as` is 'string' or 'bigint') if the text is not
 * a number. Options: as ('number' | 'string' | 'bigint').
 */
function parseNumber(input, options = {}) {
  const as = options.as;
  if (typeof input === 'number') return output(toDecimal(input), as);
  if (typeof input === 'bigint') return output(toDecimal(input), as);
  if (typeof input !== 'string') return invalid(as);

  let text = toLatinDigits(input).replace(BIDI_CONTROLS, '').normalize('NFC').trim().toLowerCase();
  let negative = false;

  if (/^\(.*\)$/.test(text)) {
    negative = true;
    text = text.slice(1, -1).trim();
  }
  text = text.replace(CURRENCY, ' ').replace(/\bonly\b|صرف/g, ' ').trim().replace(/\s*\/-$/, '');

  const sign = /^([+\-−])\s*/.exec(text);
  if (sign) {
    if (sign[1] !== '+') negative = !negative;
    text = text.slice(sign[0].length);
  }

  let power = 0;
  const unitMatch = /^(.*?)\s*([a-z]+|[؀-ۿ]+)$/u.exec(text);
  if (unitMatch && unitMatch[1] && /\d$/.test(unitMatch[1])) {
    const unit = unitMatch[2];
    if (!has(UNIT_POWERS, unit)) return invalid(as);
    power = UNIT_POWERS[unit];
    text = unitMatch[1];
  }

  // Group separators: commas, Arabic thousands separators and spaces between digits.
  text = text.replace(/(\d)[,\s   ']+(?=\d)/g, '$1');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(text)) return invalid(as);

  let dec = toDecimal(text);
  if (power) dec = shiftDecimal(dec, -power);
  if (negative && (/[1-9]/.test(dec.int) || /[1-9]/.test(dec.frac))) dec = { ...dec, negative: true };
  return output(dec, as);
}

// ---- words ----

const EN_VALUES = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40,
  fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

const SCALE_VALUES = {
  hundred: 2n, 'سو': 2n,
  thousand: 3n, 'ہزار': 3n,
  lakh: 5n, lac: 5n, 'لاکھ': 5n,
  crore: 7n, 'کروڑ': 7n,
  arab: 9n, 'ارب': 9n,
  kharab: 11n, 'کھرب': 11n,
  million: 6n,
  billion: 9n,
  trillion: 12n,
};

const IGNORED = new Set(['and', 'only', 'اور', 'صرف']);
const MINUS = new Set(['minus', 'negative', 'منفی']);
const POINT = new Set(['point', 'اعشاریہ']);
const RUPEES = new Set(['rupee', 'rupees', 'روپے', 'روپیہ', 'روپئے']);
const PAISA = new Set(['paisa', 'paise', 'پیسے', 'پیسہ']);

function unitValue(word) {
  if (has(EN_VALUES, word)) return EN_VALUES[word];
  const ur = URDU_NUMBERS.indexOf(word);
  return ur === -1 ? undefined : ur;
}

/** Turns a list of number and scale tokens into a BigInt, splitting on the biggest scale. */
function combine(tokens) {
  if (!tokens.length) return null;
  let at = -1;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].scale !== undefined && (at === -1 || tokens[i].scale >= tokens[at].scale)) at = i;
  }
  if (at === -1) {
    // Plain numbers: one word ("forty", "پچیس") or tens then ones ("forty two").
    if (tokens.length === 1) return BigInt(tokens[0].value);
    const [tens, ones] = tokens;
    if (tokens.length === 2 && tens.value >= 20 && tens.value % 10 === 0 && ones.value >= 1 && ones.value <= 9) {
      return BigInt(tens.value + ones.value);
    }
    return undefined;
  }
  // "one lakh two lakh" is not a number. Only the top scale may repeat, as in
  // "one kharab kharab" for amounts too big for any other word.
  const top = tokens[at].scale >= 11n;
  if (!top && tokens.slice(0, at).some((t) => t.scale === tokens[at].scale)) return undefined;
  const left = at === 0 ? 1n : combine(tokens.slice(0, at));
  const right = at === tokens.length - 1 ? 0n : combine(tokens.slice(at + 1));
  if (left === undefined || right === undefined) return undefined;
  const scale = 10n ** tokens[at].scale;
  // The part after a scale must be smaller than it: "one lakh two lakh" is not a number.
  if (right >= scale) return undefined;
  return left * scale + right;
}

function tokenise(words) {
  const tokens = [];
  for (const word of words) {
    if (has(SCALE_VALUES, word)) tokens.push({ scale: SCALE_VALUES[word] });
    else {
      const value = unitValue(word);
      if (value === undefined) return undefined;
      tokens.push({ value });
    }
  }
  return tokens;
}

function wordsToInteger(words) {
  const tokens = tokenise(words);
  return tokens === undefined ? undefined : combine(tokens);
}

/**
 * Parses number words in English or Urdu back to a number. Accepts the lakh /
 * crore and the million / billion systems, "and", hyphens, "minus",
 * "point" followed by digits, and rupee amounts with paisa.
 *
 *   parseWords('one lakh twenty-five thousand')          125000
 *   parseWords('ایک لاکھ پچیس ہزار')                      125000
 *   parseWords('two point five')                         2.5
 *   parseWords('Rupees five hundred and fifty paisa only') 500.5
 *
 * Returns NaN (or null when `as` is 'string' or 'bigint') if the text cannot
 * be read. Options: as ('number' | 'string' | 'bigint').
 */
function parseWords(input, options = {}) {
  const as = options.as;
  if (typeof input !== 'string') return invalid(as);
  const words = input.replace(BIDI_CONTROLS, '').normalize('NFC').toLowerCase().replace(/[-,.]/g, ' ').split(/\s+/).filter(Boolean);

  let negative = false;
  const whole = [];
  const fraction = [];
  let paisa = null;
  let target = whole;
  let seenPoint = false;
  let rupeesFirst = false;
  let lastAnd = -1;

  for (const word of words) {
    if (IGNORED.has(word)) {
      if ((word === 'and' || word === 'اور') && target === whole) lastAnd = whole.length;
      continue;
    }
    if (MINUS.has(word)) {
      if (negative || whole.length || fraction.length) return invalid(as);
      negative = true;
    } else if (POINT.has(word)) {
      if (seenPoint || paisa) return invalid(as);
      seenPoint = true;
      target = fraction;
    } else if (RUPEES.has(word)) {
      if (paisa || rupeesFirst) return invalid(as);
      if (!whole.length && !seenPoint) {
        // Cheque style: "Rupees five hundred only".
        rupeesFirst = true;
      } else {
        paisa = [];
        target = paisa;
      }
    } else if (PAISA.has(word)) {
      if (target === null || seenPoint) return invalid(as);
      if (!paisa) {
        // "fifty paisa", or "Rupees five hundred and fifty paisa": the paisa
        // are the words after the last "and" when the amount started with Rupees.
        paisa = rupeesFirst && lastAnd > 0 ? whole.splice(lastAnd) : whole.splice(0);
      }
      target = null;
    } else {
      if (target === null) return invalid(as);
      target.push(word);
    }
  }

  if (!whole.length && !(paisa && paisa.length)) return invalid(as);

  const rupees = whole.length ? wordsToInteger(whole) : 0n;
  if (rupees === undefined || rupees === null) return invalid(as);

  let frac = '';
  if (seenPoint) {
    for (const word of fraction) {
      const d = unitValue(word);
      if (d === undefined || d > 9) return invalid(as);
      frac += d;
    }
    if (!frac) return invalid(as);
  }
  if (paisa && paisa.length) {
    if (seenPoint) return invalid(as);
    const p = wordsToInteger(paisa);
    if (p === undefined || p === null || p > 99n) return invalid(as);
    frac = String(p).padStart(2, '0');
  }

  const dec = toDecimal(`${negative ? '-' : ''}${rupees}${frac ? '.' + frac : ''}`);
  return output(dec, as);
}

// ---- src/index.js ----

// urdu-number-format: Pakistani number formatting, Urdu digits, number words
// in English and Urdu, PKR amounts and parsing. No dependencies.


const VERSION = '1.0.4';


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

urduNumberFormat.default = urduNumberFormat;
return urduNumberFormat;
});
