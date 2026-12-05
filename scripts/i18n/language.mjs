// Adding and filling a language (docs/translations.md has the whole workflow):
//
//   node scripts/i18n/language.mjs add de --name Deutsch [--intl de-DE] [--date-fns de]
//       adds the language to src/i18n/config.ts (not indexed yet) and src/i18n/locale-providers.tsx, and
//       creates src/i18n/locales/de/ with empty files and its provider
//   node scripts/i18n/language.mjs status de
//       what the language still lacks: interface messages, unit and category names, page copy, finder words
//   node scripts/i18n/language.mjs export de <dir>
//       the English of everything it lacks, as files to translate in place (values only; keys stay)
//   node scripts/i18n/language.mjs check de <file or dir> [...]
//       problems in translated work files (empty values, placeholders, list lengths), without merging
//   node scripts/i18n/language.mjs merge de <file or dir> [...]
//       puts translated files back into src/i18n/locales/de/ (by name: ui*, units*, categories*,
//       finder*, category-copy/*); entries with an empty value are skipped, keys starting with _ dropped
//
// The catalog test (src/lib/__tests__/i18n-catalog.test.ts) fails until the language is complete.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import createJiti from 'jiti';
import { extractMessages, mergeMessages, missingMessages, staleMessages } from './messages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = path.join(ROOT, 'src');
const CONFIG = path.join(SRC, 'i18n', 'config.ts');
const PROVIDERS = path.join(SRC, 'i18n', 'locale-providers.tsx');
const FORM_KEYS = ['nom', 'gen', 'nomPl', 'genPl', 'locPl'];
const COPY_FIELDS = ['title', 'heroTagline', 'description', 'intro'];

const localeDir = (locale) => path.join(SRC, 'i18n', 'locales', locale);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, value, indent = 1) => writeFileSync(file, `${JSON.stringify(value, null, indent)}\n`);
const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const withoutUnderscored = (object) => Object.fromEntries(Object.entries(object).filter(([key]) => !key.startsWith('_')));
const filled = (value) => typeof value === 'string' && value.trim() !== '';

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

// The site's TypeScript data, loaded once (jiti compiles it; @/ is src/).
let site;
function loadSite() {
  if (site) return site;
  const jiti = createJiti(fileURLToPath(import.meta.url), { alias: { '@': SRC }, interopDefault: true });
  const { unitData, CATEGORY_SECTIONS } = jiti(path.join(SRC, 'lib', 'unit-data.ts'));
  const { categoryInfoList } = jiti(path.join(SRC, 'lib', 'category-info.ts'));
  const { CATEGORY_KEYWORDS } = jiti(path.join(SRC, 'lib', 'category-keywords.ts'));
  const { LOCALES, LOCALE_INFO } = jiti(CONFIG);
  const { categoryCopyFile } = jiti(path.join(SRC, 'i18n', 'locale-bundle.ts'));
  site = { unitData, CATEGORY_SECTIONS, categoryInfoList, CATEGORY_KEYWORDS, LOCALES, LOCALE_INFO, categoryCopyFile };
  return site;
}

function requireLocale(locale) {
  const { LOCALES } = loadSite();
  if (!locale || locale === 'en' || !LOCALES.includes(locale)) {
    fail(`"${locale}" isn't a translated language in src/i18n/config.ts (run: node scripts/i18n/language.mjs add ${locale ?? '<code>'} --name <its own name>)`);
  }
}

/** A category page's copy file name (locale-bundle.ts categoryCopyFile, with .json). */
const copyFile = (slug) => `${loadSite().categoryCopyFile(slug)}.json`;

/** The files named, with directories expanded recursively. */
function expandInputs(inputs) {
  return inputs.flatMap(function expand(input) {
    return statSync(input).isDirectory() ? readdirSync(input).map((name) => path.join(input, name)).flatMap(expand) : [input];
  });
}

function sectionOf(category) {
  return loadSite().CATEGORY_SECTIONS.find((section) => section.categories.includes(category))?.name ?? 'Reference';
}

// ---- add ---------------------------------------------------------------------------------------

