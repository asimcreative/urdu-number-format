import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { buildOutputs } from '../scripts/build.js';
import srcDefault, * as src from '../src/index.js';
import esmDefault, * as esm from '../dist/urdu-number-format.mjs';

const require = createRequire(import.meta.url);
const dist = new URL('../dist/', import.meta.url);

test('dist/ is in sync with src/ (run "npm run build" if this fails)', async () => {
  const outputs = await buildOutputs();
  for (const [file, expected] of Object.entries(outputs)) {
    const actual = (await readFile(new URL(file, dist), 'utf8')).replace(/\r\n/g, '\n');
    assert.equal(actual, expected, `dist/${file} is out of date`);
  }
});

test('the default export carries every named export', () => {
  for (const name of Object.keys(src)) {
    if (name === 'default') continue;
    assert.equal(srcDefault[name], src[name], name);
  }
});

test('UMD build loads with require()', () => {
  const umd = require('../dist/urdu-number-format.umd.js');
  assert.equal(umd.default, umd);
  assert.equal(umd.formatPKR(125000), 'Rs 1,25,000');
  assert.equal(umd.toWords(125000, { lang: 'ur' }), 'ایک لاکھ پچیس ہزار');
  assert.equal(umd.parseNumber('۱٬۲۵٬۰۰۰ روپے'), 125000);
});

test('UMD build sets a global without a module system', async () => {
  const code = await readFile(new URL('urdu-number-format.umd.js', dist), 'utf8');
  const scope = {};
  new Function('self', 'globalThis', 'exports', 'module', 'define', code).call(scope, scope, scope, undefined, undefined, undefined);
  assert.equal(scope.urduNumberFormat.formatNumber(10000000, { digits: 'urdu' }), '۱٬۰۰٬۰۰٬۰۰۰');
});

test('UMD build works with AMD define()', async () => {
  const code = await readFile(new URL('urdu-number-format.umd.js', dist), 'utf8');
  let lib;
  const define = (factory) => { lib = factory(); };
  define.amd = true;
  new Function('self', 'globalThis', 'exports', 'module', 'define', code).call({}, {}, {}, undefined, undefined, define);
  assert.equal(lib.formatCompact(12500000), '1.25 crore');
});

test('ESM build exports the same names as src', () => {
  for (const name of Object.keys(src)) assert.ok(name in esm, `missing export ${name}`);
  assert.equal(esm.amountToWords(1250.5), src.amountToWords(1250.5));
  assert.equal(esmDefault.formatPKR, esm.formatPKR);
  assert.equal(esm.VERSION, src.VERSION);
});

test('VERSION matches package.json', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(src.VERSION, pkg.version);
});
