import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as src from '../src/index.js';

const read = (path) => readFile(new URL('../' + path.replace(/^\.\//, ''), import.meta.url), 'utf8');

test('package.json points at files that exist and has no dependencies', async () => {
  const pkg = JSON.parse(await read('package.json'));
  for (const path of [pkg.main, pkg.module, pkg.types, ...Object.values(pkg.exports['.'])]) {
    await read(path);
  }
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.equal(pkg.license, 'MIT');
});

test('every export has a type declaration', async () => {
  const dts = await read('types/index.d.ts');
  for (const name of Object.keys(src)) {
    if (name === 'default') continue;
    assert.match(dts, new RegExp(`export (?:declare )?(?:function|const) ${name}\\b`), `types/index.d.ts is missing ${name}`);
    assert.match(dts, new RegExp(`\\b${name}: typeof ${name};`), `default export type is missing ${name}`);
  }
});