async function add(locale, options) {
  if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(locale ?? '')) fail('usage: language.mjs add <code> --name <own name> [--intl <BCP 47 tag>] [--date-fns <export>]');
  if (!options.name) fail('--name is required: the language\'s own name as the menu shows it ("Deutsch", "Français", "中文").');
  const config = readFileSync(CONFIG, 'utf8');
  const localesMatch = config.match(/export const LOCALES = \[([^\]]*)\] as const;/);
  if (!localesMatch) fail('src/i18n/config.ts: LOCALES not found');
  const existing = Array.from(localesMatch[1].matchAll(/'([^']+)'/g), (match) => match[1]);
  if (existing.includes(locale)) fail(`${locale} is already in LOCALES`);

  const maximized = new Intl.Locale(options.intl ?? locale).maximize();
  const intlLocale = options.intl ?? `${maximized.language}-${maximized.region}`;
  const decimalComma = new Intl.NumberFormat(intlLocale).formatToParts(1.5).find((part) => part.type === 'decimal')?.value === ',';

  const dateFnsLocales = await import('date-fns/locale');
  const [language, region] = intlLocale.split('-');
  const dateFns = options['date-fns'] ?? [`${language}${region ?? ''}`, language].find((name) => name in dateFnsLocales);
  if (!dateFns || !(dateFns in dateFnsLocales)) fail(`No date-fns locale for ${intlLocale}: pass --date-fns <export of date-fns/locale>`);

  // Not indexed until it's complete and reviewed (src/i18n/rollout.ts); the banner text is a placeholder to translate.
  const quoted = (text) => `'${text.replace(/'/g, "\\'")}'`;
  const suggestion = `{ text: ${quoted(`This page is available in ${options.name}.`)}, action: 'Open', dismiss: 'Dismiss' }`;
  const infoLine = `  ${/^[a-z]+$/.test(locale) ? locale : `'${locale}'`}: { name: ${quoted(options.name)}, intlLocale: '${intlLocale}', decimalComma: ${decimalComma}, ogLocale: '${intlLocale.replace('-', '_')}', indexed: false, suggestion: ${suggestion} },\n`;
  const updated = config
    .replace(localesMatch[0], `export const LOCALES = [${[...existing, locale].map((code) => `'${code}'`).join(', ')}] as const;`)
    .replace(/(export const LOCALE_INFO: Record<Locale, LocaleInfo> = \{\n(?:  .*\n)*?)(\};)/, `$1${infoLine}$2`);
  if (!updated.includes(infoLine)) fail('src/i18n/config.ts: LOCALE_INFO not found');

  const providers = readFileSync(PROVIDERS, 'utf8');
  const key = /^[a-z]+$/.test(locale) ? locale : `'${locale}'`;
  const providerLine = `  ${key}: React.lazy(() => import('@/i18n/locales/${locale}/provider')),\n`;
  const preloadLine = `  ${key}: dynamic(() => import('@/i18n/locales/${locale}/provider').then((module) => module.Preload)),\n`;
  const updatedProviders = providers
    .replace(/(const LOCALE_PROVIDERS[^=]*= \{\n(?:  .*\n)*?)(\};)/, `$1${providerLine}$2`)
    .replace(/(const LOCALE_PRELOADS[^=]*= \{\n(?:  .*\n)*?)(\};)/, `$1${preloadLine}$2`);
  if (!updatedProviders.includes(providerLine)) fail('src/i18n/locale-providers.tsx: LOCALE_PROVIDERS not found');
  if (!updatedProviders.includes(preloadLine)) fail('src/i18n/locale-providers.tsx: LOCALE_PRELOADS not found');

  const dir = localeDir(locale);
  if (existsSync(dir)) fail(`${path.relative(ROOT, dir)} already exists`);
  mkdirSync(path.join(dir, 'category-copy'), { recursive: true });
  writeFileSync(
    path.join(dir, 'index.ts'),
    `// ${options.name}. Everything its pages load with them (provider.tsx); category copy is read per page on the
// server (category-copy/<slug>.json, see getCategoryCopy in src/i18n/server.ts).
import type { LocaleBundle } from '@/i18n/locale-bundle';
import ui from './ui.json';
import units from './units.json';
import categories from './categories.json';
import finder from './finder.json';
import { ${dateFns} as dateLocale } from 'date-fns/locale';

const bundle: LocaleBundle = { locale: '${locale}', ui, units, categories, finder, dateLocale };

export default bundle;
`,
  );
  writeFileSync(
    path.join(dir, 'provider.tsx'),
    `'use client';

// The provider for pages under /${locale}/: the bundle is imported here, so it loads with those pages
// (in their first JavaScript, before hydration) and on no others.
import * as React from 'react';
import { LocaleProvider } from '@/i18n/locale-provider';
import bundle from './index';

export default function Provider({ children }: { children: React.ReactNode }) {
  return <LocaleProvider initialBundle={bundle}>{children}</LocaleProvider>;
}

// Rendered by next/dynamic in locale-providers.tsx only so that the server HTML tells the browser
// to download this module's chunk early. It renders nothing.
export function Preload() {
  return null;
}
`,
  );
  writeJson(path.join(dir, 'ui.json'), {});
  writeJson(path.join(dir, 'units.json'), {});
  writeJson(path.join(dir, 'categories.json'), { categories: {}, sections: {} });
  writeJson(path.join(dir, 'finder.json'), { connectors: [], fromWords: [], stopWords: [], perWords: [] });
  writeFileSync(CONFIG, updated);
  writeFileSync(PROVIDERS, updatedProviders);

  process.stdout.write(
    [
      `Added ${locale} (${options.name}): intlLocale ${intlLocale}, decimal ${decimalComma ? 'comma' : 'point'}, date-fns ${dateFns}.`,
      `  src/i18n/config.ts: LOCALES and LOCALE_INFO (indexed: false; translate its suggestion banner text there)`,
      `  src/i18n/locale-providers.tsx: LOCALE_PROVIDERS and LOCALE_PRELOADS`,
      `  ${path.relative(ROOT, dir)}/: index.ts, provider.tsx, ui.json, units.json, categories.json, finder.json, category-copy/`,
      `Its pages exist at /${locale}/... from now on, all noindex until indexed is set to true in config.ts.`,
      `Flag in the language menu: src/components/language-flag.tsx (add one if ${locale} has none there)`,
      `Next: node scripts/i18n/language.mjs export ${locale} <dir>   (then translate, merge, status; see docs/translations.md)`,
      '',
    ].join('\n'),
  );
}

