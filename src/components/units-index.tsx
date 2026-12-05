"use client";

import * as React from 'react';
import Link from '@/i18n/link';
import { ArrowRight, Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { UnitIcon } from '@/components/unit-icon';
import { squashNotation } from '@/lib/notation-text';
import { cn } from '@/lib/utils';
import { LOCALE_INFO } from '@/i18n/config';
import { msg } from '@/i18n/translate';
import { renderTemplate } from '@/i18n/render-template';
import { useLocale, useNames, useNumbers, useT } from '@/i18n/hooks';
import type { Translator } from '@/i18n/translate';

export type UnitsIndexRow = {
  /** The unit page, also the row's key. */
  href: string;
  /** Position in category display order, then the category's own unit order (the map's order). */
  order: number;
  name: string;
  symbol: string;
  /** Other ways of writing the unit (alsoWrittenAs). */
  notations: string[];
  category: string;
  categoryName: string;
  categoryHref: string;
  /** "1 ft = 0.3048 m", or null for the reference unit (and a currency without today's rate). */
  definition: string | null;
  isReference: boolean;
  /** "ECB reference rate, …", "Reference unit for electric vehicles", as a message and its values. */
  note: { text: string; vars?: Record<string, string> } | null;
  target: { symbol: string; name: string; href: string };
};

export type UnitsIndexCategory = {
  value: string;
  label: string;
  /** The category's converter page. */
  href: string;
  /** The pair the category's converter opens with. */
  defaultPair: { from: string; to: string; href: string } | null;
  /** How many currencies the category converts to besides its own units (Bitcoin), else 0. */
  currencies: number;
};

export type UnitsIndexSection = { name: string; categories: UnitsIndexCategory[] };

type UnitsIndexProps = {
  /** Sorted by name. */
  rows: UnitsIndexRow[];
  /** The converter menus' sections (CATEGORY_SECTIONS), in order, each with its categories. */
  sections: UnitsIndexSection[];
};

type View = 'map' | 'az';

const VIEWS: Array<{ id: View; label: string }> = [
  { id: 'map', label: msg('By category') },
  { id: 'az', label: msg('A–Z') },
];

const ALL_CATEGORIES = 'all';

// English names group under A–Z (anything else under #); another language's names under their own
// first letter.
const letterOf = (name: string, translated: boolean): string => {
  const first = name.charAt(0).toLocaleUpperCase();
  return (translated ? /\p{L}/u : /[A-Z]/).test(first) ? first : '#';
};

const letterId = (letter: string) => `units-${letter === '#' ? 'other' : letter}`;

const countLabel = (t: Translator, category: string, count: number): string =>
  category === 'Currency'
    ? t.plural(count, '{count} currency', '{count} currencies')
    : t.plural(count, '{count} unit', '{count} units');

// Both views are in the server HTML (the inactive one hidden), and the filter applies to both.
// Typed text is matched the way the finder evens out notations ("m2" finds m², "nm" finds N·m),
// against name, symbol, notations and category, so a category's name lists all of its units. Links
// don't prefetch: the page links about 400 pages, which Next would download as they scroll into view.
export function UnitsIndex({ rows, sections }: UnitsIndexProps) {
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState(ALL_CATEGORIES);
  const [view, setView] = React.useState<View>('map');
  const t = useT();
  const names = useNames();
  const { locale } = useLocale();

  // The server sorts by English name; another language sorts by its own names. Names in the chosen
  // language are searchable too (English always is).
  const displayRows = React.useMemo(() => {
    if (locale === 'en') return rows;
    const collator = new Intl.Collator(LOCALE_INFO[locale].intlLocale, { sensitivity: 'base' });
    const label = (row: UnitsIndexRow) => names.unit(row.category, row.symbol, row.name);
    return [...rows].sort(
      (a, b) => collator.compare(label(a), label(b)) || collator.compare(names.category(a.category, a.categoryName), names.category(b.category, b.categoryName)),
    );
  }, [rows, locale, names]);

  const searchKeys = React.useMemo(
    () =>
      displayRows.map((row) => {
        const texts = [row.name, row.symbol, ...row.notations, row.categoryName];
        if (locale !== 'en') texts.push(names.unit(row.category, row.symbol, row.name), names.category(row.category, row.categoryName));
        return texts.map(squashNotation);
      }),
    [displayRows, locale, names],
  );

  const unitTotals = React.useMemo(() => {
    const totals = new Map<string, number>();
    rows.forEach((row) => totals.set(row.category, (totals.get(row.category) ?? 0) + 1));
    return totals;
  }, [rows]);

  const visibleRows = React.useMemo(() => {
    const squashed = squashNotation(query.trim());
    return displayRows.filter(
      (row, index) =>
        (category === ALL_CATEGORIES || row.category === category) &&
        (squashed === '' || searchKeys[index].some((key) => key.includes(squashed))),
    );
  }, [displayRows, searchKeys, query, category]);

  const isFiltered = visibleRows.length !== rows.length;


  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card p-4 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">{t('Filter units')}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('Filter by name or symbol: pound, m2, N·m')}
            className="pl-9"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <label className="md:w-52">
          <span className="sr-only">{t('Category')}</span>
          <select
            name="category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-10 w-full rounded-md border border-input bg-[hsl(var(--control-background))] px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
          >
            <option value={ALL_CATEGORIES}>{t('All categories')}</option>
            {sections.map((section) => (
              <optgroup key={section.name} label={names.section(section.name)}>
                {section.categories.map((option) => (
                  <option key={option.value} value={option.value}>
                    {names.category(option.value, option.label)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="flex items-center justify-between gap-3">
          <div role="group" aria-label={t('View')} className="inline-flex shrink-0 rounded-lg border border-border/60 bg-background p-0.5">
            {VIEWS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={view === option.id}
                onClick={() => setView(option.id)}
                className={cn(
                  'h-9 rounded-md px-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  view === option.id ? 'bg-primary/10 text-primary-text' : 'text-muted-foreground hover:text-primary-text',
                )}
              >
                {t(option.label)}
              </button>
            ))}
          </div>
          <p className="shrink-0 text-sm text-muted-foreground md:w-28 md:text-right" aria-live="polite">
            {isFiltered
              ? t('{count} of {total}', { count: visibleRows.length, total: rows.length })
              : t.plural(rows.length, '{count} unit', '{count} units')}
          </p>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <p className="rounded-2xl border border-border/60 bg-card px-4 py-6 text-sm text-muted-foreground">
          {category !== ALL_CATEGORIES
            ? t('No unit matches "{query}" in this category.', { query: query.trim() })
            : t('No unit matches "{query}".', { query: query.trim() })}{' '}
          {renderTemplate(t.template(msg('For a unit built from others, such as kN/cm² or L/min, try the {link}.')), {
            link: (
              <Link href="/compound-unit-converter" className="font-semibold text-primary-text transition hover:text-primary-text/80">
                {t('compound unit converter')}
              </Link>
            ),
          })}
        </p>
      ) : (
        <>
          <div hidden={view !== 'map'}>
            <UnitsMap rows={visibleRows} sections={sections} unitTotals={unitTotals} isFiltered={isFiltered} />
          </div>
          <div hidden={view !== 'az'}>
            <UnitsTable rows={visibleRows} translated={locale !== 'en'} />
          </div>
        </>
      )}
    </div>
  );
}

// Tree lines: each list draws a short top segment from its parent, and each item its own trunk
// (::before) with a stub (::after), so the last visible item of a level ends that level's line at
// its stub. Levels add their colour, stub offset and last-item height.
const TREE_LIST = "relative pt-1 before:absolute before:left-0 before:top-0 before:h-1 before:border-l-2 before:content-['']";
const TREE_ITEM =
  "relative pl-6 before:absolute before:inset-y-0 before:left-0 before:border-l-2 before:content-[''] after:absolute after:left-0 after:w-5 after:border-t-2 after:content-[''] last:before:bottom-auto";

// The map: SwapUnits as the root, then the sections (the converter menus' CATEGORY_SECTIONS), then one
// branch per category with its units as links to their pages, in the category's own order. The base
// unit (the one the others are defined in) is filled.
function UnitsMap({
  rows,
  sections,
  unitTotals,
  isFiltered,
}: {
  rows: UnitsIndexRow[];
  sections: UnitsIndexSection[];
  unitTotals: Map<string, number>;
  isFiltered: boolean;
}) {
  const t = useT();
  const names = useNames();
  // The sections and categories with a visible unit, each category's units in its own order.
  const visibleSections = React.useMemo(() => {
    const byCategory = new Map<string, UnitsIndexRow[]>();
    rows.forEach((row) => {
      const units = byCategory.get(row.category);
      if (units) units.push(row);
      else byCategory.set(row.category, [row]);
    });
    return sections
      .map((section) => ({
        name: section.name,
        branches: section.categories.flatMap((option) => {
          const units = byCategory.get(option.value);
          return units ? [{ option, units: [...units].sort((a, b) => a.order - b.order) }] : [];
        }),
      }))
      .filter((section) => section.branches.length > 0);
  }, [rows, sections]);

  const categoryCount = visibleSections.reduce((sum, section) => sum + section.branches.length, 0);

  return (
    <div className="rounded-2xl border border-border/60 bg-card px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="inline-flex flex-col rounded-xl bg-primary px-4 py-2 text-primary-foreground shadow-sm">
          <span className="text-base font-semibold leading-tight">SwapUnits</span>
          <span className="text-xs text-primary-foreground/80">
            {t.plural(categoryCount, '{count} category', '{count} categories')} · {t.plural(rows.length, '{count} unit', '{count} units')}
          </span>
        </div>
        {/* Hidden on phones, where it would wrap between the root and the trunk; the intro says it too. */}
        <p className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
          <span className="rounded-md border border-primary bg-primary px-1.5 py-0.5 font-semibold text-primary-foreground">m</span>
          {t('Base unit of its category')}
        </p>
      </div>

      <ol className={cn(TREE_LIST, 'ml-5 before:border-primary/60')}>
        {visibleSections.map((section) => (
          <li
            key={section.name}
            className={cn(TREE_ITEM, 'pb-2 before:border-primary/60 after:top-[1.625rem] after:border-primary/60 last:before:h-[calc(1.625rem+2px)] sm:pl-8 sm:after:w-7')}
          >
            <div className="flex flex-wrap items-baseline gap-x-2 pt-3">
              <span className="rounded-lg bg-foreground px-3 py-1 text-sm font-semibold leading-5 text-background">{names.section(section.name)}</span>
              <span className="text-xs text-muted-foreground">
                {t.plural(section.branches.length, '{count} category', '{count} categories')}
              </span>
            </div>
            <ol className={cn(TREE_LIST, 'ml-4 before:border-border sm:ml-5')}>
              {section.branches.map(({ option, units }) => (
                <CategoryBranch
                  key={option.value}
                  option={option}
                  units={units}
                  total={unitTotals.get(option.value) ?? units.length}
                  isFiltered={isFiltered}
                />
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </div>
  );
}

function CategoryBranch({
  option,
  units,
  total,
  isFiltered,
}: {
  option: UnitsIndexCategory;
  units: UnitsIndexRow[];
  total: number;
  isFiltered: boolean;
}) {
  const t = useT();
  const names = useNames();
  return (
    <li className={cn(TREE_ITEM, 'before:border-border after:top-7 after:border-border last:before:h-[calc(1.75rem+2px)] [&:last-child>div]:border-b-0')}>
      <div className="grid gap-x-6 gap-y-3 border-b border-border/60 py-3 md:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UnitIcon category={option.value} className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <Link href={option.href} prefetch={false} className="font-semibold leading-8 text-foreground transition hover:text-primary-text">
              {names.category(option.value, option.label)}
            </Link>
            <p className="text-xs text-muted-foreground">
              {isFiltered && units.length !== total
                ? t('{count} of {total}', { count: units.length, total: countLabel(t, option.value, total) })
                : countLabel(t, option.value, total)}
            </p>
            {option.defaultPair && (
              <Link
                href={option.defaultPair.href}
                prefetch={false}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary-text transition hover:text-primary-text/80"
              >
                <span className="font-normal text-muted-foreground">{t('Default')}</span>
                {option.defaultPair.from}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                {option.defaultPair.to}
              </Link>
            )}
            {option.currencies > 0 && (
              <Link
                href={option.href}
                prefetch={false}
                className="mt-1 block text-xs font-semibold text-primary-text transition hover:text-primary-text/80"
              >
                {t.plural(option.currencies, 'Converts to {count} currency', 'Converts to {count} currencies')}
              </Link>
            )}
          </div>
        </div>
        <ul className="flex flex-wrap content-start gap-1.5" aria-label={t('{category} units', { category: names.category(option.value, option.label) })}>
          {units.map((row) => (
            <li key={row.href}>
              <Link
                href={row.href}
                prefetch={false}
                title={row.notations.length > 0 ? t('Also written {list}', { list: row.notations.join(', ') }) : undefined}
                className={cn(
                  'inline-flex items-baseline gap-1.5 rounded-lg border px-2.5 py-1 text-sm transition',
                  row.isReference
                    ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'border-border/60 bg-background/80 text-foreground hover:border-primary/60 hover:text-primary-text',
                )}
              >
                <span className="font-semibold">{row.symbol}</span>
                <span className={cn('text-xs', row.isReference ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                  {names.unit(row.category, row.symbol, row.name)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

// The A–Z table: every unit by name with its category, definition and default conversion, grouped by
// first letter with jump links.
function UnitsTable({ rows, translated }: { rows: UnitsIndexRow[]; translated: boolean }) {
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const groups = React.useMemo(() => {
    const byLetter = new Map<string, UnitsIndexRow[]>();
    rows.forEach((row) => {
      const letter = letterOf(names.unit(row.category, row.symbol, row.name), translated);
      const group = byLetter.get(letter);
      if (group) group.push(row);
      else byLetter.set(letter, [row]);
    });
    return Array.from(byLetter, ([letter, groupRows]) => ({ letter, rows: groupRows }));
  }, [rows, names, translated]);

  return (
    <div className="space-y-6">
      {groups.length > 1 && (
        <nav aria-label={t('Jump to letter')} className="flex flex-wrap gap-1.5">
          {groups.map(({ letter }) => (
            <a
              key={letter}
              href={`#${letterId(letter)}`}
              className="inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-border/60 bg-card px-2 text-sm font-semibold text-foreground transition hover:border-primary/60 hover:text-primary-text"
            >
              {letter}
            </a>
          ))}
        </nav>
      )}

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
        <table className="block w-full text-sm md:table md:table-fixed">
          <thead className="hidden md:table-header-group">
            <tr className="border-b border-border/60 text-left text-muted-foreground">
              <th scope="col" className="w-[30%] px-4 py-3 font-medium">{t('Unit')}</th>
              <th scope="col" className="w-[16%] px-4 py-3 font-medium">{t('Category')}</th>
              <th scope="col" className="w-[34%] px-4 py-3 font-medium">{t('Definition')}</th>
              <th scope="col" className="w-[20%] px-4 py-3 font-medium">{t('Default conversion')}</th>
            </tr>
          </thead>
          {groups.map(({ letter, rows: groupRows }) => (
            <tbody key={letter} className="block md:table-row-group">
              <tr className="block md:table-row">
                <th
                  id={letterId(letter)}
                  colSpan={4}
                  scope="colgroup"
                  className="block scroll-mt-24 border-b border-border/60 bg-muted/40 px-4 py-2 text-left text-base font-semibold text-foreground md:table-cell"
                >
                  {letter}
                </th>
              </tr>
              {groupRows.map((row) => (
                <tr
                  key={row.href}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-border/60 px-4 py-3 last:border-0 md:table-row md:px-0 md:py-0"
                >
                  <td className="md:px-4 md:py-3 md:align-top">
                    <Link href={row.href} prefetch={false} className="font-medium text-foreground transition hover:text-primary-text">
                      {names.unit(row.category, row.symbol, row.name)}
                    </Link>{' '}
                    <span className="font-mono text-muted-foreground">{row.symbol}</span>
                    {row.notations.length > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        {t('Also written {list}', { list: row.notations.join(', ') })}
                      </span>
                    )}
                  </td>
                  <td className="text-right text-xs md:px-4 md:py-3 md:text-left md:align-top md:text-sm">
                    <Link href={row.categoryHref} prefetch={false} className="text-muted-foreground transition hover:text-primary-text">
                      {names.category(row.category, row.categoryName)}
                    </Link>
                  </td>
                  <td className="break-words text-muted-foreground md:px-4 md:py-3 md:align-top">
                    {row.isReference ? (
                      <span className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary-text">
                        {t('Base unit')}
                      </span>
                    ) : (
                      row.definition && <span className="font-mono text-foreground">{numbers.text(row.definition)}</span>
                    )}
                    {row.note && <span className={cn('block text-xs', row.isReference && 'mt-1')}>{t(row.note.text, row.note.vars)}</span>}
                  </td>
                  <td className="text-right md:px-4 md:py-3 md:text-left md:align-top">
                    <Link
                      href={row.target.href}
                      prefetch={false}
                      className="inline-flex items-center gap-1 font-semibold text-primary-text transition hover:text-primary-text/80"
                      title={t('{from} to {to}', {
                        from: names.unit(row.category, row.symbol, row.name),
                        to: names.unit(row.category, row.target.symbol, row.target.name),
                      })}
                    >
                      {row.symbol}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      {row.target.symbol}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
