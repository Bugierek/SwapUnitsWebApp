#!/usr/bin/env node
// Checks a running build of the site (next start, or a deployed site) the way search engines and
// visitors see it, without JavaScript, in every language:
//
//   node scripts/check-pages.mjs                         http://localhost:3000, a sample of every page type
//   node scripts/check-pages.mjs https://unitswap.xyz    a deployed site
//   node scripts/check-pages.mjs <url> --full            also every sitemap URL (status and language only)
//
// Per page and language: status 200, <html lang>, canonical, robots and hreflang (indexed pages are
// the sitemap's, with reciprocal alternates; the rest noindex without alternates). On translated
// pages: text identical to the English page (untranslated), English words such as month names, and
// English-formatted numbers in decimal-comma languages. Text that stays English on purpose is
// marked in the page: lang="en" (source citations) or translate="no" (product names).
// Then the redirects and 404s the routing promises, a Location header must appear once, and the
// sitemap. Exits 1 on any problem.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const FULL = args.includes('--full');
const BASE = (args.find((arg) => /^https?:\/\//.test(arg)) ?? 'http://localhost:3000').replace(/\/$/, '');
const IS_LOCAL = /localhost|127\.0\.0\.1/.test(BASE);

// Languages and their number style, from src/i18n/config.ts (no imports there, but it's TypeScript).
const configSource = readFileSync(path.join(ROOT, 'src/i18n/config.ts'), 'utf8');
const LOCALES = [...configSource.match(/export const LOCALES = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const DEFAULT_LOCALE = 'en';
const TRANSLATED = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);
const englishOnlyMatch = configSource.match(/const ENGLISH_ONLY_PATH = \/(.+)\/([a-z]*);/);
const ENGLISH_ONLY_PATH = new RegExp(englishOnlyMatch[1], englishOnlyMatch[2]);
const decimalComma = (locale) => new RegExp(`\\n\\s*'?${locale}'?: \\{[^\\n]*decimalComma: true`).test(configSource);

// Words a translated page may share with the English one: its own unit symbols and names, and its
// category and section names (Radian, Bitcoin, Euro, KiB…).
const ownWords = new Map();
for (const locale of TRANSLATED) {
  const words = new Set();
  const add = (text) => String(text).toLowerCase().match(/\p{L}[\p{L}\d'-]*/gu)?.forEach((word) => words.add(word));
  const dir = path.join(ROOT, 'src/i18n/locales', locale);
  const walk = (value) => {
    if (typeof value === 'string') add(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) { add(key); walk(inner); }
  };
  for (const file of ['units.json', 'categories.json']) if (existsSync(path.join(dir, file))) walk(JSON.parse(readFileSync(path.join(dir, file), 'utf8')));
  ownWords.set(locale, words);
}

// English that is right in a translated page: titles of publications quoted in the text.
const ENGLISH_TITLES = ['Guide for the Use of the International System of Units'];

// English that never belongs in a translated page's own text.
const ENGLISH_WORDS =
  /\b(January|February|March|April|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|the|and|with|from|your|which|every|between|currencies|converts?|units)\b/i;

const problems = [];
const problem = (where, what) => problems.push(`${where}: ${what}`);

async function get(url, { method = 'GET' } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { method, redirect: 'manual', headers: { 'user-agent': 'swapunits-check-pages' } });
      return { status: res.status, location: res.headers.get('location'), html: method === 'GET' ? await res.text() : '' };
    } catch (error) {
      if (attempt >= 3) return { status: 0, location: null, html: '', error: String(error) };
    }
  }
}

async function pool(items, size, worker) {
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) await worker(items[next++]);
  }));
}

const localized = (locale, pathname) => (locale === DEFAULT_LOCALE ? pathname : pathname === '/' ? `/${locale}` : `/${locale}${pathname}`);
const pathOf = (href) => {
  try { return decodeURI(new URL(href).pathname).replace(/\/$/, '') || '/'; } catch { return href; }
};

