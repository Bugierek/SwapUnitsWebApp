'use client';

import * as React from 'react';
import { Check, ChevronDown } from 'lucide-react';

import { CountryFlag } from '@/components/country-flag';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { LOCALE_INFO } from '@/i18n/config';
import { useLocale, useT } from '@/i18n/hooks';
import { COUNTRIES, COUNTRY_CODES, localeHolidayCountry, type CountryCode } from '@/lib/calculators/holidays';
import { foldDiacritics } from '@/lib/finder-locale';
import { cn } from '@/lib/utils';

// The business days calculator's country menu: a button with the chosen country's flag and name
// that opens a list to filter by typing. The page language's own country comes first, then the
// rest in alphabetical order of their names in that language.

/** Lowercase without accents, so "espa" finds "España" and "e" finds "États-Unis". */
const fold = (text: string) => foldDiacritics(text).toLowerCase();

export function CountryPicker({ id, value, onChange }: { id: string; value: CountryCode; onChange: (country: CountryCode) => void }) {
  const t = useT();
  const { locale } = useLocale();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);

  const sorted = React.useMemo(() => {
    const own = localeHolidayCountry(locale);
    const collator = new Intl.Collator(LOCALE_INFO[locale].intlLocale, { sensitivity: 'base' });
    const named = COUNTRY_CODES.map((key) => ({ key, name: t(COUNTRIES[key].label) }));
    return [
      ...named.filter((country) => country.key === own),
      ...named.filter((country) => country.key !== own).sort((a, b) => collator.compare(a.name, b.name)),
    ];
  }, [locale, t]);

  // A country matches when its name, or a word in it, starts with what's typed.
  const shown = React.useMemo(() => {
    const typed = fold(query.trim());
    if (!typed) return sorted;
    return sorted.filter((country) => fold(country.name).split(/[\s-]+/).some((_, index, words) => words.slice(index).join(' ').startsWith(typed)));
  }, [query, sorted]);

  const chosen = sorted.find((country) => country.key === value);

  const openChange = (next: boolean) => {
    setOpen(next);
    setQuery('');
    setActive(Math.max(0, sorted.findIndex((country) => country.key === value)));
  };

  const pick = (country: CountryCode) => {
    onChange(country);
    setOpen(false);
  };

  // Keep the highlighted row in view as the arrow keys move it.
  React.useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const last = shown.length - 1;
    const moves: Record<string, number> = { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last, PageDown: Math.min(active + 5, last), PageUp: Math.max(active - 5, 0) };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === 'Enter' && shown[active]) {
      event.preventDefault();
      pick(shown[active].key);
    }
  };

  const labelId = `${id}-label`;
  const listId = `${id}-list`;
  return (
    <div className="space-y-1.5">
      <span id={labelId} className="text-sm font-medium text-foreground">
        {t('Country')}
      </span>
      <Popover open={open} onOpenChange={openChange}>
        <PopoverTrigger
          id={id}
          aria-labelledby={`${labelId} ${id}`}
          className="flex h-10 w-full items-center gap-2 rounded-md border border-input bg-[hsl(var(--control-background))] px-3 text-left text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
        >
          <CountryFlag country={value} />
          <span className="min-w-0 flex-1 truncate">{chosen?.name}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="flex max-h-[min(22rem,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] min-w-[14rem] max-w-[calc(100vw-1rem)] flex-col p-0"
        >
          <input
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={shown[active] ? `${id}-${shown[active].key}` : undefined}
            aria-label={t('Search countries')}
            placeholder={t('Search countries')}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            autoComplete="off"
            spellCheck={false}
            className="h-10 w-full shrink-0 border-b border-border bg-transparent px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none md:text-sm"
          />
          <ul ref={listRef} id={listId} role="listbox" aria-labelledby={labelId} className="min-h-0 flex-1 overflow-y-auto p-1">
            {shown.length === 0 && <li className="px-2 py-2 text-sm text-muted-foreground">{t('No country found')}</li>}
            {shown.map((country, index) => (
              <li
                key={country.key}
                id={`${id}-${country.key}`}
                role="option"
                aria-selected={country.key === value}
                data-index={index}
                onPointerMove={() => setActive(index)}
                onClick={() => pick(country.key)}
                className={cn('flex cursor-pointer items-center gap-2 rounded-sm px-2 py-2 text-sm', index === active ? 'bg-accent text-accent-foreground' : 'text-foreground')}
              >
                <CountryFlag country={country.key} />
                <span className="min-w-0 flex-1 truncate">{country.name}</span>
                {country.key === value && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
}