// ---- status ------------------------------------------------------------------------------------

function lacks(locale) {
  const { unitData, CATEGORY_SECTIONS, categoryInfoList } = loadSite();
  const dir = localeDir(locale);
  const units = readJson(path.join(dir, 'units.json'));
  const meta = readJson(path.join(dir, 'categories.json'));
  const finder = readJson(path.join(dir, 'finder.json'));

  const missingUnits = [];
  let unitCount = 0;
  Object.entries(unitData).forEach(([category, data]) => {
    data.units.forEach((unit) => {
      // Bitcoin's currencies are Currency's units, named as there (src/i18n/unit-names.ts).
      if (unit.unitType === 'currency' && category !== 'Currency') return;
      unitCount += 1;
      const forms = units[category]?.[unit.symbol];
      if (!forms || FORM_KEYS.some((key) => !filled(forms[key]))) missingUnits.push({ category, unit });
    });
  });
  const missingCategories = Object.keys(unitData).filter((category) => {
    const entry = meta.categories?.[category];
    return !entry || !filled(entry.name) || !filled(entry.nameLower);
  });
  const missingSections = CATEGORY_SECTIONS.map((section) => section.name).filter((name) => !filled(meta.sections?.[name]));
  const missingCopy = categoryInfoList.filter((info) => {
    const file = path.join(dir, 'category-copy', copyFile(info.slug));
    if (!existsSync(file)) return true;
    const copy = readJson(file);
    return (
      COPY_FIELDS.some((key) => !filled(copy[key])) ||
      !filled(copy.seo?.title) ||
      !filled(copy.seo?.description) ||
      copy.quickTips?.length !== info.quickTips.length ||
      copy.useCases?.length !== info.useCases.length ||
      copy.faq?.length !== info.faq.length
    );
  });
  const missingFinder = ['connectors', 'perWords'].filter((key) => !(finder[key]?.length > 0));
  return { unitCount, missingUnits, missingCategories, missingSections, missingCopy, missingFinder, categoryCount: Object.keys(unitData).length, copyCount: categoryInfoList.length };
}

