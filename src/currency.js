// Pakistani rupee (PKR) formatting: Rs 1,25,000 in English, ۱٬۲۵٬۰۰۰ روپے
// in Urdu, with paisa, accounting brackets and compact lakh/crore amounts.

import { toDecimal, roundDecimal, checkDigits } from './decimal.js';
import { resolveSymbols, formatDecimalParts } from './format.js';
import { formatCompact, compactParts } from './compact.js';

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
export function formatPKR(value, options = {}) {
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