// The page's visible text as runs, skipping scripts, styles, SVG and elements marked lang="en" or
// translate="no" (with everything inside them), plus the title and meta description.
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
function textRuns(html) {
  const runs = [];
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  for (const text of [title, description]) if (text) runs.push(decode(text));
  const stack = [];
  let skipDepth = 0;
  let last = 0;
  const tagRe = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g;
  let m;
  const body = html.slice(html.indexOf('<body'));
  while ((m = tagRe.exec(body))) {
    if (skipDepth === 0) {
      const text = decode(body.slice(last, m.index));
      if (text) runs.push(text);
    }
    last = tagRe.lastIndex;
    if (!m[2]) continue;
    const name = m[2].toLowerCase();
    if (m[1]) {
      // Closing tag: pop to the matching open one.
      const at = stack.lastIndexOf(name);
      if (at === -1) continue;
      for (const popped of stack.splice(at)) if (popped.endsWith('!')) skipDepth--;
      continue;
    }
    if (name === 'script' || name === 'style' || name === 'svg' || name === 'template') {
      const close = body.indexOf(`</${name}`, last);
      if (close !== -1) { tagRe.lastIndex = close; last = close; }
      continue;
    }
    if (VOID.has(name) || m[3].endsWith('/')) continue;
    const skip = /\slang="en"/.test(m[3]) || /\stranslate="no"/.test(m[3]);
    stack.push(skip ? `${name}!` : name);
    if (skip) skipDepth++;
  }
  return runs;
}
function decode(text) {
  return text
    .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&')
    .replace(/[\s  ]+/g, ' ').trim();
}

// ---- Which pages to check ------------------------------------------------------------------
const sitemap = await get(`${BASE}/sitemap.xml`);
if (sitemap.status !== 200) {
  console.error(`sitemap.xml: ${sitemap.status} ${sitemap.error ?? ''}`);
  process.exit(1);
}
const entries = [...sitemap.html.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, block]) => ({
  path: pathOf(block.match(/<loc>([^<]+)<\/loc>/)[1]),
  alternates: [...block.matchAll(/hreflang="([^"]+)"\s+href="([^"]+)"/g)].map(([, lang, href]) => [lang, pathOf(href)]),
}));
const inSitemap = new Set(entries.map((entry) => entry.path));
const englishPaths = entries.map((entry) => entry.path).filter((p) => !TRANSLATED.some((locale) => p === `/${locale}` || p.startsWith(`/${locale}/`)));

const firstPerCategory = (prefix) => {
  const seen = new Map();
  for (const p of englishPaths) if (p.startsWith(prefix)) { const category = p.split('/')[2]; if (!seen.has(category)) seen.set(category, p); }
  return [...seen.values()];
};
const translatedLaunch = new Set(entries.filter((entry) => entry.path.startsWith(`/${TRANSLATED[0]}/`) || entry.path === `/${TRANSLATED[0]}`)
  .map((entry) => entry.path.slice(TRANSLATED[0].length + 1) || '/'));
const pages = [...new Set([
  ...englishPaths.filter((p) => !p.startsWith('/conversions/') && !/^\/units\/./.test(p)),
  ...translatedLaunch,
  ...firstPerCategory('/conversions/'),
  ...firstPerCategory('/units/'),
  '/units/bitcoin/BTC', '/units/bitcoin/sat', '/units/currency/USD', '/units/currency/EUR',
  '/conversions/bitcoin-conversion/BTC-to-USD', '/conversions/bitcoin-conversion/sat-to-PLN', '/conversions/currency-conversion/USD-to-EUR',
])]
  .filter((p) => p === '/' || englishPaths.includes(p) || inSitemap.has(p))
  // On a case-insensitive disk (macOS) pages differing only in case (mW, MW) share one file, so
  // next start can't serve both: check those on a deployed site.
  .filter((p) => !IS_LOCAL || englishPaths.filter((other) => other.toLowerCase() === p.toLowerCase()).length === 1);

// ---- Pages ---------------------------------------------------------------------------------
const pageResults = new Map(); // `${locale} ${path}` -> { alternates }
const englishRuns = new Map();
let checked = 0;