function status(locale) {
  requireLocale(locale);
  const { LOCALE_INFO } = loadSite();
  const messages = extractMessages();
  const missing = Object.keys(missingMessages(locale, { intlLocale: LOCALE_INFO[locale].intlLocale, messages }));
  const stale = staleMessages(locale, messages);
  const state = lacks(locale);
  const line = (label, lacking, total, extra = '') =>
    `${lacking === 0 ? 'done   ' : 'missing'}  ${label}: ${total - lacking}/${total}${extra}`;
  const report = [
    `${locale} (${LOCALE_INFO[locale].name})`,
    line('interface messages (ui.json)', missing.length, messages.size, stale.length ? `, ${stale.length} no longer used (merge drops them)` : ''),
    line('unit names (units.json)', state.missingUnits.length, state.unitCount),
    line('category names (categories.json)', state.missingCategories.length, state.categoryCount),
    line('section names (categories.json)', state.missingSections.length, loadSite().CATEGORY_SECTIONS.length),
    line('category page copy (category-copy/)', state.missingCopy.length, state.copyCount),
    `${state.missingFinder.length === 0 ? 'done   ' : 'missing'}  finder words (finder.json)${state.missingFinder.length ? `: no ${state.missingFinder.join(', ')}` : ''}`,
  ];
  const shared = sharedWords(locale);
  report.push(`${shared.length ? 'check  ' : 'done   '}  words two units share: ${shared.length}${shared.length ? ' (the earlier unit wins in the finder):' : ''}`);
  shared.forEach((line) => report.push(`           ${line}`));
  process.stdout.write(`${report.join('\n')}\n`);
}

/**
 * Words (name forms and aliases, lowercase) that two units of the language share, or that are an
 * English symbol of another unit. The finder reads such a word as the earlier unit (the chosen
 * language wins over English), so each one should be intended. Units with the same English symbol
 * in two categories (Typography's mm is Length's) share their names on purpose and aren't listed.
 */
function sharedWords(locale) {
  const { unitData } = loadSite();
  const units = readJson(path.join(localeDir(locale), 'units.json'));
  const owners = new Map();
  const symbols = new Map();
  Object.entries(unitData).forEach(([category, data]) => {
    data.units.forEach((unit) => {
      const key = unit.symbol.toLowerCase();
      if (!symbols.has(key)) symbols.set(key, `${category} ${unit.symbol}`);
    });
  });
  const lines = [];
  Object.entries(units).forEach(([category, bySymbol]) => {
    if (category === 'SI Prefixes') return;
    Object.entries(bySymbol).forEach(([symbol, forms]) => {
      const words = new Set([...FORM_KEYS.map((key) => forms[key]), ...(forms.aliases ?? [])].map((word) => word.toLocaleLowerCase().trim()));
      words.forEach((word) => {
        const owner = owners.get(word);
        if (owner && owner.symbol !== symbol) lines.push(`"${word}": ${owner.category} ${owner.symbol} and ${category} ${symbol}`);
        else if (!owner) owners.set(word, { category, symbol });
        const english = symbols.get(word);
        if (english && !english.endsWith(` ${symbol}`) && english.split(' ').slice(-1)[0].toLowerCase() !== symbol.toLowerCase()) {
          lines.push(`"${word}": ${category} ${symbol}, and the symbol of ${english}`);
        }
      });
    });
  });
  return lines;
}

// ---- check -------------------------------------------------------------------------------------

