// Builds dist/ from src/ with no tools beyond Node itself:
//   lorem-ipsum-urdu.mjs     ES module
//   lorem-ipsum-urdu.umd.js  UMD: CommonJS, AMD or a global `loremUrdu`
//
// The source files are joined in a fixed order. Relative imports are dropped
// (everything ends up in one scope) and `export` keywords are removed; the
// public names exported by src/index.js are collected and re-exported once.
// Run with: npm run build

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const NAME = 'urdu-number-format';
const GLOBAL = 'urduNumberFormat';
const ORDER = ['digits.js', 'decimal.js', 'format.js', 'compact.js', 'currency.js', 'words.js', 'parse.js', 'index.js'];

const RELATIVE_IMPORT = /^import\b[^;]*?from\s+'\.\/[\w.-]+';[ \t]*\r?\n/gm;
const EXPORT_DECLARATION = /^export (?=(?:async )?function |const |let |class )/gm;
const EXPORT_LIST = /^export \{([^}]*)\};[ \t]*\r?\n/gm;
const EXPORT_DEFAULT = /^export default (\w+);[ \t]*\r?\n/m;

/** Returns { 'file name': 'contents' } for everything that goes into dist/. */
export async function buildOutputs() {
  const pkg = JSON.parse(await readFile(root + 'package.json', 'utf8'));
  const banner = `/*! ${NAME} v${pkg.version} | MIT License | (c) 2026 Muhammad Asim Saleem | https://github.com/asimcreative/${NAME} */`;

  const publicNames = [];
  let defaultName = null;
  const parts = [];

  for (const file of ORDER) {
    let code = (await readFile(root + 'src/' + file, 'utf8')).replace(/\r\n/g, '\n');
    code = code.replace(RELATIVE_IMPORT, '');

    if (file === 'index.js') {
      for (const m of code.matchAll(/^export (?:async )?(?:function|const|let|class) (\w+)/gm)) publicNames.push(m[1]);
      code = code.replace(EXPORT_LIST, (_, names) => {
        publicNames.push(...names.split(',').map((n) => n.trim()).filter(Boolean));
        return '';
      });
      const def = code.match(EXPORT_DEFAULT);
      if (!def) throw new Error('src/index.js needs an "export default name;" line');
      defaultName = def[1];
      code = code.replace(EXPORT_DEFAULT, '');
    }

    code = code.replace(EXPORT_DECLARATION, '');
    if (/^\s*(import|export)\b/m.test(code)) {
      throw new Error(`src/${file} has an import or export the build does not understand`);
    }
    parts.push(`// ---- src/${file} ----\n\n${code.trim()}\n`);
  }

  const body = parts.join('\n');

  const esm = `${banner}\n\n${body}\nexport { ${publicNames.join(', ')} };\nexport default ${defaultName};\n`;

  const umd = `${banner}
(function (root, factory) {
  if (typeof exports === 'object' && typeof module !== 'undefined') module.exports = factory();
  else if (typeof define === 'function' && define.amd) define(factory);
  else (root = typeof globalThis !== 'undefined' ? globalThis : root || self).${GLOBAL} = factory();
})(this, function () {
'use strict';

${body}
${defaultName}.default = ${defaultName};
return ${defaultName};
});
`;

  return {
    [`${NAME}.mjs`]: esm,
    [`${NAME}.umd.js`]: umd,
    'package.json': '{\n  "type": "commonjs"\n}\n',
  };
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isMain) {
  const outputs = await buildOutputs();
  await mkdir(root + 'dist', { recursive: true });
  for (const [file, text] of Object.entries(outputs)) {
    await writeFile(root + 'dist/' + file, text);
    console.log(`dist/${file}`.padEnd(32), `${(Buffer.byteLength(text) / 1024).toFixed(2)} kB`.padStart(9));
  }
}
