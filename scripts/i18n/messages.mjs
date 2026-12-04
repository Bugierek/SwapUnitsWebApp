// The interface messages in the source: every t('…'), t.template('…'), t.context('…', '…'), t.plural(n, '…', '…'),
// msg('…'), <T>…</T> and <DocumentTitle title="…" /> with a string literal (src/i18n/translate.ts, src/i18n/components.tsx). The catalog test
// (src/lib/__tests__/i18n-catalog.test.ts) checks each language's ui.json against this list.
//
//   node scripts/i18n/messages.mjs missing pl   # the messages pl/ui.json lacks, as JSON to translate
//   node scripts/i18n/messages.mjs missing pl --only src/app/units  # only those used in matching files
//   node scripts/i18n/messages.mjs stale pl     # entries pl/ui.json has that the source no longer uses
//   node scripts/i18n/messages.mjs merge pl <file.json>  # adds translated entries to pl/ui.json

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = path.join(ROOT, 'src');

const ENTITIES = { '&amp;': '&', '&apos;': "'", '&quot;': '"', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ', '&rsquo;': '’', '&lsquo;': '‘', '&ldquo;': '“', '&rdquo;': '”', '&mdash;': '—', '&ndash;': '–', '&hellip;': '…', '&copy;': '©' };

function decodeJsString(body) {
  return body.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g, (match, escape) => {
    if (escape[0] === 'u') return String.fromCodePoint(parseInt(escape.replace(/[u{}]/g, ''), 16));
    if (escape[0] === 'x') return String.fromCharCode(parseInt(escape.slice(1), 16));
    return { n: '\n', t: '\t', r: '\r' }[escape] ?? escape;
  });
}

// JSX text as React receives it (Babel's rule): lines trimmed at their inner edges, empty lines
// dropped, the rest joined with one space; entities decoded.
function jsxText(raw) {
  const lines = raw.split(/\r\n|\n|\r/);
  const kept = [];
  lines.forEach((line, index) => {
    let text = line.replace(/\t/g, ' ');
    if (index > 0) text = text.replace(/^ +/, '');
    if (index < lines.length - 1) text = text.replace(/ +$/, '');
    if (text) kept.push(text);
  });
  return kept.join(' ').replace(/&[a-z]+;/g, (entity) => ENTITIES[entity] ?? entity);
}

// A JS string literal whose quote is capture group `group` and whose body is group + 1.
const string = (group) => `(['"\`])((?:\\\\.|(?!\\${group})[^\\\\])*)\\${group}`;
const CALL = new RegExp(`(?<![\\w.$])(t|t\\.template|msg)\\(\\s*${string(2)}`, 'g');
// t.context('category menu', 'Current'): keyed "Current [category menu]" (contextKey in translate.ts).
const CONTEXT = new RegExp(`(?<![\\w.$])t\\.context\\(\\s*${string(1)}\\s*,\\s*${string(3)}`, 'g');
// <DocumentTitle title="…" /> (src/i18n/components.tsx): the tab title is a message too.
const TITLE = new RegExp(`<(?:DocumentTitle)\\s+title=(?:${string(1)}|\\{\\s*${string(3)}\\s*\\})`, 'g');
const PLURAL = new RegExp(`(?<![\\w.$])t\\.plural\\(\\s*[^,()]+(?:\\([^()]*\\))?\\s*,\\s*${string(1)}\\s*,\\s*${string(3)}`, 'g');

/** The <T>…</T> children in `source`: a string literal in braces or JSX text. */
function tElements(source, file) {
  const found = [];
  let from = 0;
  for (;;) {
    const start = source.indexOf('<T', from);
    if (start < 0) break;
    const next = source[start + 2];
    const before = source[start - 1] ?? '';
    // JSX <T>, not a generic (useState<T>, <T>(x: T) => …): after a space, (, {, ?, : or >.
    if ((next !== '>' && next !== ' ' && next !== '\n') || !/[\s({?:>]/.test(before) || source[start + 3] === '(') {
      from = start + 2;
      continue;
    }
    let depth = 0;
    let index = start + 2;
    for (; index < source.length; index += 1) {
      const char = source[index];
      if (char === '{') depth += 1;
      else if (char === '}') depth -= 1;
      else if (char === '>' && depth === 0) break;
    }
    if (source[index - 1] === '/') {
      from = index;
      continue;
    }
    const end = source.indexOf('</T>', index);
    if (end < 0) throw new Error(`${file}: unclosed <T>`);
    const children = source.slice(index + 1, end);
    const literal = children.trim().match(new RegExp(`^\\{\\s*${string(1)}\\s*\\}$`));
    if (literal) found.push(decodeJsString(literal[2]));
    else if (/[{}<]/.test(children)) throw new Error(`${file}: <T> children must be one string literal: ${children.trim().slice(0, 80)}`);
    else found.push(jsxText(children));
    // Go on from inside the opening tag: a <T> can sit in another's vars ({ link: <Link><T>…</T></Link> }).
    // The children are one literal, so nothing in them is read twice.
    from = start + 2;
  }
  return found;
}

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === '__tests__' || name === 'locales' ? [] : sourceFiles(full);
    return /\.(tsx?|mjs)$/.test(name) ? [full] : [];
  });
}

