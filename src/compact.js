// Compact amounts the way they are said in Pakistan: 1.25 lakh, 3 crore,
// 2.5 arab, or in Urdu ۱٫۲۵ لاکھ. International millions and billions are
// available too.

import { toDecimal, roundDecimal, shiftDecimal, integerLength } from './decimal.js';
import { resolveSymbols, formatDecimalParts, fractionRange } from './format.js';

/** Pakistani units, largest first. `power` is the power of ten. */
export const PK_UNITS = [
  { name: 'kharab', power: 11, en: 'kharab', short: 'Kharab', ur: 'کھرب' },
  { name: 'arab', power: 9, en: 'arab', short: 'Arab', ur: 'ارب' },
  { name: 'crore', power: 7, en: 'crore', short: 'Cr', ur: 'کروڑ' },
  { name: 'lakh', power: 5, en: 'lakh', short: 'Lac', ur: 'لاکھ' },
  { name: 'thousand', power: 3, en: 'thousand', short: 'K', ur: 'ہزار' },
];

export const INTERNATIONAL_UNITS = [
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
export function compactParts(value, options = {}) {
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
export function formatCompact(value, options = {}) {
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
