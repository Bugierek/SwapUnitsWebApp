#!/usr/bin/env node
/**
 * Adds a new unit category across the codebase: the UnitCategory type, its units, display order,
 * menu section and presets (unit-data), default pair, finder keywords and default targets, icon,
 * page copy and sources. Runs lint and prints the follow-up checklist.
 *
 * Usage:
 *   node scripts/automation/add-category.mjs path/to/config.json [--yes]
 *
 * See scripts/automation/examples/add-category-luminance.json for the config shape and
 * docs/conversion-pair-automation.md for the workflow. Units for an existing category go through
 * add-conversion-pair.mjs instead.
 */

import fs from 'node:fs';
import path from 'node:path';
import { confirmYes, escapeForRegExp, runLint } from './lib.mjs';

const CONFIG_PATH = process.argv[2];
const SKIP_CONFIRM = process.argv.includes('--yes');

if (!CONFIG_PATH) {
  console.error('Usage: node scripts/automation/add-category.mjs path/to/config.json [--yes]');
  process.exit(1);
}

const repoRoot = process.cwd();
const config = JSON.parse(fs.readFileSync(path.resolve(repoRoot, CONFIG_PATH), 'utf8'));

// ---------------------------------------------------------------------------------------------
// Validation: everything a category needs, before any file changes.
// ---------------------------------------------------------------------------------------------

const fail = (message) => {
  console.error(`✖ ${message}`);
  process.exit(1);
};

const { category, section, sectionAfter, icon, units = [], defaultPair, presets = [], keywords = [], unitTargets = {}, sources = [], copy } = config;
const name = config.name ?? category;

