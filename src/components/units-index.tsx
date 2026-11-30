"use client";

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { UnitIcon } from '@/components/unit-icon';
import { squashNotation } from '@/lib/notation-text';
import { cn } from '@/lib/utils';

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
  /** "ECB reference rate, …", "Reference unit for electric vehicles". */
  note: string | null;
  target: { symbol: string; name: string; href: string };
};

export type UnitsIndexCategory = {
  value: string;
  /** The section it's listed under (CATEGORY_SECTIONS). */
  section: string;
  label: string;
  /** The category's converter page. */
  href: string;
  /** The pair the category's converter opens with. */
  defaultPair: { from: string; to: string; href: string } | null;
};

type UnitsIndexProps = {
  /** Sorted by name. */
  rows: UnitsIndexRow[];
  /** In section order. */
  categories: UnitsIndexCategory[];
};

type View = 'map' | 'az';

const VIEWS: Array<{ id: View; label: string }> = [
  { id: 'map', label: 'By category' },
  { id: 'az', label: 'A–Z' },
];

const ALL_CATEGORIES = 'all';

const letterOf = (name: string): string => {
  const first = name.charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
};

const letterId = (letter: string) => `units-${letter === '#' ? 'other' : letter}`;

const countLabel = (category: string, count: number): string =>
  `${count} ${category === 'Currency' ? (count === 1 ? 'currency' : 'currencies') : count === 1 ? 'unit' : 'units'}`;

// Both views are in the server HTML (the inactive one hidden), and the filter applies to both.
// Typed text is matched the way the finder evens out notations ("m2" finds m², "nm" finds N·m),
// against name, symbol, notations and category, so a category's name lists all of its units. Links
// don't prefetch: the page links about 400 pages, which Next would download as they scroll into view.
export function UnitsIndex({ rows, categories }: UnitsIndexProps) {
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState(ALL_CATEGORIES);
  const [view, setView] = React.useState<View>('map');

  const searchKeys = React.useMemo(
    () => rows.map((row) => [row.name, row.symbol, ...row.notations, row.categoryName].map(squashNotation)),
    [rows],
  );

  const unitTotals = React.useMemo(() => {
    const totals = new Map<string, number>();
    rows.forEach((row) => totals.set(row.category, (totals.get(row.category) ?? 0) + 1));
    return totals;
  }, [rows]);

  const visibleRows = React.useMemo(() => {
    const squashed = squashNotation(query.trim());
    return rows.filter(
      (row, index) =>
        (category === ALL_CATEGORIES || row.category === category) &&
        (squashed === '' || searchKeys[index].some((key) => key.includes(squashed))),
    );
  }, [rows, searchKeys, query, category]);

  const isFiltered = visibleRows.length !== rows.length;

  const categorySections = React.useMemo(() => {
    const grouped: Array<{ name: string; options: UnitsIndexCategory[] }> = [];
    categories.forEach((option) => {
      const last = grouped[grouped.length - 1];
      if (last && last.name === option.section) last.options.push(option);
      else grouped.push({ name: option.section, options: [option] });
    });
    return grouped;
  }, [categories]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card p-4 md:flex-row md:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Filter units</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by name or symbol: pound, m2, N·m"
            className="pl-9"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <label className="md:w-52">
          <span className="sr-only">Category</span>
          <select
            name="category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-10 w-full rounded-md border border-input bg-[hsl(var(--control-background))] px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
          >
            <option value={ALL_CATEGORIES}>All categories</option>
            {categorySections.map((section) => (
              <optgroup key={section.name} label={section.name}>
                {section.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="flex items-center justify-between gap-3">
          <div role="group" aria-label="View" className="inline-flex shrink-0 rounded-lg border border-border/60 bg-background p-0.5">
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
                {option.label}
              </button>
            ))}
          </div>
          <p className="shrink-0 text-sm text-muted-foreground md:w-28 md:text-right" aria-live="polite">
            {isFiltered ? `${visibleRows.length} of ${rows.length}` : `${rows.length} units`}
          </p>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <p className="rounded-2xl border border-border/60 bg-card px-4 py-6 text-sm text-muted-foreground">
          No unit matches &quot;{query.trim()}&quot;
          {category !== ALL_CATEGORIES ? ' in this category' : ''}. For a unit built from others, such as kN/cm² or
          L/min, try the{' '}
          <Link href="/compound-unit-converter" className="font-semibold text-primary-text transition hover:text-primary-text/80">
            compound unit converter
          </Link>
          .
        </p>
      ) : (
        <>
          <div hidden={view !== 'map'}>
            <UnitsMap rows={visibleRows} categories={categories} unitTotals={unitTotals} isFiltered={isFiltered} />
          </div>
          <div hidden={view !== 'az'}>
            <UnitsTable rows={visibleRows} />
          </div>
        </>
      )}
    </div>
  );
}

