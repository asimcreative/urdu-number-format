# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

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
