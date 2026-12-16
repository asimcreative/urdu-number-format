// Preview page logic. Uses the same ESM build that ships in dist/.

import {
  parseNumber,
  parseWords,
  formatNumber,
  formatCompact,
  formatPKR,
  toWords,
  amountToWords,
} from '../dist/urdu-number-format.mjs';

const $ = (id) => document.getElementById(id);
const form = $('form');
const amount = $('amount');
const error = $('amount-error');
const announcer = $('announcer');

const outputs = {
  pk: $('out-pk'),
  ur: $('out-ur'),
  intl: $('out-intl'),
  compact: $('out-compact'),
  pkr: $('out-pkr'),
  'pkr-ur': $('out-pkr-ur'),
  words: $('out-words'),
  'words-ur': $('out-words-ur'),
  cheque: $('out-cheque'),
  'cheque-ur': $('out-cheque-ur'),
  reverse: $('words-out'),
};

let announceTimer;
function announce(text) {
  clearTimeout(announceTimer);
  announcer.textContent = '';
  announceTimer = setTimeout(() => { announcer.textContent = text; }, 60);
}

function setAll(value) {
  for (const [key, el] of Object.entries(outputs)) {
    if (key !== 'reverse') el.textContent = value;
  }
}

/** Reads the input as an exact decimal string, or null. */
function readAmount() {
  const text = amount.value.trim();
  if (!text) return null;
  const exact = parseNumber(text, { as: 'string' });
  if (exact !== null) return exact;
  // Words typed into the number box work too.
  return parseWords(text, { as: 'string' });
}

function render() {
  const value = readAmount();
  if (value === null) {
    const empty = amount.value.trim() === '';
    amount.setAttribute('aria-invalid', empty ? 'false' : 'true');
    error.textContent = empty ? '' : 'That does not look like a number. Try 125000, 1,25,000, ۱۲۵۰۰۰ or 1.5 crore.';
    setAll('–');
    return;
  }
  amount.setAttribute('aria-invalid', 'false');
  error.textContent = '';

  const data = new FormData(form);
  const decimals = data.get('decimals') === '' ? undefined : Number(data.get('decimals'));
  const display = data.get('display');
  const pkrOptions = display === 'parentheses' ? { negative: 'parentheses' } : { display };
  const wordCase = data.get('case');
  const style = data.get('compactStyle');
  const num = { decimals };

  outputs.pk.textContent = formatNumber(value, num);
  outputs.ur.textContent = formatNumber(value, { ...num, digits: 'urdu' });
  outputs.intl.textContent = formatNumber(value, { ...num, grouping: 'international' });
  outputs.compact.textContent = formatCompact(value, { style });
  outputs.pkr.textContent = formatPKR(value, { ...pkrOptions, decimals: decimals ?? 2 });
  outputs['pkr-ur'].textContent = formatPKR(value, { lang: 'ur', decimals: decimals ?? 2 });
  outputs.words.textContent = toWords(value, { decimals, case: wordCase });
  outputs['words-ur'].textContent = toWords(value, { lang: 'ur', decimals });
  outputs.cheque.textContent = amountToWords(value, { cheque: true, case: wordCase === 'lower' ? 'title' : wordCase });
  outputs['cheque-ur'].textContent = amountToWords(value, { lang: 'ur', only: true });
}

function renderReverse() {
  const text = $('words-input').value.trim();
  if (!text) {
    outputs.reverse.textContent = '–';
    return;
  }
  const value = parseWords(text, { as: 'string' });
  outputs.reverse.textContent = value === null
    ? 'Not recognised'
    : `${formatNumber(value, { maximumFractionDigits: 2 })}  (${formatNumber(value, { digits: 'urdu', maximumFractionDigits: 2 })})`;
}

/* Copy buttons, with a fallback for browsers without the async clipboard. */

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    area.remove();
    return ok;
  }
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-copy]');
  if (!button) return;
  const text = outputs[button.dataset.copy].textContent;
  if (!text || text === '–') return;
  const ok = await copyText(text);
  button.textContent = ok ? 'Copied' : 'Copy failed';
  button.classList.toggle('copied', ok);
  announce(ok ? 'Copied to the clipboard.' : 'Could not copy. Select the text and copy it by hand.');
  setTimeout(() => {
    button.textContent = 'Copy';
    button.classList.remove('copied');
  }, 1600);
});

/* Example chips. */

for (const chip of document.querySelectorAll('.chip')) {
  chip.addEventListener('click', () => {
    amount.value = chip.dataset.value;
    render();
    amount.focus();
  });
}

/* Theme toggle: system by default, then the saved choice. */

const themeToggle = $('theme-toggle');

function currentTheme() {
  const set = document.documentElement.getAttribute('data-theme');
  if (set) return set;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function updateToggleLabel() {
  themeToggle.setAttribute('aria-label', currentTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}

themeToggle.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('unf-theme', next); } catch (e) { /* private mode */ }
  updateToggleLabel();
  announce(`${next === 'dark' ? 'Dark' : 'Light'} theme`);
});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateToggleLabel);

/* Wire up. A ?n= value in the link fills the converter. */

const fromUrl = new URLSearchParams(location.search).get('n');
if (fromUrl) amount.value = fromUrl;

form.addEventListener('input', render);
form.addEventListener('change', render);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  render();
});
$('words-input').addEventListener('input', renderReverse);

updateToggleLabel();
render();
renderReverse();
