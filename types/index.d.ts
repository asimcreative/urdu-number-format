// Type definitions for @asimcreative/urdu-number-format 1.0

/** A value that can be formatted: a finite number, a BigInt or a numeric string. */
export type NumericInput = number | bigint | string;

/** Digit set used in the output. */
export type DigitSet = 'latin' | 'urdu' | 'arabic';

/** Digit grouping: lakh/crore (12,34,567), international (1,234,567) or none. */
export type Grouping = 'pk' | 'lakh' | 'indian' | 'international' | 'western' | 'intl' | 'none' | boolean;

export type Lang = 'en' | 'ur';

export interface FormatOptions {
  /** Output digits. Default 'latin'. */
  digits?: DigitSet;
  /** Default 'pk' (lakh and crore). */
  grouping?: Grouping;
  /** Fixed number of fraction digits (sets both minimum and maximum). */
  decimals?: number;
  /** Default 0. */
  minimumFractionDigits?: number;
  /** Default 3. */
  maximumFractionDigits?: number;
  /** Default ',' for Latin digits and '٬' for Urdu / Arabic digits. */
  groupSeparator?: string;
  /** Default '.' for Latin digits and '٫' for Urdu / Arabic digits. */
  decimalSeparator?: string;
  /** Default '-'. */
  minusSign?: string;
  /** Default 'auto'. */
  signDisplay?: 'auto' | 'always' | 'exceptZero' | 'never';
}

export interface CompactOptions extends Omit<FormatOptions, 'signDisplay'> {
  /** 'en' (default) or 'ur'. Urdu uses Urdu digits unless `digits` is set. */
  lang?: Lang;
  /** 'long' (1.25 lakh, default) or 'short' (1.25 Lac, 25K). English only. */
  style?: 'long' | 'short';
  /** 'pk' (thousand, lakh, crore, arab, kharab; default) or 'international' (thousand, million, billion, trillion). */
  system?: 'pk' | 'international';
  /** Set to false to keep amounts below one lakh as plain numbers. Default true. */
  thousands?: boolean;
}

export interface PKROptions extends Omit<CompactOptions, 'signDisplay'> {
  /** 'symbol' (Rs, default), 'code' (PKR) or 'name' (rupees / روپے). */
  display?: 'symbol' | 'code' | 'name';
  /** Replace the currency text, e.g. 'Rs.', '₨' or ''. */
  symbol?: string;
  /** Where the currency text goes. English defaults to before, Urdu to after. */
  symbolPosition?: 'before' | 'after';
  /** Space between the amount and the currency text. Default true. */
  spacing?: boolean;
  /** Paisa digits. Default 2. */
  decimals?: number;
  /** Drop .00 from whole amounts. Default true. */
  hideZeroDecimals?: boolean;
  /** '-Rs 500' (default) or '(Rs 500)'. */
  negative?: 'minus' | 'parentheses';
  /** Use lakh / crore units: 'Rs 1.25 crore'. */
  compact?: boolean;
}

export interface WordsOptions {
  /** 'en' (default) or 'ur'. */
  lang?: Lang;
  /** 'pk' (lakh and crore, default) or 'international' (million, billion; English only). */
  system?: 'pk' | 'international';
  /** Add "and" before the last part: "one hundred and five". English only. */
  and?: boolean;
  /** Hyphenate tens and ones: "twenty-five". Default true. */
  hyphen?: boolean;
  /** Letter case for English. Default 'lower'. */
  case?: 'lower' | 'upper' | 'sentence' | 'title';
  /** Round to this many fraction digits before spelling out. */
  decimals?: number;
}

export interface AmountWordsOptions extends Omit<WordsOptions, 'decimals'> {
  /** Add "only" (English) or "صرف" (Urdu). */
  only?: boolean;
  /** English cheque style: "Rupees One Thousand Only" in title case. */
  cheque?: boolean;
}

