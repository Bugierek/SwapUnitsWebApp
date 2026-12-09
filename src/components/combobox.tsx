'use client';

import * as React from 'react';
import Link from '@/i18n/link';
import { useLocaleRouter } from '@/i18n/link';
import { ArrowUpRight, Check, ArrowLeftRight, Calculator, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UnitCategory } from '@/types';
import { Input } from '@/components/ui/input';
import { UnitIcon } from './unit-icon';
import {
  parseConversionQuery,
  isCompoundQuantityQuery,
  stripConnectorWords,
  type ParsedConversionPayload,
} from '@/lib/conversion-query-parser';
import {
  LETTER_REGEX,
  buildFinderItems,
  filterFinderItems,
  getFinderItemNote,
  getFinderReadings,
  getSameUnitParts,
  isPureNumericQuery,
  isSameUnitPairQuery,
  normalizeFinderInput,
  orderFinderCategories,
  sortFinderItems,
  type ConversionComboboxItem,
} from '@/lib/finder-suggestions';
import { getCompoundHandoff, type CompoundHandoff } from '@/lib/compound-handoff';
import { describeAnswer, renderSay } from '@/lib/compound-units';
import { EVERYDAY_NAME_HINTS } from '@/lib/conversion-query-parser';
import type { Translator } from '@/i18n/translate';
import { getFinderAnswer } from '@/lib/finder-answer';
import { FeetInches } from '@/components/feet-inches';
import { getUnitsForCategory } from '@/lib/unit-data';
import { getFinderLocale, getFinderLocaleVersion, normalizeLocaleQuery } from '@/lib/finder-locale';
import { useLocale, useNames, useNumbers, useT } from '@/i18n/hooks';

const LEXER_NUMBER_RE = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/;
const findLeadingNumericValue = (value: string): number => {
  // A decimal comma ("1,5" in Polish) is read as the parser reads it, before commas are dropped.
  const sanitized = normalizeLocaleQuery(value).replace(/,/g, '').replace(/\s+/g, ' ').trim();
  const match = sanitized.match(LEXER_NUMBER_RE);
  return match ? Number(match[0]) : NaN;
};

export type { ConversionComboboxItem } from '@/lib/finder-suggestions';

// Every suggestion, built once when this lazy chunk first renders rather than while the converter
// hydrates (about 3,000 items, tens of milliseconds), and again when the language changes (the
// items carry its names and category labels).
let finderItems: { version: number; items: ConversionComboboxItem[] } | null = null;
const getFinderItems = () => {
  const version = getFinderLocaleVersion();
  if (finderItems?.version !== version) finderItems = { version, items: buildFinderItems() };
  return finderItems.items;
};

// The word between the two units of a row and of a query the finder writes ("kg to lb"; Polish
// "kg na lb"): the chosen language's first connector, so what it writes reads back the same.
const connectorWord = () => getFinderLocale()?.connectors[0] ?? 'to';

// The hand-off row in another language, from the result its English text was written from
// (summarizeCompoundResult).
function translateHandoff(handoff: CompoundHandoff, t: Translator, number: (text: string) => string) {
  const { result } = handoff;
  if (result.ok && result.answers.length > 1) {
    return {
      title: result.ambiguitySay ? renderSay(result.ambiguitySay, t, number) : t('More than one reading'),
      detail: t.plural(result.answers.length, '{count} answer in the compound unit converter', '{count} answers in the compound unit converter'),
    };
  }
  if (result.ok) {
    const [answer] = result.answers;
    const quantity = answer.quantity ? t(answer.quantity.name).replace(/ \(.*\)$/, '') : null;
    const capitalized = quantity ? quantity.charAt(0).toUpperCase() + quantity.slice(1) : null;
    return {
      title: number(describeAnswer(answer)),
      detail: capitalized ? t('{quantity} · compound unit converter', { quantity: capitalized }) : t('Compound unit converter'),
    };
  }
  const { suggestion } = result.error;
  return suggestion
    ? { title: t('Did you mean {preview}?', { preview: number(suggestion.preview) }), detail: renderSay(suggestion.reasonSay, t, number) }
    : { title: number(handoff.title), detail: handoff.detail };
}

// A row's note is symbols ("N/mm² = MPa") and sometimes an everyday-name hint, the only words in it.
const translateEverydayHints = (note: string, t: Translator) =>
  EVERYDAY_NAME_HINTS.reduce((text, hint) => text.replace(hint, t(hint)), note);