/** Problems in translated work files, without merging anything (for translators to run on their own files). */
function check(locale, inputs) {
  requireLocale(locale);
  const { unitData, categoryInfoList, LOCALE_INFO } = loadSite();
  const pluralCategories = new Intl.PluralRules(LOCALE_INFO[locale].intlLocale).resolvedOptions().pluralCategories;
  const messages = extractMessages();
  const placeholders = (text) => Array.from(String(text).matchAll(/\{(\w+)\}/g), (match) => match[1]).sort().join();
  const files = expandInputs(inputs);
  const problems = [];
  const note = (file, text) => problems.push(`${path.basename(path.dirname(file)) === 'category-copy' ? 'category-copy/' : ''}${path.basename(file)}: ${text}`);
  files.filter((file) => file.endsWith('.json')).forEach((file) => {
    let content;
    try {
      content = readJson(file);
    } catch (error) {
      return note(file, `doesn't parse: ${error.message}`);
    }
    const name = path.basename(file);
    if (path.basename(path.dirname(file)) === 'category-copy') {
      const info = categoryInfoList.find((entry) => copyFile(entry.slug) === name);
      if (!info) return note(file, 'no category page by that name');
      COPY_FIELDS.forEach((key) => { if (!filled(content[key])) note(file, `${key} is empty`); else if (content[key] === info[key]) note(file, `${key} is still English`); });
      if (!filled(content.seo?.title) || !filled(content.seo?.description)) note(file, 'seo title or description is empty');
      ['quickTips', 'useCases', 'faq'].forEach((key) => {
        if (content[key]?.length !== info[key].length) note(file, `${key} has ${content[key]?.length ?? 0} items, English has ${info[key].length}`);
      });
      (content.faq ?? []).forEach((item, index) => { if (!filled(item?.question) || !filled(item?.answer)) note(file, `faq ${index + 1} is incomplete`); });
    } else if (name.startsWith('ui')) {
      Object.entries(content).forEach(([key, value]) => {
        const entry = messages.get(key);
        if (!entry) return note(file, `not a message the source uses: ${key.slice(0, 60)}`);
        if (entry.plural) {
          if (typeof value !== 'object' || !value) return note(file, `needs plural forms (${pluralCategories.join(', ')}): ${key.slice(0, 60)}`);
          pluralCategories.forEach((category) => {
            if (!filled(value[category])) note(file, `no "${category}" form: ${key.slice(0, 60)}`);
            else if (![placeholders(key), placeholders(key.replace('{count}', ''))].includes(placeholders(value[category]))) note(file, `placeholders differ in "${category}": ${key.slice(0, 60)}`);
          });
        } else if (!filled(value)) {
          note(file, `empty: ${key.slice(0, 60)}`);
        } else if (placeholders(value) !== placeholders(key)) {
          note(file, `placeholders differ: ${key.slice(0, 60)} -> ${String(value).slice(0, 60)}`);
        }
      });
    } else if (name.startsWith('units')) {
      Object.entries(withoutUnderscored(content)).forEach(([category, bySymbol]) => {
        if (!unitData[category]) return note(file, `no category "${category}"`);
        Object.entries(withoutUnderscored(bySymbol)).forEach(([symbol, forms]) => {
          if (!unitData[category].units.some((unit) => unit.symbol === symbol)) return note(file, `no unit "${symbol}" in ${category}`);
          FORM_KEYS.forEach((key) => { if (!filled(forms[key])) note(file, `${category} ${symbol}: ${key} is empty`); });
          if (/[（）]/.test(FORM_KEYS.map((key) => forms[key] ?? '').join(''))) note(file, `${category} ${symbol}: use ASCII parentheses ( ), not （ ）`);
          (forms.aliases ?? []).forEach((alias) => {
            const short = /[\u3400-\u9fff]/.test(alias) ? alias.length < 1 : alias.length < 3;
            if (short) note(file, `${category} ${symbol}: alias "${alias}" is too short`);
            if (Object.values(unitData).some((data) => data.units.some((unit) => unit.symbol.toLowerCase() === alias.toLowerCase()))) note(file, `${category} ${symbol}: alias "${alias}" is a unit symbol`);
          });
        });
      });
    } else if (name.startsWith('categories')) {
      Object.entries(withoutUnderscored(content.categories ?? {})).forEach(([category, entry]) => {
        if (!unitData[category]) return note(file, `no category "${category}"`);
        if (!filled(entry.name) || !filled(entry.nameLower)) note(file, `${category}: name or nameLower is empty`);
      });
      Object.entries(withoutUnderscored(content.sections ?? {})).forEach(([section, value]) => { if (!filled(value)) note(file, `section ${section} is empty`); });
    } else if (name.startsWith('finder')) {
      if (!(content.connectors?.length > 0)) note(file, 'no connectors');
    } else {
      note(file, 'not a language file');
    }
  });
  process.stdout.write(problems.length ? `${problems.length} problems:\n${problems.join('\n')}\n` : `No problems in ${files.length} files.\n`);
  if (problems.length) process.exitCode = 1;
}

