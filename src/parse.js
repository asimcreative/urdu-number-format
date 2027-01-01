// Reading formatted numbers and number words back into values:
//   parseNumber('Rs 1,25,000')        125000
//   parseNumber('۱٬۲۵٬۰۰۰ روپے')      125000
//   parseNumber('1.5 crore')          15000000
//   parseWords('ایک لاکھ پچیس ہزار')   125000

import { toLatinDigits } from './digits.js';
import { toDecimal, shiftDecimal, decimalToString } from './decimal.js';
import { URDU_NUMBERS } from './words.js';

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
export function parseNumber(input, options = {}) {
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
export function parseWords(input, options = {}) {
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