export interface ConversionComboboxProps {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputId?: string;
  disabled?: boolean;
  triggerClassName?: string;
  onParsedConversion?: (payload: ParsedConversionPayload) => void;
  onParseError?: (message: string) => void;
  presetQuery?: string | null;
  autoFocusOnMount?: boolean;
  onAutoFocusComplete?: () => void;
  onNumericValue?: (value: number) => void;
  prefixIcon?: React.ReactNode;
  /**
   * The converter's result for a conversion, formatted as its result box shows it, or null when
   * it can't give one yet (a currency before its rates have loaded). Enables the answer card.
   */
  previewConversion?: (
    category: UnitCategory,
    fromUnit: string,
    toUnit: string,
    value: number,
    precisionHint: number | null,
  ) => string | null;
}

const formatTypedValue = (value: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 10 }).format(value);

const INITIAL_VISIBLE_ITEMS = 50;
const LOAD_INCREMENT = 50;

export function ConversionCombobox({
  value,
  onChange,
  placeholder,
  inputId,
  disabled = false,
  triggerClassName,
  onParsedConversion,
  onParseError,
  presetQuery = null,
  autoFocusOnMount = false,
  onAutoFocusComplete,
  onNumericValue,
  prefixIcon,
  previewConversion,
}: ConversionComboboxProps) {
  // The language is read for its re-render: getFinderItems and the parser follow the finder locale,
  // which the provider sets before it re-renders.
  const { locale } = useLocale();
  const items = React.useMemo(() => getFinderItems(), [locale]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const router = useLocaleRouter();
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [committedInput, setCommittedInput] = React.useState('');
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const listContainerRef = React.useRef<HTMLUListElement | null>(null);
  const scrollTickingRef = React.useRef(false);
  const listId = React.useId();
  const generatedInputId = React.useId();
  const resolvedInputId = inputId ?? generatedInputId;

  const autoFocusTriggeredRef = React.useRef(false);
  const handleNumericCommit = React.useCallback(
    (value: number) => {
      onNumericValue?.(value);
    },
    [onNumericValue],
  );

  React.useEffect(() => {
    if (!presetQuery) return;
    // Same precaution as tryParse: a compound preset must be checked/parsed from the raw
    // text before this combobox's normalizeInput can corrupt an unspaced value like "ft3in".
    const normalizedPreset = isCompoundQuantityQuery(presetQuery)
      ? presetQuery.trim()
      : normalizeFinderInput(presetQuery);
    setSearch(normalizedPreset);
    setCommittedInput(normalizedPreset);
    setOpen(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      if (inputRef.current && normalizedPreset) {
        const position = normalizedPreset.length;
        inputRef.current.setSelectionRange(position, position);
      }
      if (normalizedPreset) {
        const parsed = parseConversionQuery(normalizedPreset);
        if (parsed.ok) {
          onParsedConversion?.(parsed);
        } else {
          onParseError?.(parsed.error);
        }
      }
    });
  }, [presetQuery, onParsedConversion, onParseError]);

  React.useEffect(() => {
    if (!autoFocusOnMount || autoFocusTriggeredRef.current) {
      return;
    }

    if (typeof window === 'undefined') {
      return;
    }

    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const prefersTouch =
      coarseQuery.matches || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);

    if (prefersTouch) {
      autoFocusTriggeredRef.current = true;
      onAutoFocusComplete?.();
      return;
    }

    const handle = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
      autoFocusTriggeredRef.current = true;
      onAutoFocusComplete?.();
    });
    return () => cancelAnimationFrame(handle);
  }, [autoFocusOnMount, onAutoFocusComplete]);

  const trimmedSearch = search.trim();
  const normalizedSearch = React.useMemo(() => normalizeFinderInput(trimmedSearch), [trimmedSearch]);

  const baseItems = React.useMemo(
    () => filterFinderItems(items, normalizedSearch),
    [items, normalizedSearch],
  );

  const orderedCategories = React.useMemo(() => orderFinderCategories(items), [items]);

  // What the typed units mean ("N/mm²" -> MPa), for the hint on rows listed because of it.
  const finderReadings = React.useMemo(() => getFinderReadings(normalizedSearch), [normalizedSearch]);

  const sortedItems = React.useMemo(
    () => sortFinderItems(baseItems, orderedCategories, normalizedSearch),
    [baseItems, orderedCategories, normalizedSearch],
  );

  const [visibleItemLimit, setVisibleItemLimit] = React.useState(INITIAL_VISIBLE_ITEMS);
  const [autoHighlightedValue, setAutoHighlightedValue] = React.useState<string | null>(null);
  const previousSearchRef = React.useRef(normalizedSearch);
  const previousOpenRef = React.useRef(open);

  React.useEffect(() => {
    setVisibleItemLimit((prev) => Math.min(prev, sortedItems.length));
  }, [sortedItems.length]);

  React.useEffect(() => {
    const searchChanged = previousSearchRef.current !== normalizedSearch;
    const openChanged = previousOpenRef.current !== open;

    previousSearchRef.current = normalizedSearch;
    previousOpenRef.current = open;

    if (!searchChanged && !openChanged) {
      return;
    }

    const baseline = Math.min(INITIAL_VISIBLE_ITEMS, sortedItems.length);
    setVisibleItemLimit(baseline);
  }, [normalizedSearch, open, sortedItems.length]);

  const baseVisibleItems = React.useMemo(
    () => sortedItems.slice(0, visibleItemLimit),
    [sortedItems, visibleItemLimit],
  );

  const displayItems = React.useMemo(() => {
    if (!autoHighlightedValue) {
      return baseVisibleItems;
    }

    const inBaseSlice = baseVisibleItems.some((item) => item.value === autoHighlightedValue);
    if (inBaseSlice) {
      return baseVisibleItems;
    }

    const match = sortedItems.find((item) => item.value === autoHighlightedValue);
    if (!match) {
      return baseVisibleItems;
    }

    const deduped = baseVisibleItems.filter((item) => item.value !== autoHighlightedValue);
    return [match, ...deduped].slice(0, visibleItemLimit);
  }, [autoHighlightedValue, baseVisibleItems, sortedItems, visibleItemLimit]);

  const hasMoreItems = visibleItemLimit < sortedItems.length;
  const increaseVisibleItems = React.useCallback(() => {
    setVisibleItemLimit((prev) => Math.min(prev + LOAD_INCREMENT, sortedItems.length));
  }, [sortedItems.length]);

  const handleScroll = React.useCallback(
    (event: React.UIEvent<HTMLUListElement>) => {
      if (!hasMoreItems) return;
      if (scrollTickingRef.current) return;
      const target = event.currentTarget;
      scrollTickingRef.current = true;
      requestAnimationFrame(() => {
        scrollTickingRef.current = false;
        const distanceFromBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
        if (distanceFromBottom <= 160) {
          increaseVisibleItems();
        }
      });
    },
    [hasMoreItems, increaseVisibleItems],
  );

  const displayValue = open ? search : committedInput;

  // A row's label in the chosen language ("kg na lb"); English rows keep their own.
  const labelOf = React.useCallback(
    (item: ConversionComboboxItem) => {
      if (locale === 'en') return item.label;
      if (item.kind === 'si-prefix') {
        const from = names.unitInSentence('SI Prefixes', item.fromSymbol, item.fromName);
        const to = names.unitInSentence('SI Prefixes', item.toSymbol, item.toName);
        return `${from} ${connectorWord()} ${to}`;
      }
      return `${item.fromSymbol} ${connectorWord()} ${item.toSymbol}`;
    },
    [locale, names],
  );

  const closeDropdown = React.useCallback(() => {
    setOpen(false);
    setHighlightedIndex(-1);
  }, []);

  // When nothing is listed and the parser can't read the query, the compound unit converter may
  // ("3 kN/cm2 to psi", "5 mJ to J"): one row that opens it, and Enter does the same.
  const compoundHandoff = React.useMemo(
    () => (displayItems.length === 0 ? getCompoundHandoff(trimmedSearch) : null),
    [displayItems.length, trimmedSearch],
  );

  const handoffText = React.useMemo(
    () =>
      !compoundHandoff
        ? null
        : locale === 'en'
          ? { title: compoundHandoff.title, detail: compoundHandoff.detail }
          : translateHandoff(compoundHandoff, t, numbers.text),
    [compoundHandoff, locale, t, numbers],
  );

  const openCompoundHandoff = React.useCallback(() => {
    if (!compoundHandoff) return;
    closeDropdown();
    router.push(compoundHandoff.href);
  }, [closeDropdown, compoundHandoff, router]);

  // The answer card: the conversion the query asks for ("5 kg = 5,000 g"), as the converter would
  // show it. It's the first option and what Enter applies; the pair rows follow it. A currency
  // shows once the converter has its rates.
  const answer = React.useMemo(() => {
    if (!previewConversion || compoundHandoff) return null;
    const reading = getFinderAnswer(trimmedSearch);
    if (!reading) return null;
    const result = previewConversion(reading.category, reading.fromUnit, reading.toUnit, reading.value, reading.precisionHint);
    if (result === null) return null;
    const units = getUnitsForCategory(reading.category);
    const nameOf = (symbol: string) =>
      names.unit(reading.category, symbol, units.find((unit) => unit.symbol === symbol)?.name ?? symbol);
    return {
      ...reading,
      result,
      fromName: nameOf(reading.fromUnit),
      toName: nameOf(reading.toUnit),
      categoryLabel: names.category(reading.category, reading.category),
    };
  }, [compoundHandoff, previewConversion, trimmedSearch, names]);
  const optionOffset = answer ? 1 : 0;
  const optionCount = optionOffset + displayItems.length;

  // "All units": the same amount in every other unit of the category, each one clickable.
  const [allUnitsOpen, setAllUnitsOpen] = React.useState(false);
  const answerUnitKey = answer ? `${answer.category}:${answer.fromUnit}` : null;
  React.useEffect(() => {
    setAllUnitsOpen(false);
  }, [answerUnitKey]);
  const allUnits = React.useMemo(() => {
    if (!answer || !previewConversion) return [];
    return getUnitsForCategory(answer.category)
      .filter((unit) => unit.symbol !== answer.fromUnit)
      .map((unit) => ({
        symbol: unit.symbol,
        name: names.unit(answer.category, unit.symbol, unit.name),
        result: previewConversion(answer.category, answer.fromUnit, unit.symbol, answer.value, answer.precisionHint),
      }))
      .filter((unit): unit is { symbol: string; name: string; result: string } => unit.result !== null);
  }, [answer, previewConversion, names]);

  const handleSelect = React.useCallback(
    (selectedValue: string) => {
      const match = items.find((item) => item.value === selectedValue);
      if (!match) {
        closeDropdown();
        return;
      }

      setAutoHighlightedValue(null);

      if (match.kind === 'si-prefix' && match.siPrefixMeta) {
        onParsedConversion?.({
          ok: true,
          kind: 'si-prefix',
          value: 1,
          fromPrefixSymbol: match.siPrefixMeta.fromSymbol,
          toPrefixSymbol: match.siPrefixMeta.toSymbol,
          inputText: labelOf(match),
          valueStrategy: 'force-default',
        });
        setCommittedInput(labelOf(match));
        setSearch(labelOf(match));
        closeDropdown();
        return;
      }

      onChange(selectedValue);
      const rawInput = inputRef.current?.value ?? search ?? committedInput;
      const sanitizedInput = rawInput.trim();
      const numericCandidate = findLeadingNumericValue(sanitizedInput);
      if (handleNumericCommit && Number.isFinite(numericCandidate)) {
        handleNumericCommit(numericCandidate);
      }
      // If there's a numeric value, construct full query with the selected conversion pair
      const hasNumeric = Number.isFinite(numericCandidate);
      const label = labelOf(match);
      const displayText = hasNumeric && label
        ? `${numbers.text(String(numericCandidate))} ${label}`.trim()
        : (sanitizedInput !== '' && isPureNumericQuery(sanitizedInput) && label
          ? `${sanitizedInput} ${label}`.trim()
          : rawInput);
      setCommittedInput(displayText);
      setSearch(displayText);
      onParsedConversion?.({
        ok: true,
        kind: 'unit',
        category: match.category as UnitCategory,
        fromUnit: match.fromSymbol,
        toUnit: match.toSymbol,
        value: hasNumeric ? numericCandidate : 1,
        valueStrategy: hasNumeric ? 'explicit' : 'preserve-existing',
      });
      closeDropdown();
    },
    [
      closeDropdown,
      committedInput,
      handleNumericCommit,
      items,
      labelOf,
      numbers,
      onChange,
      onParsedConversion,
      search,
    ],
  );

  const handleParsedSelection = React.useCallback(
    (parsed: ParsedConversionPayload, typedQuery: string) => {
      onParsedConversion?.(parsed);

      // The query as the finder keeps it, normalized (decimal point); in the language's number format.
      const trimmed = numbers.text(typedQuery.trim());
      setCommittedInput(trimmed);
      setSearch(trimmed);

      if (parsed.kind === 'category') {
        closeDropdown();
        return;
      }

      if (parsed.kind === 'si-prefix') {
        closeDropdown();
        return;
      }

      const matchingItem = items.find(
        (item) =>
          item.kind !== 'si-prefix' &&
          item.category === parsed.category &&
          item.fromSymbol === parsed.fromUnit &&
          item.toSymbol === parsed.toUnit,
      );

      if (matchingItem) {
        setAutoHighlightedValue(matchingItem.value);
        closeDropdown();
        return;
      }

      closeDropdown();
    },
    [closeDropdown, items, numbers, onParsedConversion],
  );

  // Applies the answer card, or the same amount converted to another unit from "All units".
  const applyAnswer = React.useCallback(
    (toUnit?: string) => {
      if (!answer) return;
      if (!toUnit || toUnit === answer.toUnit) {
        handleParsedSelection(answer.parsed, answer.typedQuery);
        return;
      }
      handleParsedSelection(
        { ...answer.parsed, toUnit },
        `${numbers.text(formatTypedValue(answer.value))} ${answer.fromUnit} ${connectorWord()} ${toUnit}`,
      );
    },
    [answer, handleParsedSelection, numbers],
  );

  React.useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setCommittedInput((prev) => prev || search);
        closeDropdown();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [closeDropdown, open, search]);

  // Simple highlighting: always start at first item when items or search changes
  React.useEffect(() => {
    if (!open) {
      setHighlightedIndex(-1);
      return;
    }

    if (optionCount === 0) {
      setHighlightedIndex(-1);
      return;
    }

    // Always reset to the first option (the answer card when there is one) when the list changes
    setHighlightedIndex(0);
  }, [displayItems, open, answer, optionCount]);

  React.useEffect(() => {
    if (!open) {
      setAutoHighlightedValue(null);
      scrollTickingRef.current = false;
      return;
    }

    // Disable auto-highlighting - just keep it null
    // This simplifies the highlighting logic and prevents conflicts
    setAutoHighlightedValue(null);
  }, [normalizedSearch, open]);

  React.useEffect(() => {
    if (!open || highlightedIndex < 0) return;
    const option = containerRef.current?.querySelector<HTMLElement>(
      `[data-option-index="${highlightedIndex}"]`,
    );
    option?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, open]);

  React.useEffect(() => {
    if (!open) return;
    listContainerRef.current?.scrollTo({ top: 0 });
  }, [normalizedSearch, open]);

  const tryParse = React.useCallback(
    (query: string) => {
      if (!onParsedConversion && !onParseError) return false;

      // Compound quantities ("5ft3in") must be checked on the ORIGINAL text before this
      // combobox's own normalizeInput runs - it has its own cubic/square-unit shorthand pass
      // ("ft3" -> "ft³") that would otherwise eat an unspaced compound value first, the same
      // hazard normalizeQuery has on the conversion-query-parser side.
      if (isCompoundQuantityQuery(query)) {
        const compoundParsed = parseConversionQuery(query);
        if (compoundParsed.ok) {
          handleParsedSelection(compoundParsed, query);
          return true;
        }
        // The value shape matched ("5 ft 7 in") but something else failed - almost always an
        // explicit target that doesn't resolve or is a different category ("...to m2"). Show
        // the real error instead of falling through: an unrelated auto-highlighted suggestion
        // ("ft to cm") would otherwise get silently applied below.
        onParseError?.(compoundParsed.error);
        return true;
      }

      const normalized = normalizeFinderInput(query);
      // Prime-notation compound quantities (6' 2") are letter-free, so they'd otherwise be
      // rejected by the letter check meant to filter out bare numbers.
      if (
        !LETTER_REGEX.test(stripConnectorWords(normalized)) &&
        !isCompoundQuantityQuery(normalized)
      ) {
        return false;
      }

      const parsed = parseConversionQuery(normalized);
      if (parsed.ok) {
        handleParsedSelection(parsed, normalized);
        return true;
      }

      if (displayItems.length === 0) {
        onParseError?.(parsed.error);
      }
      return false;
    },
    [displayItems.length, handleParsedSelection, onParsedConversion, onParseError],
  );

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      const rawValue = event.currentTarget.value;
      const query = normalizeFinderInput(rawValue);

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (!open) setOpen(true);
        if (!optionCount) return;
        setAutoHighlightedValue(null);
        setHighlightedIndex((prev) =>
          prev < 0 || prev + 1 >= optionCount ? 0 : prev + 1,
        );
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (!optionCount) return;
        setAutoHighlightedValue(null);
        setHighlightedIndex((prev) =>
          prev <= 0 ? optionCount - 1 : prev - 1,
        );
        return;
      }

      if (event.key === 'Escape') {
        setCommittedInput(rawValue || committedInput);
        closeDropdown();
        return;
      }

      // Options aren't focusable (focus stays here via aria-activedescendant), so Tab leaves the
      // finder; close the popup like Escape so it doesn't stay open over the next fields.
      if (event.key === 'Tab') {
        if (open) {
          setCommittedInput(rawValue || committedInput);
          closeDropdown();
        }
        return;
      }

      if (event.key === 'Enter') {
        if (compoundHandoff) {
          event.preventDefault();
          openCompoundHandoff();
          return;
        }
        // The answer card is the first option: Enter applies the conversion it shows
        if (answer && highlightedIndex === 0) {
          event.preventDefault();
          applyAnswer();
          return;
        }
        const rowIndex = highlightedIndex - optionOffset;
        const hasHighlight = rowIndex >= 0 && rowIndex < displayItems.length;
        // A compound quantity ("5 ft 7 in") must win over an auto-highlighted suggestion
        // that only matches one of its tokens by prefix (e.g. "ft to cm") - that highlight
        // was never a deliberate user choice, just the list's default first item. Checked
        // against rawValue, not query: query has already been through this combobox's own
        // normalizeInput, which can mangle an unspaced compound value (see tryParse).
        const preferParse =
          !hasHighlight || isCompoundQuantityQuery(rawValue) || (Boolean(query) && isSameUnitPairQuery(rawValue));
        if (preferParse && query && tryParse(rawValue)) {
          event.preventDefault();
          return;
        }

        if (
          !hasHighlight &&
          query &&
          handleNumericCommit &&
          isPureNumericQuery(query)
        ) {
          event.preventDefault();
          const numericValue = Number(query.replace(/\s+/g, ''));
          if (Number.isFinite(numericValue)) {
            handleNumericCommit(numericValue);
            setSearch('');
            setCommittedInput('');
            setAutoHighlightedValue(null);
            closeDropdown();
          }
          return;
        }

        if (displayItems.length > 0) {
          const targetItem = hasHighlight
            ? displayItems[rowIndex]
            : displayItems[0];
          if (targetItem) {
            event.preventDefault();
            handleSelect(targetItem.value);
            return;
          }
        }
      }
    },
    [
      closeDropdown,
      committedInput,
      compoundHandoff,
      answer,
      applyAnswer,
      optionOffset,
      optionCount,
      displayItems,
      handleSelect,
      highlightedIndex,
      open,
      openCompoundHandoff,
      tryParse,
      handleNumericCommit,
    ],
  );


  // ARIA combobox pattern (APG "list autocomplete"): focus stays in the input, the highlighted
  // option is exposed through aria-activedescendant and marked aria-selected. The popup only
  // counts as an expanded listbox while it actually renders options, so aria-controls never
  // points at a missing element ("No conversion found." is announced as a status instead).
  const optionId = (index: number) => `${listId}-option-${index}`;
  const sameUnitParts = optionCount === 0 ? getSameUnitParts(normalizedSearch) : null;
  const sameUnitMessage = sameUnitParts
    ? sameUnitParts.identical
      ? t('Both sides are the same unit. Press Enter to convert.')
      : t('{a} and {b} are the same unit (1 {a} = 1 {b}). Press Enter to convert.', { a: sameUnitParts.a, b: sameUnitParts.b })
    : null;
  const isHandoffShown = open && compoundHandoff !== null;
  const isListboxShown = open && (optionCount > 0 || isHandoffShown);
  const activeDescendant = isHandoffShown
    ? optionId(0)
    : isListboxShown && highlightedIndex >= 0 && highlightedIndex < optionCount
      ? optionId(highlightedIndex)
      : undefined;

  return (
    <div ref={containerRef} className={cn('relative', triggerClassName)}>
      <div className="relative">
        {prefixIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
            {prefixIcon}
          </span>
        )}
        <Input
          ref={inputRef}
          type="text"
          // Phone keyboards capitalise the first letter, which changes what some symbols mean
          // ("mw" -> "Mw", "nm" -> "Nm" = newton metre, "cal" -> "Cal" = kilocalorie).
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          id={resolvedInputId}
          name={resolvedInputId}
          value={displayValue}
          placeholder={placeholder ?? t('Type a phrase like "100 kg in g" to get a conversion')}
          disabled={disabled}
          onFocus={() => {
            setSearch(committedInput);
            requestAnimationFrame(() => inputRef.current?.select());
          }}
          onChange={(event) => {
            const updated = event.target.value;
            setCommittedInput(updated);
            setSearch(updated);
            setOpen(true);
          }}
          onClick={() => {
            if (!open && !disabled) {
              setOpen(true);
            }
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            'h-11 w-full rounded-xl border border-border/60 bg-[hsl(var(--control-background))] px-3 text-sm font-medium text-foreground placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60',
            prefixIcon ? 'pl-9' : '',
          )}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isListboxShown}
          aria-haspopup="listbox"
          aria-controls={isListboxShown ? listId : undefined}
          aria-activedescendant={activeDescendant}
        />
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border/60 bg-[hsl(var(--control-background))] shadow-xl">
          {compoundHandoff ? (
            <ul id={listId} role="listbox" aria-label={t('Conversion results')}>
              <li
                role="presentation"
                className="flex w-full cursor-pointer items-center gap-3 bg-primary/10 px-4 py-3 text-sm text-foreground transition"
                onClick={openCompoundHandoff}
              >
                <div id={optionId(0)} role="option" aria-selected="true" className="flex min-w-0 items-center gap-3">
                  <Calculator className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium text-foreground">{handoffText?.title}</span>
                    <span className="text-xs text-muted-foreground">{handoffText?.detail}</span>
                  </div>
                </div>
                <ArrowUpRight className="ml-auto h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
              </li>
            </ul>
          ) : optionCount === 0 ? (
            <p role="status" className="px-4 py-6 text-sm text-muted-foreground">
              {sameUnitMessage ?? t('No conversion found.')}
            </p>
          ) : (
            // The listbox scrolls itself (no wrapper div). Its options aren't focusable - arrow
            // keys move aria-activedescendant and scrollIntoView follows - which is fine for the
            // popup a combobox controls, but a plain scrolling wrapper would have no keyboard access.
            <ul
              ref={listContainerRef}
              id={listId}
              className="max-h-80 divide-y divide-border/60 overflow-y-auto"
              onScroll={handleScroll}
              role="listbox"
              aria-label={t('Conversion results')}
            >
              {answer && (
                // The answer card. Its "All units" controls sit outside the option, like the rows'
                // reference links: mouse and touch shortcuts that keep focus in the input. Keyboard
                // users get the same list in the converter's "All units" tab.
                <li
                  key="finder-answer"
                  role="presentation"
                  data-option-index={0}
                  className={cn(
                    'flex w-full flex-col gap-2 px-4 py-3 text-sm transition',
                    highlightedIndex === 0 ? 'bg-primary/10' : 'hover:bg-primary/10',
                  )}
                  onMouseEnter={() => {
                    setAutoHighlightedValue(null);
                    setHighlightedIndex(0);
                  }}
                >
                  <div
                    id={optionId(0)}
                    role="option"
                    aria-selected={highlightedIndex === 0}
                    className="flex min-w-0 cursor-pointer items-center gap-3"
                    onClick={() => applyAnswer()}
                  >
                    <UnitIcon
                      category={answer.category}
                      className="h-4 w-4 flex-shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-base font-semibold text-foreground">
                        {answer.compoundAmount
                          ? numbers.text(answer.compoundAmount)
                          : `${numbers.text(formatTypedValue(answer.value))} ${answer.fromUnit}`}
                        {answer.fromReading && <FeetInches text={numbers.text(answer.fromReading)} />} ={' '}
                        <span className="text-primary-text">
                          {numbers.text(answer.result)} {answer.toUnit}
                        </span>
                        {answer.toReading && <FeetInches text={numbers.text(answer.toReading)} />}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {answer.fromName} → {answer.toName} · {answer.categoryLabel}
                      </span>
                    </div>
                  </div>
                  {allUnits.length > 0 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-expanded={allUnitsOpen}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        event.stopPropagation();
                        setAllUnitsOpen((current) => !current);
                      }}
                      className="ml-7 inline-flex w-fit items-center gap-1 rounded text-xs font-medium text-primary-text hover:underline"
                    >
                      <ChevronDown
                        className={cn('h-3.5 w-3.5 transition-transform', allUnitsOpen && 'rotate-180')}
                        aria-hidden="true"
                      />
                      {t('All units ({count})', { count: allUnits.length })}
                    </button>
                  )}
                  {allUnitsOpen && (
                    <div className="ml-7 grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2">
                      {allUnits.map((unit) => (
                        <button
                          key={unit.symbol}
                          type="button"
                          tabIndex={-1}
                          title={t('Convert to {unit}', { unit: unit.name })}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(event) => {
                            event.stopPropagation();
                            applyAnswer(unit.symbol);
                          }}
                          className={cn(
                            'flex min-w-0 items-baseline gap-1.5 rounded-md px-2 py-1 text-left hover:bg-primary/10',
                            unit.symbol === answer.toUnit && 'font-semibold text-primary-text',
                          )}
                        >
                          <span className="truncate tabular-nums text-foreground">{numbers.text(unit.result)}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{unit.symbol}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              )}
              {displayItems.map((item, index) => {
                const optionIndex = index + optionOffset;
                const isHighlighted = highlightedIndex === optionIndex;
                const isSelected = value === item.value;
                const note = getFinderItemNote(item, finderReadings);
                const fromName =
                  item.kind === 'si-prefix'
                    ? names.unit('SI Prefixes', item.fromSymbol, item.fromName)
                    : names.unit(item.category, item.fromSymbol, item.fromName);
                const toName =
                  item.kind === 'si-prefix'
                    ? names.unit('SI Prefixes', item.toSymbol, item.toName)
                    : names.unit(item.category, item.toSymbol, item.toName);

                return (
                  // The row is a presentational wrapper so the reference link can sit next to
                  // the option rather than inside it (options can't contain interactive content).
                  // The link is a mouse shortcut, hidden from assistive tech and the tab order;
                  // keyboard and screen reader users reach the same page via the converter's
                  // "Details" link after selecting.
                  <li
                    key={item.value}
                    role="presentation"
                    data-option-index={optionIndex}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-sm transition',
                      isHighlighted ? 'bg-primary/10 text-foreground' : 'hover:bg-primary/10',
                    )}
                    onMouseEnter={() => {
                      setAutoHighlightedValue(null);
                      setHighlightedIndex(optionIndex);
                    }}
                    onClick={() => handleSelect(item.value)}
                  >
                    <div
                      id={optionId(optionIndex)}
                      role="option"
                      aria-selected={isHighlighted}
                      className="flex min-w-0 items-center gap-3"
                    >
                      {item.kind === 'si-prefix' ? (
                        <ArrowLeftRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
                      ) : (
                        <UnitIcon
                          category={item.category as UnitCategory}
                          className="h-4 w-4 flex-shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate font-medium text-foreground">
                          {labelOf(item)}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {fromName} → {toName} · {item.kind === 'si-prefix' ? t(item.categoryLabel) : item.categoryLabel}
                        </span>
                        {note && (
                          <span className="truncate text-xs font-medium text-primary-text">{translateEverydayHints(note, t)}</span>
                        )}
                      </div>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                      <Link
                        href={item.pairUrl}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 text-muted-foreground transition hover:border-primary/70 hover:text-primary"
                        aria-label={t('Open {from} to {to} reference', { from: fromName, to: toName })}
                        aria-hidden="true"
                        tabIndex={-1}
                        onClick={() => closeDropdown()}
                      >
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Check
                        className={cn(
                          'h-4 w-4 text-primary transition-opacity',
                          isSelected ? 'opacity-100' : 'opacity-0',
                        )}
                        aria-hidden="true"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
