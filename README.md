# Urdu Number Format: number to words in Urdu and English, lakh and crore formatting in JavaScript

Urdu Number Format is a free, open-source JavaScript library and online converter for developers in Pakistan that formats numbers the Pakistani way: lakh and crore digit grouping (1,00,00,000), Urdu digits (۰۱۲۳۴۵۶۷۸۹), number to words in English and Urdu (ایک لاکھ پچیس ہزار), PKR rupee amounts, cheque text and compact lakh/crore amounts, plus parsing all of it back to numbers. It is built by [Muhammad Asim Saleem](https://www.asimsaleem.dev), has no dependencies, stays exact with big amounts and includes TypeScript types.

[![CI](https://github.com/asimcreative/urdu-number-format/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/urdu-number-format/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/@asimcreative/urdu-number-format.svg)](https://www.npmjs.com/package/@asimcreative/urdu-number-format) [![dependencies](https://img.shields.io/badge/dependencies-0-0a7f5a.svg)](package.json) [![types](https://img.shields.io/badge/types-included-3178c6.svg)](types/index.d.ts) [![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Live converter:** https://asimcreative.github.io/urdu-number-format/ · **Install:** `npm install @asimcreative/urdu-number-format`

[![Number to words converter: 12500000 shown as 1,25,00,000, in Urdu digits, as 1.25 crore, as Rs 1,25,00,000 and in English and Urdu words](docs/screenshot.webp)](https://asimcreative.github.io/urdu-number-format/)

```js
import { formatNumber, formatPKR, toWords, parseNumber } from '@asimcreative/urdu-number-format';

formatNumber(12500000);                     // '1,25,00,000'
formatNumber(12500000, { digits: 'urdu' }); // '۱٬۲۵٬۰۰٬۰۰۰'
formatPKR(125000);                          // 'Rs 1,25,000'
toWords(125000, { lang: 'ur' });            // 'ایک لاکھ پچیس ہزار'
parseNumber('۱٬۲۵٬۰۰۰ روپے');               // 125000
```

## Features

- **Lakh and crore grouping**: `12,34,56,789`, or international `123,456,789`, or none
- **Urdu digits** `۰-۹` with the Arabic separators `٬` and `٫`, Arabic-Indic `٠-٩` too, and conversion back to `0-9`
- **Number to words** in English (`one lakh twenty-five thousand`) and Urdu (`ایک لاکھ پچیس ہزار`), with all 100 irregular Urdu words for 0 to 99
- **Rupee amounts**: `Rs 1,25,000`, `PKR 5,000`, `۱٬۲۵٬۰۰۰ روپے`, paisa, accounting brackets
- **Cheque and invoice words**: `Rupees One Lakh Twenty-Five Thousand Only`, `پانچ ہزار روپے صرف`
- **Compact amounts**: `1.25 lakh`, `3 crore`, `4.5 arab`, `25 Lac`, `۱٫۲۵ کروڑ`, or million and billion
- **Parsing**: reads `Rs 1,25,000`, `۱٬۲۵٬۰۰۰`, `(Rs 500)`, `1.5 crore`, `25K` and number words in English or Urdu back into numbers
- **Exact**: rounding and grouping work on digit strings, so `1.005` rounds to `1.01` and 25 digit amounts passed as strings or BigInt keep every digit
- Works in browsers and Node.js 18+; ESM, UMD (CommonJS, AMD, global) and TypeScript declarations; zero dependencies

## Install

```bash
npm install @asimcreative/urdu-number-format
```

```js
import { formatNumber, toWords } from '@asimcreative/urdu-number-format';
// or
const { formatNumber, toWords } = require('@asimcreative/urdu-number-format');
```

### Script tag

```html
<script src="https://cdn.jsdelivr.net/gh/asimcreative/urdu-number-format@v1.0.4/dist/urdu-number-format.umd.js"></script>
<script>
  urduNumberFormat.formatPKR(125000); // 'Rs 1,25,000'
</script>
```

Or as a module: `import { formatNumber } from './dist/urdu-number-format.mjs';`

## Usage

Every formatter accepts a finite number, a BigInt or a numeric string (Urdu digits are fine in strings). Invalid input throws a `TypeError`; invalid options throw a `RangeError`.

### formatNumber(value, options)

```js
formatNumber(1234567);                               // '12,34,567'
formatNumber(1234567, { grouping: 'international' }); // '1,234,567'
formatNumber(1234.5, { decimals: 2 });               // '1,234.50'
formatNumber(1 / 3);                                 // '0.333'
formatNumber(1234.5, { digits: 'urdu' });            // '۱٬۲۳۴٫۵'
formatNumber(125000, { digits: 'urdu', groupSeparator: ',' }); // '۱,۲۵,۰۰۰'
formatNumber('123456789012345678901234');            // '1,23,45,67,89,01,23,45,67,89,01,234'
formatNumber(5, { signDisplay: 'always' });          // '+5'
```

| Option | Default | Values |
| --- | --- | --- |
| `digits` | `'latin'` | `'latin'`, `'urdu'` (۰۱۲), `'arabic'` (٠١٢) |
| `grouping` | `'pk'` | `'pk'` (lakh/crore), `'international'`, `'none'` |
| `decimals` | | fixed fraction digits (sets min and max) |
| `minimumFractionDigits` | `0` | |
| `maximumFractionDigits` | `3` | |
| `groupSeparator` | `,` or `٬` | `٬` when digits are Urdu or Arabic |
| `decimalSeparator` | `.` or `٫` | `٫` when digits are Urdu or Arabic |
| `minusSign` | `-` | e.g. `'−'` |
| `signDisplay` | `'auto'` | `'auto'`, `'always'`, `'exceptZero'`, `'never'` |

`createFormatter(options)` returns a function with the options fixed, like `Intl.NumberFormat`:

```js
const urdu = createFormatter({ digits: 'urdu', decimals: 2 });
urdu(99.5); // '۹۹٫۵۰'
```

### formatPKR(value, options)

```js
formatPKR(125000);                               // 'Rs 1,25,000'
formatPKR(1250.5);                               // 'Rs 1,250.50'
formatPKR(1250, { hideZeroDecimals: false });    // 'Rs 1,250.00'
formatPKR(5000, { display: 'code' });            // 'PKR 5,000'
formatPKR(5000, { display: 'name' });            // '5,000 rupees'
formatPKR(5000, { symbol: 'Rs.' });              // 'Rs. 5,000'
formatPKR(5000, { symbol: '/-', symbolPosition: 'after', spacing: false }); // '5,000/-'
formatPKR(-500, { negative: 'parentheses' });    // '(Rs 500)'
formatPKR(125000, { lang: 'ur' });               // '۱٬۲۵٬۰۰۰ روپے'
formatPKR(12500000, { compact: true });          // 'Rs 1.25 crore'
formatPKR(12500000, { compact: true, lang: 'ur' }); // '۱٫۲۵ کروڑ روپے'
```

Options: `lang` (`'en'` or `'ur'`), `display` (`'symbol'`, `'code'`, `'name'`), `symbol`, `symbolPosition`, `spacing`, `decimals` (default 2), `hideZeroDecimals` (default `true`: whole amounts show no `.00`), `negative` (`'minus'` or `'parentheses'`), `compact`, and the `digits`, `grouping` and separator options of `formatNumber`. Urdu output uses Urdu digits unless you pass `digits: 'latin'`.

### formatCompact(value, options)

```js
formatCompact(25000);                       // '25 thousand'
formatCompact(125000);                      // '1.25 lakh'
formatCompact(30000000);                    // '3 crore'
formatCompact(4.5e9);                       // '4.5 arab'
formatCompact(7e11);                        // '7 kharab'
formatCompact(2500000, { style: 'short' }); // '25 Lac'
formatCompact(12000000, { style: 'short' });// '1.2 Cr'
formatCompact(125000, { lang: 'ur' });      // '۱٫۲۵ لاکھ'
formatCompact(9999999);                     // '1 crore' (not '100 lakh')
formatCompact(85000, { thousands: false }); // '85,000'
formatCompact(2500000, { system: 'international' }); // '2.5 million'
```

Options: `lang`, `style` (`'long'` or `'short'`), `system` (`'pk'` or `'international'`), `thousands`, `decimals` / `maximumFractionDigits` (default 2), `digits`.

### toWords(value, options)

```js
toWords(125000);                       // 'one lakh twenty-five thousand'
toWords(12345678);                     // 'one crore twenty-three lakh forty-five thousand six hundred seventy-eight'
toWords(105, { and: true });           // 'one hundred and five'
toWords(25, { hyphen: false });        // 'twenty five'
toWords(125, { case: 'title' });       // 'One Hundred Twenty-Five'
toWords(2500000000, { system: 'international' }); // 'two billion five hundred million'
toWords(2.05);                         // 'two point zero five'
toWords(-42);                          // 'minus forty-two'

toWords(125000, { lang: 'ur' });       // 'ایک لاکھ پچیس ہزار'
toWords(1947, { lang: 'ur' });         // 'ایک ہزار نو سو سینتالیس'
toWords(35000000, { lang: 'ur' });     // 'تین کروڑ پچاس لاکھ'
toWords(12.5, { lang: 'ur' });         // 'بارہ اعشاریہ پانچ'
```

Options: `lang`, `system` (English only), `and`, `hyphen`, `case` (`'lower'`, `'upper'`, `'sentence'`, `'title'`; English only), `decimals` (round first). Scales are hundred, thousand, lakh, crore, arab and kharab (سو، ہزار، لاکھ، کروڑ، ارب، کھرب); amounts beyond that count in kharab.

### amountToWords(value, options)

Rupees and paisa, rounded to whole paisa. Good for invoices, receipts and cheques.

```js
amountToWords(125000);                     // 'one lakh twenty-five thousand rupees'
amountToWords(1250.5);                     // 'one thousand two hundred fifty rupees and fifty paisa'
amountToWords(0.75);                       // 'seventy-five paisa'
amountToWords(500, { only: true });        // 'five hundred rupees only'
amountToWords(125000, { cheque: true });   // 'Rupees One Lakh Twenty-Five Thousand Only'
amountToWords(1250.5, { lang: 'ur' });     // 'ایک ہزار دو سو پچاس روپے اور پچاس پیسے'
amountToWords(5000, { lang: 'ur', only: true }); // 'پانچ ہزار روپے صرف'
```

### parseNumber(text, options)

```js
parseNumber('1,25,000');          // 125000
parseNumber('۱٬۲۳۴٫۵۰');          // 1234.5
parseNumber('Rs. 1,250.50');      // 1250.5
parseNumber('5,000/-');           // 5000
parseNumber('(Rs 500)');          // -500
parseNumber('1.25 lakh');         // 125000
parseNumber('۳ کروڑ');            // 30000000
parseNumber('25K');               // 25000
parseNumber('not a number');      // NaN
parseNumber('1,23,45,67,89,01,23,45,67,890', { as: 'bigint' }); // 12345678901234567890n
parseNumber('0.1 lakh', { as: 'string' });                      // '10000'
```

Commas, `٬` and spaces between digits are treated as group separators, so `1,5` reads as 15. Invisible right-to-left and left-to-right marks, which often come along with copied Urdu text, are ignored. With `as: 'string'` or `'bigint'` the result is exact and failures return `null`.

### parseWords(text, options)

```js
parseWords('one lakh twenty-five thousand');           // 125000
parseWords('two billion five hundred million');        // 2500000000
parseWords('ایک لاکھ پچیس ہزار');                       // 125000
parseWords('منفی سات');                                 // -7
parseWords('Rupees five hundred and fifty paisa only'); // 500.5
parseWords('ایک ہزار روپے اور پچاس پیسے');                // 1000.5
parseWords('five twenty');                             // NaN
```

Everything `toWords` and `amountToWords` write, `parseWords` reads back.

### Digits

```js
toUrduDigits(2026);             // '۲۰۲۶'
toArabicDigits(2026);           // '٢٠٢٦'
toLatinDigits('۱٬۲۵٬۰۰۰');      // '1,25,000'
convertDigits('کل: 500', 'urdu'); // 'کل: ۵۰۰'
hasEasternDigits('۵');          // true
```

Constants: `URDU_DIGITS`, `ARABIC_DIGITS`, `URDU_NUMBERS` (the Urdu words for 0 to 99) and `VERSION`.

## Pakistani number names

| Name | Urdu | Value | International |
| --- | --- | --- | --- |
| thousand (hazar) | ہزار | 1,000 | 1 thousand |
| lakh | لاکھ | 1,00,000 | 100 thousand |
| crore | کروڑ | 1,00,00,000 | 10 million |
| arab | ارب | 1,00,00,00,000 | 1 billion |
| kharab | کھرب | 1,00,00,00,00,000 | 100 billion |

## FAQ

### How do I convert a number to Urdu words in JavaScript?

Call `toWords(125000, { lang: 'ur' })` to get `'ایک لاکھ پچیس ہزار'`, or `toWords(125000)` for `'one lakh twenty-five thousand'`. For rupees use `amountToWords`, which adds rupees, paisa and an optional "only". The [live converter](https://asimcreative.github.io/urdu-number-format/) shows every format for any number you type.

### How do I format a number in lakh and crore?

`formatNumber(12500000)` returns `'1,25,00,000'`. Pass `{ grouping: 'international' }` for `'12,500,000'`, `{ digits: 'urdu' }` for Urdu digits, or use `formatCompact(12500000)` for `'1.25 crore'`.

### How do I write a rupee amount for a cheque?

`amountToWords(125000, { cheque: true })` returns `'Rupees One Lakh Twenty-Five Thousand Only'`, and `amountToWords(5000, { lang: 'ur', only: true })` returns `'پانچ ہزار روپے صرف'`.

### Why not `Intl.NumberFormat('en-IN')`?

It groups digits in lakhs and has a compact form (`1.3Cr`, `1.3 crore`, `1.3 کروڑ`), rounded to two digits by default and with no arab. It cannot spell numbers out or parse them back, and its Urdu output differs between locales and builds (`ur-PK` gives Latin digits, `ur-IN` Urdu digits). This library returns the same text everywhere.

### Which Urdu digits does it use?

The Eastern Arabic digits used for Urdu, `۰۱۲۳۴۵۶۷۸۹` (U+06F0 to U+06F9), with `٬` and `٫` as separators. Arabic-Indic digits `٠١٢٣٤٥٦٧٨٩` are accepted on input and available with `digits: 'arabic'`.

### How do I show Urdu numbers inside right-to-left text?

Put them in an element with `dir="rtl"` and `lang="ur"`. The Arabic separators keep the number in one piece in right-to-left text, which a Latin comma does not always do.

### Are big amounts and money values exact?

Yes. Values are handled as digit strings, never multiplied as floats. Pass amounts above `Number.MAX_SAFE_INTEGER` as strings or BigInt, and use `parseNumber(text, { as: 'string' })` to read them back. `1.005` rounds to `1.01`: rounding is half away from zero on the decimal digits you passed, not on the binary float.

### Can I use it with React, Vue or Laravel Blade?

It is plain JavaScript with no DOM access, so it works in any framework, in Node.js and in workers. It is free to use under the MIT licence.

## Development

```bash
npm test        # node --test, no dependencies to install
npm run build   # rebuilds dist/ from src/
```

`dist/` is committed so the preview page and script tag users work without a build; a test fails if it is out of date.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem

Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).