// ---- export ------------------------------------------------------------------------------------

/** What each of a unit's five forms is for, in this language's plural rules (unit-names.ts formForCount). */
function formsHelp(intlLocale) {
  const rules = new Intl.PluralRules(intlLocale);
  const samples = [1, 2, 3, 4, 5, 11, 21, 22, 25, 0, 1.5, 0.5, 1000000];
  const used = rules.resolvedOptions().pluralCategories;
  const after = (category) => {
    if (!used.includes(category)) return null;
    const numbers = samples.filter((n) => rules.select(n) === category).slice(0, 5);
    return numbers.length ? `after ${numbers.join(', ')}` : null;
  };
  const line = (key, category, polish) => {
    const counts = after(category);
    return counts
      ? `${key}: the form ${counts} ("5 kilograms"); Polish uses it for ${polish}`
      : `${key}: not chosen by this language's plural rules; repeat the plural (Polish: ${polish})`;
  };
  return [
    `nom: the singular as written mid-sentence (lowercase, unless the language capitalizes nouns); labels capitalize its first letter${after('one') ? `; also the form ${after('one')}` : ''}`,
    line('gen', 'other', 'fractions, genitive singular "1,5 kilograma"'),
    line('nomPl', 'few', '2-4, "2 kilogramy"'),
    line('genPl', 'many', '5 and up, "5 kilogramów"'),
    'locPl: the form after the language\'s word for "in" when it declines (Polish "w kilogramach"); otherwise the plural',
    'Every form is also a word the finder reads for this unit. aliases: other names people type for this unit only (a short or everyday name); never a unit symbol, never a word another unit could mean, nothing shorter than 3 letters (in Chinese, a single character only when it can mean nothing else: 瓦 for the watt, never 度).',
  ];
}

function exportSources(locale, outDir) {
  requireLocale(locale);
  if (!outDir) fail('usage: language.mjs export <code> <dir>');
  const { CATEGORY_KEYWORDS, LOCALE_INFO, unitData } = loadSite();
  const { intlLocale } = LOCALE_INFO[locale];
  const state = lacks(locale);
  mkdirSync(path.join(outDir, 'category-copy'), { recursive: true });
  const written = [];

  const ui = missingMessages(locale, { intlLocale });
  if (Object.keys(ui).length) {
    writeJson(path.join(outDir, 'ui.json'), ui);
    written.push(`ui.json (${Object.keys(ui).length} messages)`);
  }

  const bySection = new Map();
  state.missingUnits.forEach(({ category, unit }) => {
    const section = sectionOf(category);
    if (!bySection.has(section)) bySection.set(section, { _forms: formsHelp(intlLocale) });
    const file = bySection.get(section);
    file[category] ??= {};
    file[category][unit.symbol] = { _english: unit.name, ...Object.fromEntries(FORM_KEYS.map((key) => [key, ''])), aliases: [] };
  });
  bySection.forEach((content, section) => {
    const name = `units.${slugify(section)}.json`;
    writeJson(path.join(outDir, name), content);
    written.push(`${name} (${Object.values(content).filter((value) => !Array.isArray(value)).reduce((n, units) => n + Object.keys(units).length, 0)} units)`);
  });

  if (state.missingCategories.length || state.missingSections.length) {
    const categories = Object.fromEntries(
      state.missingCategories.map((category) => [
        category,
        { _english: unitData[category].name, _englishKeywords: CATEGORY_KEYWORDS[category] ?? [], name: '', nameLower: '', keywords: [] },
      ]),
    );
    const sections = Object.fromEntries(state.missingSections.map((name) => [name, '']));
    writeJson(path.join(outDir, 'categories.json'), {
      _help: 'name: as a label ("Length"); nameLower: mid-sentence ("length", German keeps "Länge"); keywords: other words people type to mean the category. Sections are the menu headings.',
      categories,
      sections,
    });
    written.push(`categories.json (${state.missingCategories.length} categories, ${state.missingSections.length} sections)`);
  }

  state.missingCopy.forEach((info) => {
    writeJson(
      path.join(outDir, 'category-copy', copyFile(info.slug)),
      {
        title: info.title,
        heroTagline: info.heroTagline,
        description: info.description,
        intro: info.intro,
        quickTips: info.quickTips,
        useCases: info.useCases,
        seo: { title: info.seo.title, description: info.seo.description },
        faq: info.faq.map(({ question, answer }) => ({ question, answer })),
      },
      2,
    );
  });
  if (state.missingCopy.length) written.push(`category-copy/ (${state.missingCopy.length} pages)`);

  if (state.missingFinder.length) {
    writeJson(path.join(outDir, 'finder.json'), {
      _help: {
        connectors: 'words between the two units, as English "to"/"in" (Polish: na, w, do)',
        fromWords: 'a word before the from-unit that is ignored (Polish "z" in "z kg na lb")',
        stopWords: 'words and phrases ignored anywhere in a query ("how many", "convert": Polish "ile to", "przelicz")',
        perWords: 'the word joining a unit name\'s parts as "per" does ("liter per 100 km"; Polish "na")',
        exactCase: 'optional: a word that means a unit only in this exact case ({ "KM": "PS" }: Polish horsepower, while km stays km)',
        compoundTokens: 'optional: the words for ft, in, lb, oz, h, min, s in mixed amounts ("5 ft 7 in"), by symbol',
      },
      connectors: [],
      fromWords: [],
      stopWords: [],
      perWords: [],
      exactCase: {},
      compoundTokens: { ft: [], in: [], lb: [], oz: [], h: [], min: [], s: [] },
    });
    written.push('finder.json');
  }

  process.stdout.write(written.length ? `Wrote to ${outDir}:\n  ${written.join('\n  ')}\n` : `${locale} lacks nothing.\n`);
}

