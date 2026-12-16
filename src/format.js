// Number formatting with Pakistani (lakh / crore) or international digit
// grouping, a choice of digit set and exact rounding.

import {
  convertDigits,
  ARABIC_THOUSANDS_SEPARATOR,
  ARABIC_DECIMAL_SEPARATOR,
} from './digits.js';
import { toDecimal, roundDecimal, checkDigits } from './decimal.js';

const GROUPINGS = ['pk', 'international', 'none'];

/**
 * Inserts separators into a string of digits.
 *   'pk'            12,34,56,789  (last three, then pairs: lakh and crore)
 *   'international' 123,456,789
 *   'none'          123456789
 */
export function groupDigits(digits, grouping = 'pk', separator = ',') {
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
export function resolveSymbols(options = {}) {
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
export function formatDecimalParts(dec, minFraction, symbols) {
  const frac = dec.frac.padEnd(minFraction, '0');
  let body = groupDigits(dec.int, symbols.grouping, symbols.groupSeparator);
  if (frac) body += symbols.decimalSeparator + frac;
  return { negative: dec.negative, body: convertDigits(body, symbols.digits) };
}

/** Works out the minimum and maximum fraction digits from the options. */
export function fractionRange(options, defaultMax = 3) {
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
export function formatNumber(value, options = {}) {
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
export function createFormatter(options = {}) {
  resolveSymbols(options);
  fractionRange(options);
  const frozen = { ...options };
  return (value) => formatNumber(value, frozen);
}
