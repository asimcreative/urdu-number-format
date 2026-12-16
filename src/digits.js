// Digit conversion between Latin (0-9), Urdu / Persian style Eastern Arabic
// digits (۰-۹, U+06F0 to U+06F9) and Arabic-Indic digits (٠-٩, U+0660 to
// U+0669). Urdu text uses the ۰-۹ set; the ٠-٩ set is accepted on input
// because keyboards and copied text often mix the two.

export const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Arabic thousands separator (U+066C) and decimal separator (U+066B). */
export const ARABIC_THOUSANDS_SEPARATOR = '٬';
export const ARABIC_DECIMAL_SEPARATOR = '٫';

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
export function convertDigits(value, to = 'urdu') {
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
export function toUrduDigits(value) {
  return convertDigits(value, 'urdu');
}

/** `toArabicDigits(2026)` gives `'٢٠٢٦'`. */
export function toArabicDigits(value) {
  return convertDigits(value, 'arabic');
}

/**
 * Turns Urdu and Arabic-Indic digits back into 0-9, and the Arabic
 * thousands and decimal separators into `,` and `.`.
 */
export function toLatinDigits(value) {
  return convertDigits(value, 'latin')
    .replace(/٬/g, ',')
    .replace(/٫/g, '.');
}

/** True when the text contains at least one Urdu or Arabic-Indic digit. */
export function hasEasternDigits(value) {
  return /[۰-۹٠-٩]/.test(String(value));
}