// ---- merge -------------------------------------------------------------------------------------

function mergeUnits(locale, additions) {
  const { unitData } = loadSite();
  const file = path.join(localeDir(locale), 'units.json');
  const current = readJson(file);
  let added = 0;
  Object.entries(withoutUnderscored(additions)).forEach(([category, bySymbol]) => {
    if (!unitData[category]) return process.stderr.write(`units: no category "${category}", skipped\n`);
    Object.entries(withoutUnderscored(bySymbol)).forEach(([symbol, forms]) => {
      if (!unitData[category].units.some((unit) => unit.symbol === symbol)) return process.stderr.write(`units: no unit "${symbol}" in ${category}, skipped\n`);
      if (FORM_KEYS.some((key) => !filled(forms[key]))) return process.stderr.write(`units: ${category} ${symbol} has an empty form, skipped\n`);
      const aliases = (forms.aliases ?? []).filter(filled);
      current[category] ??= {};
      current[category][symbol] = { ...Object.fromEntries(FORM_KEYS.map((key) => [key, forms[key].trim()])), ...(aliases.length ? { aliases } : {}) };
      added += 1;
    });
  });
  // In unit-data's order, so the file reads like the data.
  const ordered = {};
  Object.entries(unitData).forEach(([category, data]) => {
    data.units.forEach((unit) => {
      const forms = current[category]?.[unit.symbol];
      if (forms) (ordered[category] ??= {})[unit.symbol] = forms;
    });
  });
  writeJson(file, ordered);
  return `units.json: ${added} units`;
}

function mergeCategories(locale, additions) {
  const { unitData, CATEGORY_SECTIONS } = loadSite();
  const file = path.join(localeDir(locale), 'categories.json');
  const current = readJson(file);
  let added = 0;
  Object.entries(withoutUnderscored(additions.categories ?? {})).forEach(([category, entry]) => {
    if (!unitData[category]) return process.stderr.write(`categories: no category "${category}", skipped\n`);
    if (!filled(entry.name) || !filled(entry.nameLower)) return process.stderr.write(`categories: ${category} has no name, skipped\n`);
    current.categories[category] = { name: entry.name.trim(), nameLower: entry.nameLower.trim(), keywords: (entry.keywords ?? []).filter(filled) };
    added += 1;
  });
  Object.entries(withoutUnderscored(additions.sections ?? {})).forEach(([section, name]) => {
    if (filled(name)) current.sections[section] = name.trim();
  });
  const categories = Object.fromEntries(Object.keys(unitData).filter((category) => current.categories[category]).map((category) => [category, current.categories[category]]));
  const sections = Object.fromEntries(CATEGORY_SECTIONS.map(({ name }) => name).filter((name) => current.sections[name]).map((name) => [name, current.sections[name]]));
  writeJson(file, { categories, sections });
  return `categories.json: ${added} categories, ${Object.keys(sections).length} sections in all`;
}

