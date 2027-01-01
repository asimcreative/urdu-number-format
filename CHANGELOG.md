# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- `parseNumber()` and `parseWords()` ignore invisible direction marks (U+061C, U+200E, U+200F and the embedding and isolate characters). Text copied from right-to-left pages often carries them, and `parseNumber('\u200F۵۰۰ روپے')` returned `NaN`. `dist/` rebuilt.

## 1.0.4 - 2026-12-31

Published from GitHub Actions with npm provenance, so npm shows where and how this version was built.

## 1.0.3 - 2026-12-31

Published to npm as `@asimcreative/urdu-number-format`.

### Fixed

- README FAQ: `Intl.NumberFormat('en-IN')` does have a compact lakh/crore form (`1.3Cr`). The answer now says what it lacks instead.

## 1.0.2 - 2026-12-21

### Fixed

- `parseWords()` threw a `TypeError` and `parseNumber('5 constructor')` returned `0.5` for words that exist on every JavaScript object. Both now return `NaN` (or `null`), as documented for text that is not a number.
- `parseNumber()` reads `ٹریلین`, which `formatCompact()` writes for Urdu trillions. Before, `parseNumber('۲ ٹریلین')` was `NaN`. `dist/` rebuilt.
- `formatPKR()` writes one rupee in the singular everywhere: `formatPKR(1, { lang: 'ur' })` gives `'۱ روپیہ'` (was `'۱ روپے'`) and `formatPKR(1, { display: 'name', compact: true })` gives `'1 rupee'` (was `'1 rupees'`), as `amountToWords()` already did. `dist/` rebuilt.
- `formatCompact()` (and `formatPKR()` with `compact: true`) now moves an amount just below the smallest unit up to that unit when rounding reaches it, the same way 99.999 lakh already became 1 crore. `formatCompact(999.996)` gave `'1,000'` and now gives `'1 thousand'`; with `thousands: false`, `99999.996` gives `'1 lakh'` instead of `'1,00,000'`. `dist/` rebuilt.

## 1.0.1 - 2026-12-16

### Changed

- The README and preview page now install from GitHub (`npm install github:asimcreative/urdu-number-format`) because the package is not on npm yet. The npm badge and npm link are gone, and the CDN snippet now points to the file in this repository through jsDelivr's GitHub endpoint.
- Replaced the static "tests" badge in the README with a plain line on how to run the tests.
- `VERSION` is now `'1.0.1'`; `dist/` rebuilt. No other code changes.

## 1.0.0 - 2026-12-16

First release.

### Added

- `formatNumber()` and `createFormatter()` with lakh/crore, international or no grouping, fraction digit options, sign display and custom separators.
- Urdu (۰-۹) and Arabic-Indic (٠-٩) digits with Arabic separators, plus `toUrduDigits`, `toArabicDigits`, `toLatinDigits`, `convertDigits` and `hasEasternDigits`.
- `formatPKR()` for rupee amounts in English and Urdu: symbol, code or name, paisa, accounting brackets and compact amounts.
- `formatCompact()` for thousand, lakh, crore, arab and kharab (or million, billion, trillion) in English and Urdu, long and short labels.
- `toWords()` in English and Urdu with the lakh/crore and international systems, "and", hyphen and case options, fractions and negatives.
- `amountToWords()` for rupees and paisa, with "only" and cheque style.
- `parseNumber()` for grouped numbers, Urdu digits, rupee amounts, brackets and units, and `parseWords()` for English and Urdu number words, with exact string and BigInt output.
- Exact decimal rounding on digit strings; strings and BigInt accepted everywhere.
- ESM and UMD builds, TypeScript declarations and a live converter page.