// The map: SwapUnits as the root, then the sections (the converter menus' CATEGORY_SECTIONS), then one
// branch per category with its units as links to their pages, in the category's own order. The base
// unit (the one the others are defined in) is filled. Each line is drawn per item (::before) with a
// stub to it (::after), so the last visible item of a level ends that level's line at its stub.
function UnitsMap({
  rows,
  categories,
  unitTotals,
  isFiltered,
}: {
  rows: UnitsIndexRow[];
  categories: UnitsIndexCategory[];
  unitTotals: Map<string, number>;
  isFiltered: boolean;
}) {
  const sections = React.useMemo(() => {
    const byCategory = new Map<string, UnitsIndexRow[]>();
    rows.forEach((row) => {
      const units = byCategory.get(row.category);
      if (units) units.push(row);
      else byCategory.set(row.category, [row]);
    });
    const grouped: Array<{ name: string; branches: Array<{ option: UnitsIndexCategory; units: UnitsIndexRow[] }> }> = [];
    categories.forEach((option) => {
      const units = byCategory.get(option.value);
      if (!units) return;
      const branch = { option, units: [...units].sort((a, b) => a.order - b.order) };
      const last = grouped[grouped.length - 1];
      if (last && last.name === option.section) last.branches.push(branch);
      else grouped.push({ name: option.section, branches: [branch] });
    });
    return grouped;
  }, [rows, categories]);

  const categoryCount = sections.reduce((sum, section) => sum + section.branches.length, 0);

  return (
    <div className="rounded-2xl border border-border/60 bg-card px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="inline-flex flex-col rounded-xl bg-primary px-4 py-2 text-primary-foreground shadow-sm">
          <span className="text-base font-semibold leading-tight">SwapUnits</span>
          <span className="text-xs text-primary-foreground/80">
            {categoryCount} {categoryCount === 1 ? 'category' : 'categories'} · {rows.length} {rows.length === 1 ? 'unit' : 'units'}
          </span>
        </div>
        {/* Hidden on phones, where it would wrap between the root and the trunk; the intro says it too. */}
        <p className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
          <span className="rounded-md border border-primary bg-primary px-1.5 py-0.5 font-semibold text-primary-foreground">m</span>
          Base unit of its category
        </p>
      </div>

      <ol className="relative ml-5 pt-1 before:absolute before:left-0 before:top-0 before:h-1 before:border-l-2 before:border-primary/60 before:content-['']">
        {sections.map((section) => (
          <li
            key={section.name}
            className="relative pb-2 pl-6 before:absolute before:inset-y-0 before:left-0 before:border-l-2 before:border-primary/60 before:content-[''] after:absolute after:left-0 after:top-[1.625rem] after:w-5 after:border-t-2 after:border-primary/60 after:content-[''] last:before:bottom-auto last:before:h-[calc(1.625rem+2px)] sm:pl-8 sm:after:w-7"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 pt-3">
              <span className="rounded-lg bg-foreground px-3 py-1 text-sm font-semibold leading-5 text-background">{section.name}</span>
              <span className="text-xs text-muted-foreground">
                {section.branches.length} {section.branches.length === 1 ? 'category' : 'categories'}
              </span>
            </div>
            <ol className="relative ml-4 pt-1 before:absolute before:left-0 before:top-0 before:h-1 before:border-l-2 before:border-border before:content-[''] sm:ml-5">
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
  return (
    <li className="relative pl-6 before:absolute before:inset-y-0 before:left-0 before:border-l-2 before:border-border before:content-[''] after:absolute after:left-0 after:top-7 after:w-5 after:border-t-2 after:border-border after:content-[''] last:before:bottom-auto last:before:h-[calc(1.75rem+2px)] [&:last-child>div]:border-b-0">
      <div className="grid gap-x-6 gap-y-3 border-b border-border/60 py-3 md:grid-cols-[13rem_minmax(0,1fr)]">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UnitIcon category={option.value} className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <Link href={option.href} prefetch={false} className="font-semibold leading-8 text-foreground transition hover:text-primary-text">
              {option.label}
            </Link>
            <p className="text-xs text-muted-foreground">
              {isFiltered && units.length !== total ? `${units.length} of ${countLabel(option.value, total)}` : countLabel(option.value, total)}
            </p>
            {option.defaultPair && (
              <Link
                href={option.defaultPair.href}
                prefetch={false}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary-text transition hover:text-primary-text/80"
              >
                <span className="font-normal text-muted-foreground">Default</span>
                {option.defaultPair.from}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                {option.defaultPair.to}
              </Link>
            )}
          </div>
        </div>
        <ul className="flex flex-wrap content-start gap-1.5" aria-label={`${option.label} units`}>
          {units.map((row) => (
            <li key={row.href}>
              <Link
                href={row.href}
                prefetch={false}
                title={row.notations.length > 0 ? `Also written ${row.notations.join(', ')}` : undefined}
                className={cn(
                  'inline-flex items-baseline gap-1.5 rounded-lg border px-2.5 py-1 text-sm transition',
                  row.isReference
                    ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'border-border/60 bg-background/80 text-foreground hover:border-primary/60 hover:text-primary-text',
                )}
              >
                <span className="font-semibold">{row.symbol}</span>
                <span className={cn('text-xs', row.isReference ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
                  {row.name}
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
function UnitsTable({ rows }: { rows: UnitsIndexRow[] }) {
  const groups = React.useMemo(() => {
    const byLetter = new Map<string, UnitsIndexRow[]>();
    rows.forEach((row) => {
      const letter = letterOf(row.name);
      const group = byLetter.get(letter);
      if (group) group.push(row);
      else byLetter.set(letter, [row]);
    });
    return Array.from(byLetter, ([letter, groupRows]) => ({ letter, rows: groupRows }));
  }, [rows]);

  return (
    <div className="space-y-6">
      {groups.length > 1 && (
        <nav aria-label="Jump to letter" className="flex flex-wrap gap-1.5">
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
              <th scope="col" className="w-[30%] px-4 py-3 font-medium">Unit</th>
              <th scope="col" className="w-[16%] px-4 py-3 font-medium">Category</th>
              <th scope="col" className="w-[34%] px-4 py-3 font-medium">Definition</th>
              <th scope="col" className="w-[20%] px-4 py-3 font-medium">Default conversion</th>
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
                      {row.name}
                    </Link>{' '}
                    <span className="font-mono text-muted-foreground">{row.symbol}</span>
                    {row.notations.length > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        Also written {row.notations.join(', ')}
                      </span>
                    )}
                  </td>
                  <td className="text-right text-xs md:px-4 md:py-3 md:text-left md:align-top md:text-sm">
                    <Link href={row.categoryHref} prefetch={false} className="text-muted-foreground transition hover:text-primary-text">
                      {row.categoryName}
                    </Link>
                  </td>
                  <td className="break-words text-muted-foreground md:px-4 md:py-3 md:align-top">
                    {row.isReference ? (
                      <span className="inline-flex items-center rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary-text">
                        Base unit
                      </span>
                    ) : (
                      row.definition && <span className="font-mono text-foreground">{row.definition}</span>
                    )}
                    {row.note && <span className={cn('block text-xs', row.isReference && 'mt-1')}>{row.note}</span>}
                  </td>
                  <td className="text-right md:px-4 md:py-3 md:text-left md:align-top">
                    <Link
                      href={row.target.href}
                      prefetch={false}
                      className="inline-flex items-center gap-1 font-semibold text-primary-text transition hover:text-primary-text/80"
                      title={`${row.name} to ${row.target.name}`}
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