export interface ParseOptions<T extends 'number' | 'string' | 'bigint' = 'number'> {
  /** Output type. 'string' and 'bigint' keep every digit and return null on failure. */
  as?: T;
}

export const VERSION: string;
/** '۰۱۲۳۴۵۶۷۸۹' */
export const URDU_DIGITS: string;
/** '٠١٢٣٤٥٦٧٨٩' */
export const ARABIC_DIGITS: string;
/** Urdu words for 0 to 99, in order. */
export const URDU_NUMBERS: readonly string[];

/** Replaces every digit (from any of the three sets) with the same digit from `to`. Default 'urdu'. */
export function convertDigits(value: unknown, to?: DigitSet): string;
/** `toUrduDigits(2026)` gives '۲۰۲۶'. */
export function toUrduDigits(value: unknown): string;
/** `toArabicDigits(2026)` gives '٢٠٢٦'. */
export function toArabicDigits(value: unknown): string;
/** Converts Urdu and Arabic-Indic digits and separators to 0-9, ',' and '.'. */
export function toLatinDigits(value: unknown): string;
/** True when the text has an Urdu or Arabic-Indic digit. */
export function hasEasternDigits(value: unknown): boolean;

/** Adds separators to a string of digits: groupDigits('1234567') gives '12,34,567'. */
export function groupDigits(digits: string | number | bigint, grouping?: Grouping, separator?: string): string;
/** formatNumber(12500000) gives '1,25,00,000'. */
export function formatNumber(value: NumericInput, options?: FormatOptions): string;
/** A reusable formatter with fixed options. */
export function createFormatter(options?: FormatOptions): (value: NumericInput) => string;
/** formatCompact(125000) gives '1.25 lakh'. */
export function formatCompact(value: NumericInput, options?: CompactOptions): string;
/** formatPKR(125000) gives 'Rs 1,25,000'. */
export function formatPKR(value: NumericInput, options?: PKROptions): string;
/** toWords(125000, { lang: 'ur' }) gives 'ایک لاکھ پچیس ہزار'. */
export function toWords(value: NumericInput, options?: WordsOptions): string;
/** amountToWords(1250.5) gives 'one thousand two hundred fifty rupees and fifty paisa'. */
export function amountToWords(value: NumericInput, options?: AmountWordsOptions): string;

/** Parses '1,25,000', '۱٬۲۵٬۰۰۰ روپے', 'Rs 1.5 crore' and similar. Returns NaN when it cannot. */
export function parseNumber(input: unknown, options?: ParseOptions<'number'>): number;
export function parseNumber(input: unknown, options: ParseOptions<'string'>): string | null;
export function parseNumber(input: unknown, options: ParseOptions<'bigint'>): bigint | null;

/** Parses English or Urdu number words. Returns NaN when it cannot. */
export function parseWords(input: unknown, options?: ParseOptions<'number'>): number;
export function parseWords(input: unknown, options: ParseOptions<'string'>): string | null;
export function parseWords(input: unknown, options: ParseOptions<'bigint'>): bigint | null;

declare const urduNumberFormat: {
  VERSION: typeof VERSION;
  URDU_DIGITS: typeof URDU_DIGITS;
  ARABIC_DIGITS: typeof ARABIC_DIGITS;
  URDU_NUMBERS: typeof URDU_NUMBERS;
  convertDigits: typeof convertDigits;
  toUrduDigits: typeof toUrduDigits;
  toArabicDigits: typeof toArabicDigits;
  toLatinDigits: typeof toLatinDigits;
  hasEasternDigits: typeof hasEasternDigits;
  groupDigits: typeof groupDigits;
  formatNumber: typeof formatNumber;
  createFormatter: typeof createFormatter;
  formatCompact: typeof formatCompact;
  formatPKR: typeof formatPKR;
  toWords: typeof toWords;
  amountToWords: typeof amountToWords;
  parseNumber: typeof parseNumber;
  parseWords: typeof parseWords;
};

export default urduNumberFormat;