/** Map of message -> { plural: boolean, one?: string, files: string[] } for everything in src. */
export function extractMessages(srcDir = SRC) {
  const messages = new Map();
  const add = (key, file, plural, one) => {
    if (key.includes('${')) throw new Error(`${file}: template literal with \${} in a message: ${key}`);
    const entry = messages.get(key) ?? { plural: false, files: [] };
    if (plural) Object.assign(entry, { plural: true, one });
    const relative = path.relative(ROOT, file);
    if (!entry.files.includes(relative)) entry.files.push(relative);
    messages.set(key, entry);
  };
  for (const file of sourceFiles(srcDir)) {
    // Without comments (a line or block comment may show an example message).
    const source = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    // unit-data.ts can't import msg() (next.config loads it without the @/ alias): its notations'
    // "why" lines are messages as they are (shown on /unit-notations with <T text={…} />).
    if (file.endsWith(path.join('lib', 'unit-data.ts'))) {
      for (const match of source.matchAll(new RegExp(`\\bwhy:\\s*${string(1)}`, 'g'))) if (!match[2].includes('${')) add(decodeJsString(match[2]), file, false);
    }
    if (!/\b(t|msg)\(|<T[\s>]|t\.(plural|template|context)\(|<DocumentTitle\s/.test(source)) continue;
    for (const match of source.matchAll(PLURAL)) add(decodeJsString(match[4]), file, true, decodeJsString(match[2]));
    for (const match of source.matchAll(CALL)) add(decodeJsString(match[3]), file, false);
    for (const match of source.matchAll(TITLE)) add(decodeJsString(match[2] ?? match[4]), file, false);
    for (const match of source.matchAll(CONTEXT)) add(`${decodeJsString(match[4])} [${decodeJsString(match[2])}]`, file, false);
    // Only files that use the translation component (import { T } from '@/i18n/…').
    if (file.endsWith('.tsx') && /import\s*\{[^}]*\bT\b[^}]*\}\s*from\s*'@\/i18n\//.test(source)) {
      tElements(source, file).forEach((text) => add(text, file, false));
    }
  }
  return messages;
}

const catalogPath = (locale) => path.join(SRC, 'i18n', 'locales', locale, 'ui.json');
const readCatalog = (locale) => JSON.parse(readFileSync(catalogPath(locale), 'utf8'));

/** The messages `locale`'s ui.json lacks, as a JSON object to translate (plural ones with a form per category). */
export function missingMessages(locale, { only = null, intlLocale = locale, messages = extractMessages() } = {}) {
  const catalog = readCatalog(locale);
  const pluralCategories = new Intl.PluralRules(intlLocale).resolvedOptions().pluralCategories;
  const missing = {};
  for (const [key, entry] of messages) {
    if (key in catalog) continue;
    if (only && !entry.files.some((used) => only.some((part) => used.includes(part)))) continue;
    missing[key] = entry.plural
      ? { _english_one: entry.one, ...Object.fromEntries(pluralCategories.map((category) => [category, ''])) }
      : '';
  }
  return missing;
}

/** The entries of `locale`'s ui.json that the source no longer uses. */
export function staleMessages(locale, messages = extractMessages()) {
  return Object.keys(readCatalog(locale)).filter((key) => !messages.has(key));
}

/** Adds translated entries to `locale`'s ui.json (sorted, stale ones dropped); returns the entry count. */
export function mergeMessages(locale, additions, messages = extractMessages()) {
  const catalog = readCatalog(locale);
  for (const [key, value] of Object.entries(additions)) {
    if (!messages.has(key)) continue;
    if (typeof value === 'string' ? !value.trim() : !value) continue;
    if (typeof value === 'object') {
      const forms = Object.fromEntries(Object.entries(value).filter(([category]) => !category.startsWith('_')));
      if (Object.values(forms).some((form) => !String(form).trim())) continue;
      catalog[key] = forms;
    } else {
      catalog[key] = value;
    }
  }
  const sorted = Object.fromEntries(Object.keys(catalog).filter((key) => messages.has(key)).sort().map((key) => [key, catalog[key]]));
  writeFileSync(catalogPath(locale), `${JSON.stringify(sorted, null, 1)}\n`);
  return Object.keys(sorted).length;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [command, locale, file] = process.argv.slice(2);
  const onlyIndex = process.argv.indexOf('--only');
  const only = onlyIndex > 0 ? process.argv.slice(onlyIndex + 1) : null;
  if (command === 'missing') {
    process.stdout.write(`${JSON.stringify(missingMessages(locale, { only }), null, 1)}\n`);
  } else if (command === 'stale') {
    process.stdout.write(`${JSON.stringify(staleMessages(locale), null, 1)}\n`);
  } else if (command === 'merge') {
    process.stdout.write(`${mergeMessages(locale, JSON.parse(readFileSync(file, 'utf8')))} entries\n`);
  } else {
    process.stderr.write('usage: messages.mjs missing|stale|merge <locale> [file]\n');
    process.exit(1);
  }
}