async function checkPage(locale, pathname) {
  const url = localized(locale, pathname);
  const res = await get(BASE + url);
  checked++;
  if (res.status !== 200) return problem(url, `status ${res.status}${res.location ? ` -> ${res.location}` : ''}${res.error ? ` ${res.error}` : ''}`);
  const html = res.html;
  const lang = html.match(/<html[^>]*\slang="([^"]+)"/)?.[1];
  if (lang !== locale) problem(url, `<html lang="${lang}">`);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical) problem(url, 'no canonical');
  else if (pathOf(canonical) !== url) problem(url, `canonical is ${pathOf(canonical)}`);
  const robots = html.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? '';
  const alternates = [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"/g)].map(([, l, href]) => [l, pathOf(href)]);
  if (inSitemap.has(url)) {
    if (/noindex/.test(robots)) problem(url, 'in the sitemap but noindex');
    if (alternates.length && !alternates.some(([l]) => l === 'x-default')) problem(url, 'hreflang without x-default');
    if (alternates.length && !alternates.some(([, href]) => href === url)) problem(url, 'hreflang without itself');
  } else {
    if (!/noindex/.test(robots)) problem(url, `not in the sitemap but robots "${robots}"`);
    if (alternates.length) problem(url, 'noindex page with hreflang');
  }
  pageResults.set(`${locale} ${pathname}`, { url, alternates });

  const runs = textRuns(html);
  if (locale === DEFAULT_LOCALE) {
    englishRuns.set(pathname, new Set(runs));
    return;
  }
  const own = ownWords.get(locale);
  for (const run of runs) {
    if (/^(?:https?:\/\/)?[\w-]+(?:\.[\w-]+)+(?:\/\S*)?$/.test(run)) continue; // a web address
    const words = run.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
    const english = ENGLISH_TITLES.reduce((text, title) => text.replaceAll(title, ''), run).match(ENGLISH_WORDS);
    if (english) problem(url, `English word "${english[1]}": ${run.slice(0, 140)}`);
    if (decimalComma(locale)) {
      // A dot as decimal point (10.6) or English grouping (1,234.5, 12,345,678). A lone "0,001" is a
      // decimal comma, as it should be.
      const number = run.match(/(?<![\w.,/:-])\d{1,3}(?:,\d{3}){2,}(?![\w,])|(?<![\w.,/:-])\d{1,3}(?:,\d{3})+\.\d+|(?<![\w.,/:-])\d+\.\d+(?![\w.])/);
      const version = number && new RegExp(`(?:OS X|macOS|iOS|Android) ${number[0].replace('.', '\\.')}`).test(run);
      if (number && !version) problem(url, `English-formatted number "${number[0]}": ${run.slice(0, 140)}`);
    }
    if (englishRuns.get(pathname)?.has(run) && words.length >= 2 && words.some((word) => !own.has(word))) {
      problem(url, `same as English: ${run.slice(0, 140)}`);
    }
  }
}

// English first (its text is what the translations are compared with).
await pool(pages, 8, (p) => checkPage(DEFAULT_LOCALE, p));
await pool(TRANSLATED.flatMap((locale) => pages.filter((p) => !ENGLISH_ONLY_PATH.test(p)).map((p) => [locale, p])), 8, ([locale, p]) => checkPage(locale, p));

// Reciprocal hreflang: every alternate of an indexed page lists the same set.
for (const { url, alternates } of pageResults.values()) {
  if (!alternates.length) continue;
  const set = alternates.map(([l, href]) => `${l} ${href}`).sort().join('|');
  for (const [l, href] of alternates) {
    if (l === 'x-default') continue;
    const other = [...pageResults.values()].find((result) => result.url === href);
    if (other && other.alternates.map(([ol, oh]) => `${ol} ${oh}`).sort().join('|') !== set) problem(url, `hreflang differs from ${href}'s`);
  }
}

