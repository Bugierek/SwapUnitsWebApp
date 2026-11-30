"use client";

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { squashNotation } from '@/lib/notation-text';
import { cn } from '@/lib/utils';

export type UnitsIndexRow = {
  /** The unit page, also the row's key. */
  href: string;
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

type UnitsIndexProps = {
  /** Sorted by name. */
  rows: UnitsIndexRow[];
  categories: Array<{ value: string; label: string }>;
};

const ALL_CATEGORIES = 'all';

const letterOf = (name: string): string => {
  const first = name.charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : '#';
};

const letterId = (letter: string) => `units-${letter === '#' ? 'other' : letter}`;

// The full list is in the server HTML; the filter only hides rows. Typed text is matched the way
// the finder evens out notations ("m2" finds m², "nm" finds N·m), against name, symbol, notations
// and category. Row links don't prefetch: 175 rows link about 370 pages, which Next would download
// as they scroll into view.
export function UnitsIndex({ rows, categories }: UnitsIndexProps) {
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState(ALL_CATEGORIES);

  const searchKeys = React.useMemo(
    () => rows.map((row) => [row.name, row.symbol, ...row.notations, row.categoryName].map(squashNotation)),
    [rows],
  );

  const visibleRows = React.useMemo(() => {
    const squashed = squashNotation(query.trim());
    return rows.filter(
      (row, index) =>
        (category === ALL_CATEGORIES || row.category === category) &&
        (squashed === '' || searchKeys[index].some((key) => key.includes(squashed))),
    );
  }, [rows, searchKeys, query, category]);

  const groups = React.useMemo(() => {
    const byLetter = new Map<string, UnitsIndexRow[]>();
    visibleRows.forEach((row) => {
      const letter = letterOf(row.name);
      const group = byLetter.get(letter);
      if (group) group.push(row);
      else byLetter.set(letter, [row]);
    });
    return Array.from(byLetter, ([letter, groupRows]) => ({ letter, rows: groupRows }));
  }, [visibleRows]);

  const isFiltered = visibleRows.length !== rows.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-border/60 bg-card p-4 sm:flex-row sm:items-center">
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
        <label className="sm:w-56">
          <span className="sr-only">Category</span>
          <select
            name="category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-10 w-full rounded-md border border-input bg-[hsl(var(--control-background))] px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
          >
            <option value={ALL_CATEGORIES}>All categories</option>
            {categories.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <p className="shrink-0 text-sm text-muted-foreground sm:w-32 sm:text-right" aria-live="polite">
          {isFiltered ? `${visibleRows.length} of ${rows.length} units` : `${rows.length} units`}
        </p>
      </div>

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

      {groups.length === 0 ? (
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
      )}
    </div>
  );
}