// Source builders, read from conversion-sources.ts (sp811B9 and the rest): a source may name one
// instead of spelling out its title, organization and URL ({ "builder": "sp811B9", "quantity":
// "Viscosity, Dynamic", ... }). `quantity`: the builder takes the quantity first, as sp811B9 does.
const sourcesPath = 'src/lib/conversion-sources.ts';
const SOURCE_BUILDERS = Object.fromEntries(
  Array.from(fs.readFileSync(path.resolve(repoRoot, sourcesPath), 'utf8').matchAll(/^const (sp\w+) = \((quantity: string, )?details/gm), (match) => [
    match[1],
    { quantity: Boolean(match[2]) },
  ]),
);

if (!category || !/^[A-Z][A-Za-z ]+$/.test(category)) fail('category must be a name like "Luminance" or "Mass Flow Rate".');
if (!section) fail('section is required (an existing CATEGORY_SECTIONS name, or a new one).');
if (!icon || !/^[A-Z][A-Za-z0-9]+$/.test(icon)) fail('icon must be a lucide-react icon name, e.g. "Lamp".');
if (units.length < 2) fail('a category needs at least two units.');

const symbols = units.map((unit) => unit.symbol);
if (new Set(symbols).size !== symbols.length) fail('unit symbols must be unique within the category.');
units.forEach((unit) => {
  if (!unit.name || !unit.symbol || !unit.factorExpression) fail(`unit ${JSON.stringify(unit)} needs name, symbol and factorExpression.`);
});
// The base unit is the first unit with factor "1" (units sort stably by factor, and unit pages take
// the first factor-1 unit as the reference). Another unit of the same size (Δ°C next to ΔK) is
// allowed only when `baseUnit` says which one is the base and lists it first.
const factorOne = units.filter((unit) => unit.factorExpression.trim() === '1');
if (factorOne.length === 0) fail('one unit must have factorExpression "1": the base unit the others are defined in.');
if (factorOne.length > 1 && factorOne[0].symbol !== config.baseUnit) {
  fail(`${factorOne.map((unit) => unit.symbol).join(' and ')} all have factor 1: set "baseUnit" to the base and list it first.`);
}
const hasSymbol = (symbol) => symbols.includes(symbol);
if (!defaultPair || !hasSymbol(defaultPair.fromUnit) || !hasSymbol(defaultPair.toUnit) || defaultPair.fromUnit === defaultPair.toUnit) {
  fail('defaultPair must name two different units of the category.');
}
presets.forEach((preset) => {
  if (!hasSymbol(preset.fromUnit) || !hasSymbol(preset.toUnit) || !preset.name) fail(`preset ${JSON.stringify(preset)} must name two units and a title.`);
});
Object.entries(unitTargets).forEach(([symbol, targets]) => {
  if (!hasSymbol(symbol) || !targets.every(hasSymbol)) fail(`unitTargets.${symbol} must name units of the category.`);
});
// A target the default pair already gives is left out: getDefaultTargetUnit falls back to the pair's
// toUnit (its fromUnit for the toUnit itself).
const fallbackTarget = (symbol) => (symbol === defaultPair.toUnit ? defaultPair.fromUnit : defaultPair.toUnit);
const ownTargets = Object.entries(unitTargets).filter(([symbol, targets]) => targets[0] !== fallbackTarget(symbol));
if (sources.length === 0) fail('at least one source is required: the page that defines these units.');
sources.forEach((source) => {
  const builder = source.builder ? SOURCE_BUILDERS[source.builder] : null;
  if (source.builder && !builder) fail(`source ${source.id ?? '?'}: unknown builder ${source.builder} (${Object.keys(SOURCE_BUILDERS).join(', ')}).`);
  const required = builder ? ['id', 'summary', ...(builder.quantity ? ['quantity'] : [])] : ['id', 'title', 'organization', 'url', 'summary'];
  required.forEach((field) => {
    if (!source[field]) fail(`source ${source.id ?? '?'} needs ${field}.`);
  });
  if (!builder && !source.url.startsWith('https://')) fail(`source ${source.id} must have an https URL.`);
  (source.appliesToUnits ?? []).forEach((symbol) => {
    if (!hasSymbol(symbol)) fail(`source ${source.id} names ${symbol}, which is not a unit of the category.`);
  });
});

const typesPath = 'src/types/index.ts';
if (new RegExp(`\\|\\s*'${category}'`).test(fs.readFileSync(path.resolve(repoRoot, typesPath), 'utf8'))) {
  fail(`${category} is already a UnitCategory. Add units with add-conversion-pair.mjs.`);
}

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

const log = [];
// Keys are always quoted: add-conversion-pair.mjs finds category blocks by "'<Category>': ".
const q = (value) => `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const list = (values) => `[${values.map(q).join(', ')}]`;

// Edits are applied to in-memory copies and written only once every one has succeeded, so a missing
// anchor leaves no half-added category behind.
const pending = new Map();
function updateFile(relativePath, updater) {
  const current = pending.get(relativePath) ?? fs.readFileSync(path.resolve(repoRoot, relativePath), 'utf8');
  const updated = updater(current);
  if (updated === current) throw new Error(`${relativePath}: nothing changed`);
  pending.set(relativePath, updated);
}
function writePending() {
  pending.forEach((text, relativePath) => {
    fs.writeFileSync(path.resolve(repoRoot, relativePath), text);
    log.push(`Updated ${relativePath}`);
  });
}

/** Inserts `text` before the first `anchor` found after `from` (or the start). */
function insertBefore(source, anchor, text, from) {
  const start = from === undefined ? 0 : source.indexOf(from);
  if (start < 0) throw new Error(`anchor not found: ${from}`);
  const index = source.indexOf(anchor, start);
  if (index < 0) throw new Error(`anchor not found: ${anchor}`);
  return source.slice(0, index) + text + source.slice(index);
}

// ---------------------------------------------------------------------------------------------
// Edits
// ---------------------------------------------------------------------------------------------

function applyEdits() {
  // 1. The UnitCategory union.
  updateFile(typesPath, (text) => {
    const start = text.indexOf('export type UnitCategory =');
    const end = text.indexOf(';', start);
    if (start < 0 || end < 0) throw new Error('UnitCategory union not found');
    return `${text.slice(0, end)}\n  | ${q(category)}${text.slice(end)}`;
  });

  // 2. unit-data: units, display order, menu section, presets.
  updateFile('src/lib/unit-data.ts', (text) => {
    const unitLines = units
      .map((unit) => {
        const unitType = unit.unitType ? `, unitType: ${q(unit.unitType)}` : '';
        return `      { name: ${q(unit.name)}, symbol: ${q(unit.symbol)}, factor: ${unit.factorExpression}${unitType} },`;
      })
      .join('\n');
    const block = `  ${q(category)}: {\n    name: ${q(name)},\n    units: [\n${unitLines}\n    ].sort((a, b) => a.factor - b.factor),\n  },\n`;
    let next = insertBefore(text, '\n};\n', `\n${block.trimEnd()}`, 'export const unitData: Record<UnitCategory, UnitData> = {');

    // Appended: the finder's order, where newer categories come last.
    next = insertBefore(next, '\n];', `\n  ${q(category)},`, 'export const categoryDisplayOrder');

    // An existing section gets the category appended; a new one goes after `sectionAfter`, or
    // before Money.
    const sectionLine = (sectionName) => new RegExp(`(\\{ name: ${escapeForRegExp(q(sectionName))}, categories: \\[[^\\]]*)\\]`);
    const newSection = `  { name: ${q(section)}, categories: [${q(category)}] },\n`;
    if (sectionLine(section).test(next)) {
      next = next.replace(sectionLine(section), `$1, ${q(category)}]`);
    } else if (sectionAfter) {
      const afterLine = new RegExp(`\\n  \\{ name: ${escapeForRegExp(q(sectionAfter))}, categories: \\[[^\\]]*\\] \\},\\n`);
      if (!afterLine.test(next)) throw new Error(`sectionAfter: no section ${sectionAfter}`);
      next = next.replace(afterLine, (line) => `${line}${newSection}`);
    } else {
      next = insertBefore(next, "  { name: 'Money'", newSection, 'export const CATEGORY_SECTIONS');
    }

    if (presets.length > 0) {
      const presetLines = presets
        .map((preset) => `  { category: ${q(category)}, fromUnit: ${q(preset.fromUnit)}, toUnit: ${q(preset.toUnit)}, name: ${q(preset.name)} },\n`)
        .join('');
      next = insertBefore(next, '\n];', `\n${presetLines.trimEnd()}`, 'export const allPresets');
    }
    return next;
  });

  // 3. Default pair.
  updateFile('src/lib/category-defaults.ts', (text) =>
    insertBefore(text, '\n};\n', `\n  ${q(category)}: { fromUnit: ${q(defaultPair.fromUnit)}, toUnit: ${q(defaultPair.toUnit)} },`, 'const CATEGORY_DEFAULT_PAIRS'),
  );

  // 4. Finder keywords (always written, even empty, so the category is easy to find later).
  updateFile('src/lib/category-keywords.ts', (text) => insertBefore(text, '\n};', `\n  ${q(category)}: ${list(keywords)},`, 'export const CATEGORY_KEYWORDS'));

  // 5. Default targets for single-unit finder queries.
  if (ownTargets.length < Object.keys(unitTargets).length) {
    log.push(`Left out unitTargets the default pair already gives: ${Object.keys(unitTargets).filter((symbol) => !ownTargets.some(([own]) => own === symbol)).join(', ')}`);
  }
  if (ownTargets.length > 0) {
    updateFile('src/lib/conversion-query-parser.ts', (text) => {
      const lines = ownTargets.map(([symbol, targets]) => `    ${q(symbol)}: ${list(targets)},`).join('\n');
      return insertBefore(text, '\n};\n', `\n  ${q(category)}: {\n${lines}\n  },`, 'const UNIT_SPECIFIC_TARGETS');
    });
  }

  // 6. Icon: an entry in CATEGORY_ICONS (a Record over UnitCategory, so tsc flags a missing one).
  updateFile('src/components/unit-icon.tsx', (text) => {
    let next = text;
    if (!new RegExp(`^\\s+${icon},$`, 'm').test(next)) next = insertBefore(next, '  type LucideIcon,', `  ${icon},\n`);
    return insertBefore(next, '\n};', `\n  ${q(category)}: ${icon},`, 'const CATEGORY_ICONS');
  });

  // 7. Page copy: as given, or TODO placeholders that unit-data.test.ts rejects until replaced.
  updateFile('src/lib/category-info.ts', (text) => {
    const c = copy ?? {};
    const todo = (what) => `TODO: ${what}`;
    const faq = (c.faq ?? [{ question: todo('a question people ask'), answer: todo('its answer, with exact numbers') }])
      .map((item) => `      {\n        question: ${q(item.question)},\n        answer: ${q(item.answer)},\n      },`)
      .join('\n');
    const block = [
      `  ${q(category)}: {`,
      `    title: ${q(c.title ?? `${name} Converter & Reference`)},`,
      `    heroTagline: ${q(c.heroTagline ?? todo('one line on what the page converts'))},`,
      `    description: ${q(c.description ?? todo('what the quantity is and which units the page relates'))},`,
      `    intro: ${q(c.intro ?? todo('who uses which units, ending "All units below convert through the <base unit>."'))},`,
      `    quickTips: ${list(c.quickTips ?? [todo('three tips with exact numbers')])},`,
      `    useCases: ${list(c.useCases ?? [todo('three use cases')])},`,
      '    seo: {',
      `      title: ${q(c.seo?.title ?? `${name} Converter`)},`,
      `      description: ${q(c.seo?.description ?? todo('the meta description'))},`,
      `      keywords: ${list(c.seo?.keywords ?? [])},`,
      '    },',
      '    faq: [',
      faq,
      '    ],',
      '  },',
    ].join('\n');
    return insertBefore(text, '\n};\n', `\n${block}`, 'const baseCategoryInfo');
  });

  // 8. Sources, as given: each must have been read on the cited page.
  updateFile(sourcesPath, (text) => {
    const entries = sources
      .map((source) => {
        const applies = source.appliesToUnits?.length ? `\n      appliesToUnits: ${list(source.appliesToUnits)},` : '';
        if (source.builder) {
          const quantity = SOURCE_BUILDERS[source.builder].quantity ? `${q(source.quantity)}, ` : '';
          return `    ${source.builder}(${quantity}{\n      id: ${q(source.id)},\n      summary: ${q(source.summary)},${applies}\n    }),`;
        }
        return `    {\n      id: ${q(source.id)},\n      title: ${q(source.title)},\n      organization: ${q(source.organization)},\n      url: ${q(source.url)},\n      summary: ${q(source.summary)},${applies}\n    },`;
      })
      .join('\n');
    return insertBefore(text, '\n};\n', `\n  ${q(category)}: [\n${entries}\n  ],`, 'const categorySources');
  });
}

// ---------------------------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------------------------

console.log(`\nSources for ${category} (each must have been read on the page and say what it states):`);
sources.forEach((source) => {
  const where = source.builder
    ? `${source.builder}(${SOURCE_BUILDERS[source.builder].quantity ? q(source.quantity) : ''}) from ${sourcesPath}`
    : `${source.title} — ${source.url}`;
  console.log(`  • ${where}\n    ${source.summary}`);
});
if (!SKIP_CONFIRM && !(await confirmYes('\nType YES to confirm the sources and apply the edits: '))) {
  fail('Not confirmed; nothing changed.');
}

try {
  applyEdits();
} catch (error) {
  fail(`${error.message} (nothing was written)`);
}
writePending();

console.log('\n' + log.map((line) => `  ${line}`).join('\n'));
console.log('\nRunning npm run lint …');
if (runLint(repoRoot) !== 0) fail('Lint failed; fix it before continuing.');

console.log(`
Follow-up checklist for ${category}:
  • ${copy ? 'Review the page copy' : 'Write the page copy in src/lib/category-info.ts (the TODO fields fail unit-data.test.ts until replaced)'}.
  • Add exact-value cases for every unit to src/lib/__tests__/unit-values.test.ts.
  • Add the base unit to the reference-units list in src/lib/__tests__/unit-pages.test.ts.
  • Names without a plural that don't end in s, x or z (like "stone", "torr")? Add them to unit-label.ts and unit-label.test.ts.
  • Symbols that clash with existing units or words: add finder rules and cases to finder-regression.test.ts.
  • Run npx tsc --noEmit, npm run lint, npm test, and the finder snapshot against the previous code.
  • Check the converter menus, the category page, a pair page and /units in the browser.
`);
