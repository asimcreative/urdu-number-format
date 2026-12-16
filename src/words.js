// Numbers to words in English and Urdu with the lakh / crore system:
//   toWords(125000)                 'one lakh twenty-five thousand'
//   toWords(125000, { lang: 'ur' }) 'ایک لاکھ پچیس ہزار'
// and rupee amounts for cheques and invoices:
//   amountToWords(1250.5)           'one thousand two hundred fifty rupees and fifty paisa'

import { toDecimal, roundDecimal } from './decimal.js';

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
export const URDU_NUMBERS = [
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
export const PK_SCALES = [
  { value: 10n ** 11n, en: 'kharab', ur: 'کھرب' },
  { value: 10n ** 9n, en: 'arab', ur: 'ارب' },
  { value: 10n ** 7n, en: 'crore', ur: 'کروڑ' },
  { value: 10n ** 5n, en: 'lakh', ur: 'لاکھ' },
  { value: 10n ** 3n, en: 'thousand', ur: 'ہزار' },
  { value: 10n ** 2n, en: 'hundred', ur: 'سو' },
];

export const INTERNATIONAL_SCALES = [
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
export function toWords(value, options = {}) {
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
export function amountToWords(value, options = {}) {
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