function mergeFinder(locale, additions) {
  const file = path.join(localeDir(locale), 'finder.json');
  const current = readJson(file);
  ['connectors', 'fromWords', 'stopWords', 'perWords'].forEach((key) => {
    const words = (additions[key] ?? []).filter(filled);
    if (words.length) current[key] = words;
  });
  if (additions.exactCase && Object.keys(additions.exactCase).length) current.exactCase = additions.exactCase;
  const tokens = Object.fromEntries(Object.entries(additions.compoundTokens ?? {}).map(([symbol, words]) => [symbol, words.filter(filled)]).filter(([, words]) => words.length));
  if (Object.keys(tokens).length) current.compoundTokens = tokens;
  writeJson(file, current);
  return 'finder.json';
}

function mergeCopy(locale, file) {
  const { categoryInfoList } = loadSite();
  const info = categoryInfoList.find((entry) => copyFile(entry.slug) === path.basename(file));
  if (!info) return process.stderr.write(`category-copy: no category page for ${path.basename(file)}, skipped\n`), null;
  const copy = readJson(file);
  const problems = [
    ...COPY_FIELDS.filter((key) => !filled(copy[key])),
    ...(!filled(copy.seo?.title) || !filled(copy.seo?.description) ? ['seo'] : []),
    ...['quickTips', 'useCases', 'faq'].filter((key) => copy[key]?.length !== info[key].length),
  ];
  if (problems.length) return process.stderr.write(`category-copy: ${path.basename(file)} lacks ${problems.join(', ')}, skipped\n`), null;
  writeJson(path.join(localeDir(locale), 'category-copy', path.basename(file)), copy, 2);
  return path.basename(file);
}

function merge(locale, inputs) {
  requireLocale(locale);
  if (!inputs.length) fail('usage: language.mjs merge <code> <file or dir> [...]');
  const files = expandInputs(inputs);
  const done = [];
  const copies = [];
  files.filter((file) => file.endsWith('.json')).forEach((file) => {
    const name = path.basename(file);
    if (path.basename(path.dirname(file)) === 'category-copy') {
      const merged = mergeCopy(locale, file);
      if (merged) copies.push(merged);
    } else if (name.startsWith('ui')) {
      done.push(`ui.json: ${mergeMessages(locale, readJson(file))} entries in all (from ${name})`);
    } else if (name.startsWith('units')) {
      done.push(`${mergeUnits(locale, readJson(file))} (from ${name})`);
    } else if (name.startsWith('categories')) {
      done.push(`${mergeCategories(locale, readJson(file))} (from ${name})`);
    } else if (name.startsWith('finder')) {
      done.push(`${mergeFinder(locale, readJson(file))} (from ${name})`);
    } else {
      process.stderr.write(`${name}: not a language file (ui*, units*, categories*, finder*, category-copy/*), skipped\n`);
    }
  });
  if (copies.length) done.push(`category-copy/: ${copies.length} pages`);
  process.stdout.write(`${done.join('\n')}\n`);
}

// ---- command line ------------------------------------------------------------------------------

const [command, locale, ...rest] = process.argv.slice(2);
const options = {};
const positional = [];
for (let index = 0; index < rest.length; index += 1) {
  if (rest[index].startsWith('--')) options[rest[index].slice(2)] = rest[++index];
  else positional.push(rest[index]);
}

if (command === 'add') await add(locale, options);
else if (command === 'status') status(locale);
else if (command === 'export') exportSources(locale, positional[0]);
else if (command === 'merge') merge(locale, positional);
else if (command === 'check') check(locale, positional);
else fail('usage: language.mjs add|status|export|merge <code> … (see the top of scripts/i18n/language.mjs)');
