'use client';

import * as React from 'react';
import Link from '@/i18n/link';
import { ArrowLeftRight, ArrowUpRight, ChevronsUpDown } from 'lucide-react';

import type { UnitCategory } from '@/types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { UnitIcon } from '@/components/unit-icon';
import { useLocaleRouter } from '@/i18n/link';
import { useIsCoarsePointer } from '@/hooks/use-pointer-capabilities';
import { useNames, useT } from '@/i18n/hooks';
import { msg } from '@/i18n/translate';

export type MeasurementCategoryOption = {
  value: UnitCategory;
  title: string;
  slug: string;
  href?: string;
  topUnits: string;
  keywords: string[];
  kind?: 'default' | 'si-prefix';
};

type MeasurementCategoryDropdownProps = {
  options: MeasurementCategoryOption[];
  value?: UnitCategory | '';
  placeholder?: string;
  onSelect: (value: UnitCategory) => void;
  triggerClassName?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'onClick' | 'value'>;

export const MeasurementCategoryDropdown = React.forwardRef<HTMLButtonElement, MeasurementCategoryDropdownProps>(
  (
    {
      options,
      value,
      placeholder = msg('Select a category'),
      onSelect,
      triggerClassName,
      ...triggerProps
    },
    ref,
  ) => {
  const router = useLocaleRouter();
  const t = useT();
  const names = useNames();
  const prefersTouch = useIsCoarsePointer();
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const internalTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const filterRef = React.useRef<HTMLDivElement | null>(null);
  const gridScrollRef = React.useRef<HTMLDivElement | null>(null);
  const [contentWidth, setContentWidth] = React.useState<number | undefined>(undefined);
  const [popoverMinHeight, setPopoverMinHeight] = React.useState<number | undefined>(undefined);
  const [gridHeight, setGridHeight] = React.useState<number | undefined>(undefined);
  const [highlightedValue, setHighlightedValue] = React.useState<UnitCategory | null>(null);
  const keyboardOverrideRef = React.useRef(false);

  const selectedOption = React.useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  const normalizedQuery = search.trim().toLowerCase();
  const filteredOptions = React.useMemo(() => {
    if (!normalizedQuery) return options;
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) {
      return options;
    }
    return options.filter((option) => {
      const haystack = new Set<string>();
      haystack.add(option.title.toLowerCase());
      haystack.add(option.topUnits.toLowerCase());
      haystack.add(option.value.toLowerCase());
      option.keywords.forEach((keyword) => haystack.add(keyword.toLowerCase()));
      return tokens.every((token) =>
        Array.from(haystack).some((entry) => entry.includes(token)),
      );
    });
  }, [normalizedQuery, options]);

  React.useEffect(() => {
    if (!open) return;
    if (filteredOptions.length === 0) {
      setHighlightedValue(null);
      return;
    }
    setHighlightedValue((current) => {
      if (current && filteredOptions.some((option) => option.value === current)) {
        return current;
      }
      const selectedMatch = filteredOptions.find((option) => option.value === value);
      return selectedMatch?.value ?? filteredOptions[0].value;
    });
  }, [filteredOptions, open, value]);

  React.useLayoutEffect(() => {
    if (!open) {
      setSearch('');
      setPopoverMinHeight(undefined);
      setGridHeight(undefined);
      setHighlightedValue(null);
      return;
    }

    setContentWidth(internalTriggerRef.current?.offsetWidth ?? undefined);

    const measure = () => {
      const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 0;
      const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
      if (!viewportHeight) {
        setPopoverMinHeight(undefined);
        setGridHeight(undefined);
        return;
      }

      const gridEl = gridScrollRef.current;
      const tileEl = gridEl?.querySelector<HTMLElement>('[data-measurement-tile]');
      const tileRect = tileEl?.getBoundingClientRect();
      const gridStyles = gridEl ? window.getComputedStyle(gridEl) : null;
      const rowGapPx = gridStyles ? parseFloat(gridStyles.rowGap || '0') : 0;
      const columns = viewportWidth >= 768 ? 2 : 1;

      const fallbackTileHeight = viewportWidth >= 640 ? 110 : 82;
      const fallbackRowGap = viewportWidth >= 640 ? 16 : 8;
      const tileHeight = tileRect?.height ?? fallbackTileHeight;
      const rowGap = Number.isFinite(rowGapPx) && rowGapPx > 0 ? rowGapPx : fallbackRowGap;

      const totalOptions = filteredOptions.length || options.length || 1;
      const totalRows = columns > 0 ? Math.ceil(totalOptions / columns) : totalOptions;
      const rowsToShow = Math.min(3, totalRows || 1);
      const computedGridHeight =
        (rowsToShow * tileHeight + Math.max(0, rowsToShow - 1) * rowGap) * 1.1;

      const filterHeight =
        filterRef.current?.getBoundingClientRect().height ?? (viewportWidth >= 640 ? 96 : 84);
      const paddingAllowance = 28 * 1.1;
      const desiredPopover = filterHeight + computedGridHeight + paddingAllowance;
      const availableHeight = Math.max(0, viewportHeight - 32);
      const finalPopover = Math.min(desiredPopover, availableHeight);
      const maxGridHeight = Math.max(finalPopover - filterHeight - paddingAllowance, tileHeight);

      setGridHeight(Math.min(computedGridHeight, maxGridHeight));
      setPopoverMinHeight(finalPopover);
    };

    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
    };
  }, [open, options.length, filteredOptions.length]);

  const handleSelect = React.useCallback(
    (nextValue: UnitCategory) => {
      onSelect(nextValue);
      setOpen(false);
    },
    [onSelect],
  );

  const mergedTriggerRef = React.useMemo(() => {
    return (node: HTMLButtonElement | null) => {
      internalTriggerRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
      }
    };
  }, [ref]);

  const {
    className: triggerClassNameProp,
    id: forwardedTriggerId,
    ...restTriggerProps
  } = triggerProps;

  const popoverWidth = contentWidth;
  const scrollableHeight = gridHeight;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={mergedTriggerRef}
          type="button"
          id={forwardedTriggerId}
          className={cn(
            'flex w-full items-center justify-between gap-3 rounded-xl border border-border/60 bg-[hsl(var(--control-background))] px-3 py-2.5 text-left text-sm font-medium text-foreground transition hover:border-primary/50 focus:outline-none focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary/20',
            triggerClassNameProp,
            triggerClassName,
          )}
          aria-haspopup="dialog"
          aria-expanded={open}
          {...restTriggerProps}
        >
          {selectedOption ? (
            <span className="flex items-center gap-2">
              <UnitIcon category={selectedOption.value} className="h-4 w-4" aria-hidden="true" />
              {names.category(selectedOption.value, selectedOption.title)}
            </span>
          ) : (
            <span className="text-muted-foreground">{t(placeholder)}</span>
          )}
          <ChevronsUpDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        onOpenAutoFocus={(event) => {
          if (prefersTouch) {
            event.preventDefault();
            return;
          }
          requestAnimationFrame(() => {
            const input = filterRef.current?.querySelector<HTMLInputElement>('input[data-filter-input]');
            input?.focus();
          });
        }}
        align="start"
        side="bottom"
        sideOffset={6}
        avoidCollisions={false}
        style={{
          width: popoverWidth,
          minHeight: popoverMinHeight,
          maxHeight: 'calc(var(--visible-vh) - 32px)',
        }}
        className="z-50 w-[min(360px,90vw)] overflow-hidden rounded-2xl border border-border/60 bg-[hsl(var(--control-background))] p-0 shadow-xl"
      >
        <div className="flex h-full flex-col">
          <div className="flex-1 overflow-hidden">
            <div
              ref={filterRef}
              className="sticky top-0 z-10 border-b border-border/60 bg-[hsl(var(--control-background))] px-3 pb-2 pt-3"
            >
              <Input
                data-filter-input
                placeholder={t('Filter measurement types...')}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                }}
                onKeyDown={(event) => {
                  if (filteredOptions.length === 0) return;
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    keyboardOverrideRef.current = true;
                    setHighlightedValue((current) => {
                      if (!current) {
                        return filteredOptions[0].value;
                      }
                      const index = filteredOptions.findIndex((opt) => opt.value === current);
                      if (index < 0) {
                        return filteredOptions[0].value;
                      }
                      const nextIndex = Math.min(index + 1, filteredOptions.length - 1);
                      return filteredOptions[nextIndex].value;
                    });
                    return;
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    keyboardOverrideRef.current = true;
                    setHighlightedValue((current) => {
                      if (!current) {
                        return filteredOptions[0].value;
                      }
                      const index = filteredOptions.findIndex((opt) => opt.value === current);
                      if (index <= 0) {
                        return filteredOptions[0].value;
                      }
                      return filteredOptions[index - 1].value;
                    });
                    return;
                  }
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    const target = highlightedValue ?? filteredOptions[0].value;
                    handleSelect(target);
                  }
                }}
                className="h-9 rounded-lg border border-border/50 bg-[hsl(var(--control-background))] px-3 text-sm"
                autoFocus={false}
              />
            </div>
            <div
              className="overflow-y-auto px-3 pb-3"
              style={scrollableHeight ? { height: scrollableHeight } : undefined}
            >
              {filteredOptions.length === 0 ? (
                <p className="py-4 text-sm text-muted-foreground">{t('No matching categories.')}</p>
              ) : (
                <div ref={gridScrollRef} className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {filteredOptions.map((option) => {
                    const isSelected = option.value === value;
                    const isSiPrefix = option.kind === 'si-prefix';
                    const isHighlighted = option.value === highlightedValue;
                    return (
                      <div
                        key={option.value}
                        data-measurement-tile
                        className={cn(
                          'relative flex h-[82px] w-full flex-col gap-1 overflow-hidden rounded-xl border border-border/50 bg-[hsl(var(--control-background))] px-3 py-2 text-sm font-medium text-foreground shadow-sm transition duration-150 ease-out hover:border-primary/40 hover:bg-primary/5 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/20 sm:h-[110px] sm:gap-3 sm:px-4 sm:py-3',
                          isSelected && 'border-primary/60 bg-primary/5',
                          isHighlighted && 'ring-2 ring-primary/40',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelect(option.value)}
                          onMouseEnter={() => setHighlightedValue(option.value)}
                          className="flex flex-1 flex-col items-start text-left"
                        >
                          <span className="flex items-center gap-2">
                            {isSiPrefix ? (
                              <ArrowLeftRight className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
                            ) : (
                              <UnitIcon category={option.value as UnitCategory} className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                            )}
                            <span className="block font-semibold text-foreground">{names.category(option.value, option.title)}</span>
                          </span>
                          {option.topUnits && (
                            <span className="mt-2 line-clamp-2 text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground leading-tight sm:mt-4 sm:leading-snug">
                              {option.topUnits}
                            </span>
                          )}
                        </button>
                        <Link
                          href={option.href ?? `/measurements/${option.slug}`}
                          prefetch={false}
                          className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-border/60 text-xs text-muted-foreground transition hover:border-primary/60 hover:text-primary"
                          aria-label={t('Open {category} reference page', { category: names.category(option.value, option.title) })}
                          onMouseDown={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                          }}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            setOpen(false);
                            router.push(option.href ?? `/measurements/${option.slug}`);
                          }}
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
});

MeasurementCategoryDropdown.displayName = 'MeasurementCategoryDropdown';