// ---- Routing -------------------------------------------------------------------------------
// [request, expected]: a status, and for redirects where to.
const lang = TRANSLATED[0];
const routes = [
  ['/en', 308, '/'],
  ['/en/units', 308, '/units'],
  [`/${lang}/t-conversions/mass-conversion/kg-to-lb`, 308, `/${lang}/conversions/mass-conversion/kg-to-lb`],
  ['/conversions/time-conversion/FS-TO-D', 308, '/conversions/time-conversion/fs-to-d'],
  ['/conversions/power-conversion/kw-to-mw', 308, '/conversions/power-conversion/kW-to-MW'],
  ['/units/mass/KG', 308, '/units/mass/kg'],
  // Translated variants: the canonical page (a cached redirect breaks on App Hosting) or a redirect.
  [`/${lang}/conversions/time-conversion/FS-TO-D`, 'canonical', `/${lang}/conversions/time-conversion/fs-to-d`],
  [`/${lang}/units/mass/KG`, 'canonical', `/${lang}/units/mass/kg`],
  [`/${lang}/garbage`, 404],
  ['/xx/units', 404],
  [`/${lang}/widget`, 404],
  ['/conversions/mass-conversion/kg-to-zz', 404],
  ['/widget', 200],
  ['/api/fx?base=EUR', 200],
];
await pool(routes, 4, async ([request, expected, target]) => {
  const res = await get(BASE + request);
  if (res.location?.includes(',')) problem(request, `Location header doubled: ${res.location}`);
  const where = res.location ? pathOf(new URL(res.location, BASE).href) : null;
  if (expected === 'canonical') {
    const canonical = pathOf(res.html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? '');
    const ok = (res.status === 200 && canonical === target) || ([301, 308].includes(res.status) && where === target);
    if (!ok) problem(request, `expected the page for ${target}, got ${res.status} ${where ?? `canonical ${canonical}`}`);
    return;
  }
  // macOS disks are case-insensitive: next start may serve a case variant's file (200) instead of
  // redirecting. Accept that locally if the page names the right canonical.
  if (IS_LOCAL && expected === 308 && res.status === 200) {
    const canonical = pathOf(res.html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? '');
    if (canonical === target) return;
  }
  if (res.status !== expected) problem(request, `expected ${expected}${target ? ` to ${target}` : ''}, got ${res.status}${where ? ` to ${where}` : ''}`);
  else if (target && where !== target) problem(request, `redirects to ${where}, expected ${target}`);
});

// ---- Sitemap -------------------------------------------------------------------------------
const counts = Object.fromEntries(LOCALES.map((locale) => [locale, 0]));
for (const entry of entries) {
  const locale = TRANSLATED.find((l) => entry.path === `/${l}` || entry.path.startsWith(`/${l}/`)) ?? DEFAULT_LOCALE;
  counts[locale]++;
  for (const [, href] of entry.alternates) if (!inSitemap.has(href)) problem(`sitemap ${entry.path}`, `alternate ${href} isn't in the sitemap`);
}
if (new Set(entries.map((e) => e.path)).size !== entries.length) problem('sitemap', 'duplicate URLs');

if (FULL) {
  await pool(entries, 12, async ({ path: p }) => {
    const res = await get(BASE + p);
    if (res.status !== 200) return problem(p, `sitemap URL answers ${res.status}`);
    const locale = TRANSLATED.find((l) => p === `/${l}` || p.startsWith(`/${l}/`)) ?? DEFAULT_LOCALE;
    if (!res.html.includes(`<html lang="${locale}"`)) problem(p, 'wrong <html lang>');
    if (/<meta name="robots" content="noindex/.test(res.html)) problem(p, 'sitemap URL is noindex');
  });
}

// ---- Report --------------------------------------------------------------------------------
const unique = [...new Set(problems)];
console.log(`${BASE}: ${checked} pages (${pages.length} paths x ${LOCALES.length} languages), ${routes.length} routes, sitemap ${entries.length} URLs (${Object.entries(counts).map(([l, n]) => `${l} ${n}`).join(', ')})${FULL ? ', every sitemap URL fetched' : ''}`);
if (unique.length === 0) {
  console.log('No problems.');
} else {
  for (const line of unique) console.log(`  ✗ ${line}`);
  console.log(`${unique.length} problems.`);
  process.exitCode = 1;
}
