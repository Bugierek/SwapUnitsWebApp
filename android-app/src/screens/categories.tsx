import * as React from 'react';
import { Search, X } from 'lucide-react';

import { UnitIcon } from '@/components/unit-icon';
import { useNames } from '@/i18n/hooks';
import { foldDiacritics } from '@/lib/finder-locale';
import { CATEGORY_SECTIONS, unitData } from '@/lib/unit-data';
import type { UnitCategory } from '@/types';

import { useAppStrings } from '../strings';
import { CARD_CLASS, TILE_CLASS } from './styles';

// Every category, in the website's sections, with a filter and a row of section names that stays
// under the header and jumps to its section. A tile opens the category in the converter.

/** Lowercase without accents, so "predk" finds "Prędkość" and "energia" finds "Energía". */
const fold = (text: string) => foldDiacritics(text).toLowerCase();

/** A name matches when one of its words starts with the query (as the finder matches, never mid-word). */
const matches = (name: string, query: string) => fold(name).split(/[\s/()-]+/).some((word) => word.startsWith(query));

const sectionId = (name: string) => `section-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`;

export function CategoriesScreen({ onOpenCategory }: { onOpenCategory: (category: UnitCategory) => void }) {
  const s = useAppStrings();
  const names = useNames();
  const [query, setQuery] = React.useState('');
  const folded = fold(query.trim());

  const sections = CATEGORY_SECTIONS.map((section) => ({
    name: section.name,
    categories: section.categories.filter((category) => {
      if (!folded) return true;
      const english = unitData[category].name;
      return matches(names.category(category, english), folded) || matches(english, folded);
    }),
  })).filter((section) => section.categories.length > 0);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col pt-4">
      <h1 className="px-4 text-2xl font-semibold tracking-tight text-foreground sm:px-5">{s('Categories')}</h1>

      {/* Under the app's header (3.5rem below the status bar), the filter and the section row stay in view. */}
      <div
        className="app-chrome sticky z-40 bg-background/90 px-3 pb-2 pt-3 backdrop-blur supports-[backdrop-filter]:bg-background/80"
        style={{ top: 'calc(var(--app-inset-top) + 3.5rem)' }}
      >
        <label className="relative block">
          <span className="sr-only">{s('Search categories')}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={s('Search categories')}
            enterKeyHint="search"
            className="h-11 w-full rounded-xl border border-border/60 bg-[hsl(var(--card))] pl-9 pr-10 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={s('Clear')}
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground active:bg-muted"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </label>
        {!folded && (
          <nav aria-label={s('Categories')} className="-mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
            {sections.map((section) => (
              <a
                key={section.name}
                href={`#${sectionId(section.name)}`}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(sectionId(section.name))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="shrink-0 rounded-full border border-border/60 bg-[hsl(var(--card))] px-3 py-1.5 text-xs font-semibold text-foreground active:border-primary/50 active:bg-primary/10"
              >
                {names.section(section.name)}
              </a>
            ))}
          </nav>
        )}
      </div>

      <div className="flex flex-col gap-4 px-2 pt-2 sm:px-3">
        {sections.map((section) => (
          <section
            key={section.name}
            id={sectionId(section.name)}
            aria-label={names.section(section.name)}
            className={CARD_CLASS}
            // Clear of the sticky header, filter and section row when jumped to.
            style={{ scrollMarginTop: 'calc(var(--app-inset-top) + 11rem)' }}
          >
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{names.section(section.name)}</h2>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {section.categories.map((category) => (
                <li key={category}>
                  <button type="button" onClick={() => onOpenCategory(category)} className={TILE_CLASS}>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <UnitIcon category={category} className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 text-sm font-semibold leading-tight text-foreground">
                      {names.category(category, unitData[category].name)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {sections.length === 0 && <p className="px-3 py-10 text-center text-sm text-muted-foreground">{s('No category matches')}</p>}
      </div>
    </div>
  );
}
