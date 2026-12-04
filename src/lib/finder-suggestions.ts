// The finder's suggestion list: the items it can suggest (every unit pair and SI-prefix pair),
// how typed text is normalized, which items match it and in what order they're listed. Kept
// out of the combobox component so the same code can be tested and compared in Node.
import type { UnitCategory } from '@/types';
import {
  parseConversionQuery,
  findConnectorMatches,
  stripConnectorWords,
  spaceConnectorWords,
  rewriteCaseExactNotations,
  toSuperscriptPowers,
  rewriteTypedShorthand,
  spaceNumbersFromUnits,
  stripEnglishConnectorWords,
  getCaseExactUnitMatch,
  resolveUnitText,
  resolveUnitCandidates,
  findUnlistedExactSymbol,
  getAliasesForUnit,
  getUnitNameForms,
  getEverydayNameHint,
  withoutBrackets,
  type AliasEntry,
} from '@/lib/conversion-query-parser';
import { categoryDisplayOrder, getUnitsForCategory, unitData } from '@/lib/unit-data';
import { ALL_SI_PREFIXES } from '@/lib/si-prefixes';
import { CATEGORY_KEYWORDS } from '@/lib/category-keywords';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import { findNotationAsTyped } from '@/lib/unit-notations';
import { foldTypedCharacters, squashNotation } from '@/lib/notation-text';
import { getFinderLocale, getFinderLocaleVersion, normalizeLocaleQuery, unitKey } from '@/lib/finder-locale';
import { msg } from '@/i18n/translate';

// Negative numbers are only valid for a temperature below zero or a drop in temperature.
const allowsNegative = (category: UnitCategory) => category === 'Temperature' || category === 'Temperature Difference';

// Number tokens to strip when extracting unit text from a query, scientific notation included (1e5,
// 2.5e-3). Digits that directly follow "/" belong to a unit (L/100km, kWh/100mi), so the replacer
// keeps those. A callback is used instead of a regex lookbehind, which older Safari (< 16.4) can't
// parse.
const NUMBER_TOKEN_RE = /[-+]?[\d.,]+(?:[eE][-+]?\d+)?/g;
// Also a number after "per" (or the chosen language's word for it, Polish "na"): it's part of a unit
// name ("liter per 100 km", "litrów na 100 km"), not the value.
const keepPer100Digits = (match: string, offset: number, whole: string) =>
  offset > 0 && (whole[offset - 1] === '/' || /\bper\s+$/i.test(whole.slice(0, offset)) || followsLocalePerWord(whole.slice(0, offset)))
    ? match
    : '';
const followsLocalePerWord = (before: string): boolean => {
  const words = getFinderLocale()?.perWords;
  if (!words || words.length === 0) return false;
  const last = before.match(/(?:^|\s)(\S+)\s+$/u);
  return last !== null && words.includes(last[1].toLowerCase());
};

// Whether `text` has unit characters once connector words are removed. A unit that is also a
// connector of the chosen language ("100 w" is watts, "5 na" nanoamperes in Polish) still counts.
const hasLettersAfterConnectors = (text: string): boolean =>
  LETTER_REGEX.test(stripConnectorWords(text)) ||
  (getFinderLocale() !== null && LETTER_REGEX.test(stripEnglishConnectorWords(text)));

// Prefix match on a unit's name in any of the forms the parser knows for it (an item's
// fromNameForms / toNameForms): "miles per g" finds Mile per Gallon, "liters per 100" Liter per
// 100 km, "calo" the kilocalorie (food calories). `text` is already lowercase.
const nameStartsWith = (forms: string[], text: string): boolean => forms.some((form) => form.startsWith(text));

// Whether `text` is the start of any unit's name in any of its forms (SI prefixes aside). Built
// once: about 550 distinct forms, against 2,500 rows.
let allUnitNameForms: { version: number; forms: string[] } | null = null;
const startsAUnitName = (text: string): boolean => {
  const version = getFinderLocaleVersion();
  if (allUnitNameForms?.version !== version) {
    allUnitNameForms = {
      version,
      forms: Array.from(
        new Set(
          Object.entries(unitData)
            .filter(([category]) => category !== 'SI Prefixes')
            .flatMap(([category, data]) => data.units.flatMap((unit) => localizedNameForms(category as UnitCategory, unit))),
        ),
      ),
    };
  }
  return allUnitNameForms.forms.some((form) => form.startsWith(text));
};

// A unit's name forms with the chosen language's forms after the English ones ("kilogram",
// "kilogramów", "w funtach" -> "funtach"). One array per unit and language, so per-array caches work.
let localizedFormsCache: { version: number; map: Map<string, string[]> } | null = null;
function localizedNameForms(category: UnitCategory, unit: { name: string; symbol: string }): string[] {
  const english = getUnitNameForms(unit);
  const locale = getFinderLocale();
  if (!locale) return english;
  const version = getFinderLocaleVersion();
  if (localizedFormsCache?.version !== version) localizedFormsCache = { version, map: new Map() };
  const key = unitKey(category, unit.symbol);
  let forms = localizedFormsCache.map.get(key);
  if (!forms) {
    forms = Array.from(new Set([...english, ...(locale.nameForms.get(key) ?? [])]));
    localizedFormsCache.map.set(key, forms);
  }
  return forms;
}

/** Whether `text` starts one of the chosen language's forms of the unit (not the English ones). */
function startsLocaleName(category: UnitCategory, symbol: string, text: string): boolean {
  return (getFinderLocale()?.nameForms.get(unitKey(category, symbol)) ?? []).some((form) => form.startsWith(text));
}

// Text compared without spaces, digits, separators and the "·" of compound symbols ("fl oz" ->
// "floz", "N·m" -> "nm"), as the sort's search text is.
const squash = (value: string) => value.replace(/[\d.,\s\-·]+/g, '');
const squashedFormsCache = new WeakMap<string[], string[]>();
const squashedForms = (forms: string[]): string[] => {
  let squashed = squashedFormsCache.get(forms);
  if (!squashed) {
    squashed = forms.map(squash);
    squashedFormsCache.set(forms, squashed);
  }
  return squashed;
};

// Prefix match on a unit symbol, also with the "·" of compound symbols left out, so "nm" finds
// N·m as well as nm and "kgfm" finds kgf·m. `text` is already lowercase.
const symbolStartsWith = (symbol: string, text: string): boolean => {
  const lower = symbol.toLowerCase();
  return lower.startsWith(text) || (lower.includes('·') && lower.replace(/·/g, '').startsWith(text));
};

// The first connector word with unit text before it: "kg to g" splits, "to kg" doesn't, and
// neither does "5 in lb" (5 inch-pounds). Uses the parser's rule, so the "in" of "lbf·in" or
// "in²" is never a connector.
// In a language whose connector also joins the parts of a unit's name (Polish "na": "kilometrów na
// godzinę na mile na godzinę"), the first split whose before-text is a whole unit wins, as the
// parser tries every split; English keeps the first connector with text before it.
const splitAtConnector = (text: string): { before: string; after: string } | null => {
  let best: { split: { before: string; after: string }; score: number } | null = null;
  for (const { index, word } of findConnectorMatches(text)) {
    const before = text.slice(0, index);
    if (!before.replace(NUMBER_TOKEN_RE, '').trim()) continue;
    const split = { before, after: text.slice(index + word.length) };
    if (!getFinderLocale()) return split;
    // Both sides whole units, then a whole unit before the start of one, then a whole unit before.
    const fromText = before.replace(NUMBER_TOKEN_RE, keepPer100Digits).replace(/\s+/g, ' ').trim();
    const toText = split.after.replace(NUMBER_TOKEN_RE, keepPer100Digits).replace(/\s+/g, ' ').trim().toLowerCase();
    const fromWhole = resolveUnitCandidates(fromText).length > 0;
    const toWhole = toText !== '' && resolveUnitCandidates(toText).length > 0;
    const toStart = toText === '' || toWhole || startsAUnitName(toText) || startsAUnitSymbol(toText);
    const score = fromWhole ? (toWhole ? 3 : toStart ? 2 : 1) : 0;
    if (!best || score > best.score) best = { split, score };
  }
  return best?.split ?? null;
};

let allUnitSymbols: string[] | null = null;
const startsAUnitSymbol = (text: string): boolean => {
  allUnitSymbols ??= Object.entries(unitData)
    .filter(([category]) => category !== 'SI Prefixes')
    .flatMap(([, data]) => data.units.map((unit) => unit.symbol.toLowerCase()));
  return allUnitSymbols.some((symbol) => symbol.startsWith(text));
};

export type ConversionComboboxItem = {
  value: string;
  category: UnitCategory;
  categoryLabel: string;
  fromSymbol: string;
  toSymbol: string;
  fromName: string;
  toName: string;
  label: string;
  /** The unit names matched by prefix (getUnitNameForms), shared by every row with that unit. */
  fromNameForms: string[];
  toNameForms: string[];
  keywords: string[];
  keywordsLower: string[];
  pairUrl: string;
  kind?: 'unit' | 'si-prefix';
  siPrefixMeta?: {
    fromSymbol: string;
    toSymbol: string;
  };
};

// Characters that make a query about units rather than a bare number: letters, °, µ, Ω, and the
// percent and per mille signs ("5 ‰ to %" has no letters once "to" is removed).
export const LETTER_REGEX = /[a-zA-Z°µμΩ%‰]/;

export function normalizeFinderInput(value: string): string {
  // "Mb/s" -> "Mbps", "Mg" -> "t" etc. (case-sensitive notations, shared with the parser); in a
  // language with a decimal comma, "1,5" -> "1.5" first (normalizeLocaleQuery, English unchanged)
  const withArrowsNormalized = rewriteCaseExactNotations(foldTypedCharacters(normalizeLocaleQuery(value)).replace(/(->|=>|→)/gi, ' to '));
  
  // "um" -> µm, "sqft" -> ft², "cu m" -> m³ (shared with the parser)
  const withAreaAbbrevs = rewriteTypedShorthand(withArrowsNormalized);

  // Squared / cubed notation: "m2", "m^2", "100m2", "50 ft3", "cm^3", but not the "e3" of
  // scientific notation ("1e3 g") - shared with the parser.
  const withSquaredConverted = toSuperscriptPowers(withAreaAbbrevs);
  
  const withConnectorsSpaced = spaceConnectorWords(withSquaredConverted);

  const withSpacing = spaceNumbersFromUnits(withConnectorsSpaced);

  const rejoinedSlashUnits = withSpacing.replace(/\/\s*(\d+)\s+([A-Za-z°µ]+)/g, '/$1$2');

  return rejoinedSlashUnits.replace(/\s+/g, ' ').trim();
}

// A same-unit pair ("1 t to Mg": tonne to megagram) never appears in the suggestion list, so its
// first item is always some other unit ("t to ton (UK)"). For these, Enter uses the parser.
export function isSameUnitPairQuery(query: string): boolean {
  const parsed = parseConversionQuery(normalizeFinderInput(query));
  return parsed.ok && parsed.kind === 'unit' && parsed.fromUnit === parsed.toUnit;
}

export function isPureNumericQuery(query: string): boolean {
  if (!query) return false;
  const withoutCommas = query.replace(/,/g, '').trim();
  if (!withoutCommas) {
    return false;
  }

  if (hasLettersAfterConnectors(withoutCommas)) {
    return false;
  }

  const compact = withoutCommas.replace(/\s+/g, '');
  return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(compact);
}

/** Every suggestion, in category display order. Built once by the converter. */
export function buildFinderItems(): ConversionComboboxItem[] {
  const orderedCategories: UnitCategory[] = [
    ...categoryDisplayOrder,
    ...Object.keys(unitData).filter(
      (category) => !categoryDisplayOrder.includes(category as UnitCategory),
    ),
  ]
    .filter((category, index, arr) => arr.indexOf(category) === index)
    .filter((category): category is UnitCategory => !!unitData[category as UnitCategory]);

  return orderedCategories.flatMap<ConversionComboboxItem>((category) => {
    const data = unitData[category as UnitCategory];
    if (!data) return [];

    if (category === 'SI Prefixes') {
      // The prefix names in the chosen language too ("mikro"), as the parser reads them.
      const prefixNames = getFinderLocale()?.prefixNames;
      const localeNames = (symbol: string) => prefixNames?.get(symbol) ?? [];
      return ALL_SI_PREFIXES.flatMap((fromPrefix) =>
        ALL_SI_PREFIXES.filter((other) => other.symbol !== fromPrefix.symbol).map((toPrefix) => {
          const keywords = new Set<string>([
            'si prefix',
            'prefix conversion',
            fromPrefix.prefix,
            toPrefix.prefix,
            fromPrefix.symbol,
            toPrefix.symbol,
            `${fromPrefix.prefix} to ${toPrefix.prefix}`,
            `${fromPrefix.symbol} to ${toPrefix.symbol}`,
          ]);
          fromPrefix.aliases.forEach((alias) => keywords.add(alias));
          toPrefix.aliases.forEach((alias) => keywords.add(alias));
          localeNames(fromPrefix.symbol).forEach((alias) => keywords.add(alias));
          localeNames(toPrefix.symbol).forEach((alias) => keywords.add(alias));

          const keywordList = Array.from(keywords);
          return {
            value: `${category}:${fromPrefix.symbol}:${toPrefix.symbol}`,
            category,
            categoryLabel: msg('SI Unit Prefixes'),
            fromSymbol: fromPrefix.symbol,
            toSymbol: toPrefix.symbol,
            fromName: fromPrefix.prefix,
            toName: toPrefix.prefix,
            label: `${fromPrefix.prefix} to ${toPrefix.prefix}`,
            fromNameForms: [fromPrefix.prefix.toLowerCase(), ...localeNames(fromPrefix.symbol)],
            toNameForms: [toPrefix.prefix.toLowerCase(), ...localeNames(toPrefix.symbol)],
            keywords: keywordList,
            keywordsLower: keywordList.map((keyword) => keyword.toLowerCase()),
            pairUrl: `/standards/nist-si-tenfold?from=${fromPrefix.symbol}&to=${toPrefix.symbol}`,
            kind: 'si-prefix' as const,
            siPrefixMeta: { fromSymbol: fromPrefix.symbol, toSymbol: toPrefix.symbol },
          };
        }),
      );
    }

    const units = getUnitsForCategory(category);
    const localeCategory = getFinderLocale()?.categoryLabels.get(category);
    return units.flatMap<ConversionComboboxItem>((fromUnit) =>
      units
        // Two currencies listed in Bitcoin are the Currency category's pair, listed there.
        .filter((toUnit) => toUnit.symbol !== fromUnit.symbol && !(fromUnit.unitType === 'currency' && toUnit.unitType === 'currency'))
        .map((toUnit) => {
          const label = `${fromUnit.symbol} to ${toUnit.symbol}`;
          const pairUrl = buildConversionPairUrl(category, fromUnit.symbol, toUnit.symbol);
          const keywordSet = new Set<string>([
            category,
            data.name,
            fromUnit.name,
            fromUnit.symbol,
            toUnit.name,
            toUnit.symbol,
            label,
            `${fromUnit.name} to ${toUnit.name}`,
            `${fromUnit.symbol} to ${toUnit.symbol}`,
            `${fromUnit.name} -> ${toUnit.name}`,
            `${fromUnit.symbol} -> ${toUnit.symbol}`,
            `${fromUnit.name} → ${toUnit.name}`,
            `${fromUnit.symbol} → ${toUnit.symbol}`,
            `${fromUnit.name} ${toUnit.symbol}`,
            `${fromUnit.symbol} ${toUnit.name}`,
            `${fromUnit.symbol}${toUnit.symbol}`,
            `${fromUnit.name} ${toUnit.name}`,
          ]);

          (CATEGORY_KEYWORDS[category] ?? []).forEach((keyword) =>
            keywordSet.add(keyword.toLowerCase()),
          );
          (localeCategory?.keywords ?? []).forEach((keyword) => keywordSet.add(keyword));

          getAliasesForUnit(fromUnit).forEach((alias) => keywordSet.add(alias));
          getAliasesForUnit(toUnit).forEach((alias) => keywordSet.add(alias));

          const keywords = Array.from(keywordSet);
          return {
            value: `${category}:${fromUnit.symbol}:${toUnit.symbol}`,
            category,
            categoryLabel: localeCategory?.name ?? data.name,
            fromSymbol: fromUnit.symbol,
            toSymbol: toUnit.symbol,
            fromName: fromUnit.name,
            toName: toUnit.name,
            label,
            fromNameForms: localizedNameForms(category, fromUnit),
            toNameForms: localizedNameForms(category, toUnit),
            keywords,
            keywordsLower: keywords.map((keyword) => keyword.toLowerCase()),
            pairUrl,
            kind: 'unit' as const,
            siPrefixMeta: undefined,
          };
        }),
    );
  });
}

// The units a complete piece of text means as a whole: a symbol, name, alias or notation ("feet",
// "pounds", "N/mm²", "kph"). A unit typed that way lists its pairs even though the text isn't a
// prefix of the unit's symbol or name. Whole text only, so partial input ("n/m", "d") still matches
// by prefix alone, and nothing outside the parser's own alias list ever matches. SI prefix rows
// keep matching by prefix name or symbol only ("meter" is also the alias of the prefix m).
type Reading = (category: UnitCategory, symbol: string) => boolean;
const readAs = (text: string): Reading => {
  const entries = text
    ? resolveUnitCandidates(text).filter((entry) => entry.category !== 'SI Prefixes')
    : [];
  return (category, symbol) =>
    entries.some((entry) => entry.category === category && entry.symbol === symbol);
};

/** The items that match the (already normalized) query. */
export function filterFinderItems(items: ConversionComboboxItem[], normalizedSearch: string): ConversionComboboxItem[] {
  const hasUnitCharacters = hasLettersAfterConnectors(normalizedSearch);

  if (!normalizedSearch || !hasUnitCharacters) {
    return items;
  }

  // A unit typed with the other m/M prefix ("mHz", "ML"): not listed. Nothing matches; Enter shows
  // the parser's explanation instead of suggesting the unit 10⁹ off. While it's still the start of
  // a listed symbol in this case ("5 MH" on the way to MHz), that unit's pairs only.
  if (findUnlistedExactSymbol(normalizedSearch)) {
    const lastWord = normalizedSearch.trim().split(/\s+/).pop() ?? '';
    if (splitAtConnector(normalizedSearch) || !findUnlistedExactSymbol(lastWord)) return [];
    return items.filter((item) => item.kind !== 'si-prefix' && item.fromSymbol !== lastWord && item.fromSymbol.startsWith(lastWord));
  }

  const lowerSearch = normalizedSearch.toLowerCase().trim();
  
  // Check if there's a number in the query (including scientific notation)
  // Examples: "20", "1.5", "2e5", "3.14e-2"
  const hasNumbers = /\d/.test(lowerSearch);
  
  // Connector word (to, in, into) with unit text before it; "in" inside a symbol doesn't count
  const connectorSplit = splitAtConnector(lowerSearch);
  const hasConnector = connectorSplit !== null;

  // A negative number: only temperatures and temperature differences (allowsNegative)
  const hasNegativeNumber = /^-\d/.test(lowerSearch.trim());

  // CASE 1: NO NUMBERS
  if (!hasNumbers) {
    // A connector word is only a connector if there's text BEFORE it
    // "kg to g" = connector, "to" or "t" = just searching for units starting with "to"/"t"
    // Sub-case 1a: Has real connector with text before it (e.g., "kg to g", "ton in lb")
    if (connectorSplit) {
      const beforeConnector = connectorSplit.before.trim();
      const afterConnector = connectorSplit.after.trim();
      const fromReading = readAs(beforeConnector);
      const toReading = readAs(afterConnector);
      return items.filter((item) => {
        // Must match from unit
        const matchesFrom =
          symbolStartsWith(item.fromSymbol, beforeConnector) ||
          nameStartsWith(item.fromNameForms, beforeConnector) ||
          fromReading(item.category, item.fromSymbol);

        if (!matchesFrom) return false;

        // If no to unit yet, show all conversions from this unit
        if (!afterConnector) return true;

        // Must match to unit
        return (
          symbolStartsWith(item.toSymbol, afterConnector) ||
          nameStartsWith(item.toNameForms, afterConnector) ||
          toReading(item.category, item.toSymbol)
        );
      });
    }

    // Sub-case 1b: No connector (e.g., "t", "to", "ton", "time", "mass", "weight")
    const searchText = lowerSearch.trim();
    
    if (!searchText) {
      return items;
    }

    const searchReading = readAs(searchText);
    return items.filter((item) => {
      const categoryLower = item.category.toLowerCase();

      // Simple startsWith matching on:
      // 1. Category name
      // 2. From unit symbol
      // 3. From unit name
      // 4. Category keywords (synonyms like "weight", "distance", "money")
      // 5. The whole text as a unit notation or alias ("cc", "N/mm²")
      return (
        categoryLower.startsWith(searchText) ||
        symbolStartsWith(item.fromSymbol, searchText) ||
        nameStartsWith(item.fromNameForms, searchText) ||
        item.keywordsLower.some((keyword) => keyword.startsWith(searchText)) ||
        searchReading(item.category, item.fromSymbol)
      );
    });
  }

  // CASE 2: HAS NUMBERS, NO CONNECTOR
  // User typing: "20", "20 k", "20 kg", "1e5 m", "-20 celsius", "100 kg g"
  if (hasNumbers && !hasConnector) {
    // Extract just the text part (remove numbers, scientific notation, signs)
    // Keep minus sign only if followed immediately by digit (for negative temp check)
    const textPart = lowerSearch.replace(NUMBER_TOKEN_RE, keepPer100Digits).replace(/\s+/g, ' ').trim();
    
    if (!textPart) {
      // Just a number, show everything
      return items;
    }

    // Check if there are multiple unit tokens (e.g., "100 kg g" = from-unit + to-unit)
    const unitTokens = textPart.split(/\s+/).filter(t => t.length > 0);
    
    // CASE 2a: Single unit token - match from unit only. Also a multi-word text that is one unit
    // as a whole ("5 fl oz", "5 us dollar", "5 kg m/s²") or the start of a unit's name ("5 mile
    // per g", "5 liters per 100"), before it's split into from + to below.
    const textReading = readAs(textPart);
    if (
      unitTokens.length === 1 ||
      resolveUnitCandidates(textPart).length > 0 ||
      startsAUnitName(textPart)
    ) {
      return items.filter((item) => {
        // If negative number, only show the categories that allow one
        if (hasNegativeNumber && !allowsNegative(item.category)) {
          return false;
        }

        // Match from unit only
        return (
          symbolStartsWith(item.fromSymbol, textPart) ||
          nameStartsWith(item.fromNameForms, textPart) ||
          textReading(item.category, item.fromSymbol)
        );
      });
    }
    
    // CASE 2b: Multiple unit tokens - try to match from-unit + to-unit
    // e.g., "100 kg g", "50 m ft", "20 celsius fahrenheit"
    if (unitTokens.length >= 2) {
      const fromUnitToken = unitTokens[0];
      const toUnitToken = unitTokens.slice(1).join(' '); // Rest could be multi-word
      const fromReading = readAs(fromUnitToken);
      const toReading = readAs(toUnitToken);
      
      return items.filter((item) => {
        // If negative number, only show the categories that allow one
        if (hasNegativeNumber && !allowsNegative(item.category)) {
          return false;
        }

        // Must match from unit
        const matchesFrom =
          symbolStartsWith(item.fromSymbol, fromUnitToken) ||
          nameStartsWith(item.fromNameForms, fromUnitToken) ||
          fromReading(item.category, item.fromSymbol);

        if (!matchesFrom) return false;

        // Must match to unit
        return (
          symbolStartsWith(item.toSymbol, toUnitToken) ||
          nameStartsWith(item.toNameForms, toUnitToken) ||
          toReading(item.category, item.toSymbol)
        );
      });
    }
  }

  // CASE 3: HAS NUMBERS AND CONNECTOR
  // User typing: "20 kg to", "20 kg to g", "20 kg to gra", "1e5 m to km", "-20 celsius to f"
  if (hasNumbers && connectorSplit) {
    // Split by connector word
    const beforeConnector = connectorSplit.before;
    const afterConnector = connectorSplit.after.trim();

    // Extract from unit (text after number, before connector)
    // Remove numbers, scientific notation, extra spaces
    const fromUnitText = beforeConnector.replace(NUMBER_TOKEN_RE, keepPer100Digits).replace(/\s+/g, ' ').trim();
    
    // Extract to unit (text after connector)
    const toUnitText = afterConnector.replace(NUMBER_TOKEN_RE, keepPer100Digits).replace(/\s+/g, ' ').trim();
    const fromReading = readAs(fromUnitText);
    const toReading = readAs(toUnitText);

    return items.filter((item) => {
      // If negative number, only show the categories that allow one
      if (hasNegativeNumber && !allowsNegative(item.category)) {
        return false;
      }

      // Must match from unit
      const matchesFrom =
        symbolStartsWith(item.fromSymbol, fromUnitText) ||
        nameStartsWith(item.fromNameForms, fromUnitText) ||
        fromReading(item.category, item.fromSymbol);

      if (!matchesFrom) return false;

      // If no to unit typed yet, show all conversions from this unit
      if (!toUnitText) return true;

      // Must match to unit
      return (
        symbolStartsWith(item.toSymbol, toUnitText) ||
        nameStartsWith(item.toNameForms, toUnitText) ||
        toReading(item.category, item.toSymbol)
      );
    });
  }

  return items;
}

export function orderFinderCategories(items: ConversionComboboxItem[]): UnitCategory[] {
  const categoriesInItems = Array.from(new Set(items.map((item) => item.category)));
  const extras = categoriesInItems.filter(
    (category) => !categoryDisplayOrder.includes(category as UnitCategory),
  );

  const combined = [
    ...categoryDisplayOrder,
    ...extras,
  ].filter((category): category is UnitCategory => categoriesInItems.includes(category as UnitCategory));

  const uniqueOrdered: UnitCategory[] = [];
  combined.forEach((category) => {
    if (!uniqueOrdered.includes(category)) {
      uniqueOrdered.push(category);
    }
  });
  return uniqueOrdered;
}

export function sortFinderItems(
  baseItems: ConversionComboboxItem[],
  orderedCategories: UnitCategory[],
  normalizedSearch: string,
): ConversionComboboxItem[] {
  const categoryRank = new Map<UnitCategory, number>();
  orderedCategories.forEach((cat, index) => {
    categoryRank.set(cat, index);
  });

  const rankOf = (category: UnitCategory) =>
    categoryRank.has(category) ? (categoryRank.get(category) as number) : orderedCategories.length;

  const normalizedItems = baseItems.map((item) =>
    item.kind === 'si-prefix'
      ? { ...item, category: 'SI Prefixes' as UnitCategory }
      : item,
  );

  // Get the search text to prioritize matching from units
  const searchQuery = normalizedSearch.toLowerCase().trim();
  const searchText = searchQuery.replace(/[\d.,\s-]+/g, '').replace(/\b(to|in|into)\b/g, '').trim();

  // A from-unit typed with its exact symbol case where that symbol clashes with another unit
  // once lowercased ("kN" vs knot "kn", "PS" vs picosecond "ps", "Nm" vs nanometer "nm") puts
  // that unit's pairs first; typed the other way ("kn", "ps", "nm") the older unit stays first.
  const connectorSplit = splitAtConnector(normalizedSearch);
  const fromText = (connectorSplit ? connectorSplit.before : normalizedSearch)
    .replace(NUMBER_TOKEN_RE, keepPer100Digits)
    .replace(/\s+/g, ' ')
    .trim();
  const firstToken = fromText.split(' ')[0] ?? '';
  const exactText = [fromText, firstToken].find((text) => getCaseExactUnitMatch(text)) ?? '';
  const exactUnit = exactText ? getCaseExactUnitMatch(exactText) : null;
  const isExactUnit = (item: ConversionComboboxItem) =>
    exactUnit !== null && item.category === exactUnit.category && item.fromSymbol === exactUnit.symbol;
  // Right after it, the unit the same letters spell in another case ("5 S": siemens, then the
  // second; "5 T": tesla, then the tonne), before units that only start with them.
  const isCaseTwin = (item: ConversionComboboxItem) =>
    item.kind !== 'si-prefix' && !isExactUnit(item) && item.fromSymbol.toLowerCase() === exactText.toLowerCase();

  // The unit the parser reads the typed from-unit as goes first within its category, so the
  // first suggestion (what Enter picks) matches the parser: "30 mpg" -> MPG (US), not MPG (UK).
  const parserFrom = fromText ? resolveUnitText(fromText) ?? (firstToken !== fromText ? resolveUnitText(firstToken) : null) : null;
  const isParserFrom = (item: ConversionComboboxItem) =>
    parserFrom !== null && item.category === parserFrom.category && item.fromSymbol === parserFrom.symbol;
  // A compound symbol typed exactly goes before every category, ahead of other categories' units
  // that only start with it: "kg/m" and "lb/ft" are linear density, not Density's kg/m³ and lb/ft³.
  const exactCompoundFrom =
    parserFrom !== null && fromText.includes('/') && squash(parserFrom.symbol.toLowerCase()) === squash(fromText.toLowerCase());

  // The same for the to-unit, where one category has two units that differ only in case ("5 kW
  // to MW" is megawatts, "5 kW to mw" and "5 kW to mW" milliwatts): the parser's reading first.
  const toText = connectorSplit
    ? connectorSplit.after.replace(NUMBER_TOKEN_RE, keepPer100Digits).replace(/\s+/g, ' ').trim()
    : '';
  const parserTo = toText ? resolveUnitText(toText) : null;
  const isParserTo = (item: ConversionComboboxItem) =>
    parserTo !== null && item.category === parserTo.category && item.toSymbol === parserTo.symbol;

  // When the query names both units and the parser reads it as a pair, that pair goes first: the
  // first row is what Enter picks, and a pair from a higher-ranked category whose symbols merely
  // start the same way must not win ("5 hp to PS" listed hPa → psi first, "5 W to kW" Wh → kWh,
  // "5 B to MB" bar → mbar).
  let parsedPairValue: string | null = null;
  if (toText) {
    const parsed = parseConversionQuery(normalizedSearch);
    if (parsed.ok && parsed.kind === 'unit' && parsed.fromUnit !== parsed.toUnit) {
      parsedPairValue = `${parsed.category}:${parsed.fromUnit}:${parsed.toUnit}`;
    }
  }

  // Step 2 below: whether an item's from-unit name in any of its forms starts with the search
  // ("pounds p" is the start of psi's "pounds per square inch", "calo" of kcal's "calorie").
  // Once per unit per call, keyed by the unit's shared forms array.
  const nameMatchCache = new Map<string[], boolean>();
  const fromNameMatches = (item: ConversionComboboxItem) => {
    let matches = nameMatchCache.get(item.fromNameForms);
    if (matches === undefined) {
      matches = squashedForms(item.fromNameForms).some((form) => form.startsWith(searchText));
      nameMatchCache.set(item.fromNameForms, matches);
    }
    return matches;
  };

  return normalizedItems.sort((a, b) => {
    // The parser's reading of a complete "A to B" query (see above)
    if (parsedPairValue) {
      const aParsed = a.value === parsedPairValue;
      if (aParsed !== (b.value === parsedPairValue)) return aParsed ? -1 : 1;
    }

    // 0. Exact-case symbol match, then its twin in another case (see above)
    if (exactUnit) {
      const aExact = isExactUnit(a);
      if (aExact !== isExactUnit(b)) return aExact ? -1 : 1;
      const aTwin = isCaseTwin(a);
      if (aTwin !== isCaseTwin(b)) return aTwin ? -1 : 1;
    }

    // 0b. A compound symbol typed exactly (see above)
    if (exactCompoundFrom) {
      const aParser = isParserFrom(a);
      if (aParser !== isParserFrom(b)) return aParser ? -1 : 1;
    }

    // 1. Sort by category rank first
    const rankDiff = rankOf(a.category) - rankOf(b.category);
    if (rankDiff !== 0) return rankDiff;

    // 1b. Within the category, the parser's reading of the from-unit (see above)
    if (parserFrom) {
      const aParser = isParserFrom(a);
      if (aParser !== isParserFrom(b)) return aParser ? -1 : 1;
    }

    // 1c. Then the parser's reading of the to-unit (see above)
    if (parserTo) {
      const aParserTo = isParserTo(a);
      if (aParserTo !== isParserTo(b)) return aParserTo ? -1 : 1;
    }

    // 2. Within same category, prioritize items where FROM unit starts with search
    if (searchText) {
      const aFromLower = a.fromSymbol.toLowerCase();
      const bFromLower = b.fromSymbol.toLowerCase();

      // A from-symbol equal to the search beats one that only starts with it, so "fl oz",
      // "pt" and "gal" list the US unit before "fl oz (UK)", "pt (UK)", "gal (UK)". searchText has
      // its spaces, digits and hyphens removed, so symbols are compared squashed too.
      const aExactSymbol = squash(aFromLower) === searchText;
      const bExactSymbol = squash(bFromLower) === searchText;
      if (aExactSymbol !== bExactSymbol) return aExactSymbol ? -1 : 1;

      // The symbol or the name (in any of its forms, which include the name itself) starts with it
      const aFromMatches =
        aFromLower.startsWith(searchText) || squash(aFromLower).startsWith(searchText) || fromNameMatches(a);
      const bFromMatches =
        bFromLower.startsWith(searchText) || squash(bFromLower).startsWith(searchText) || fromNameMatches(b);

      if (aFromMatches && !bFromMatches) return -1;
      if (!aFromMatches && bFromMatches) return 1;

      // Two units whose names differ only in a bracket ("Mile per Gallon (US)" / "(UK)"): the one
      // the bare name means first ("mile per gallon" is MPG (US), as "mpg" is), not "UK" < "US".
      if (aFromMatches && a.fromSymbol !== b.fromSymbol && a.category === b.category) {
        const aBare = withoutBrackets(a.fromName.toLowerCase());
        if (aBare === withoutBrackets(b.fromName.toLowerCase())) {
          const preferred = resolveUnitText(aBare);
          if (preferred?.symbol === a.fromSymbol) return -1;
          if (preferred?.symbol === b.fromSymbol) return 1;
        }
      }
    }

    // 3. Finally sort alphabetically by label
    return a.label.localeCompare(b.label);
  });
}

// --- Row hints ("N/mm² = MPa") -------------------------------------------------------------

type SideReading = { typed: string; entries: AliasEntry[] };
export type FinderReadings = { from: SideReading | null; to: SideReading | null };

const stripNumbers = (text: string) =>
  text.replace(NUMBER_TOKEN_RE, keepPer100Digits).replace(/\s+/g, ' ').trim();

/** What the typed from- and to-unit text each mean as a whole, in the case they were typed. */
export function getFinderReadings(normalizedSearch: string): FinderReadings {
  const split = normalizedSearch ? splitAtConnector(normalizedSearch) : null;
  const fromText = stripNumbers(split ? split.before : normalizedSearch);
  const toText = split ? stripNumbers(split.after) : '';
  const reading = (text: string): SideReading | null =>
    text ? { typed: text, entries: resolveUnitCandidates(text) } : null;
  return { from: reading(fromText), to: reading(toText) };
}

// The notation as it's properly written when the typed text is one ("n/mm2" -> "N/mm²").
function displayTyped(category: UnitCategory, symbol: string, typed: string): string {
  return findNotationAsTyped(category, symbol, typed)?.text ?? typed;
}

/**
 * "N/mm² = MPa" for a row whose unit was typed as a notation or alias rather than as (the start
 * of) its own symbol or name, so it's clear why the row is listed. Null otherwise.
 */
export function getFinderItemNote(item: ConversionComboboxItem, readings: FinderReadings): string | null {
  if (item.kind === 'si-prefix') return null;
  const parts: string[] = [];
  const side = (reading: SideReading | null, symbol: string, name: string) => {
    if (!reading) return;
    const typedLower = reading.typed.toLowerCase();
    if (symbolStartsWith(symbol, typedLower) || name.toLowerCase().startsWith(typedLower)) return;
    if (startsLocaleName(item.category, symbol, typedLower)) return;
    if (!reading.entries.some((entry) => entry.category === item.category && entry.symbol === symbol)) return;
    const note = `${displayTyped(item.category, symbol, reading.typed)} = ${symbol}`;
    const everydayHint = getEverydayNameHint(symbol, reading.typed);
    parts.push(everydayHint ? `${note} ${everydayHint}` : note);
  };
  side(readings.from, item.fromSymbol, item.fromName);
  side(readings.to, item.toSymbol, item.toName);
  return parts.length > 0 ? parts.join(' · ') : null;
}

/**
 * For a query whose two sides are the same unit ("5 N/mm2 to MPa", "5 kg to kg"), the message
 * shown instead of "No conversion found": a same-unit pair has no row of its own, but Enter still
 * converts it. (cc to mL isn't one: cm³ and mL are two listed units with a row each.)
 */
export function getSameUnitMessage(normalizedSearch: string): string | null {
  const parts = getSameUnitParts(normalizedSearch);
  if (!parts) return null;
  const { a, b } = parts;
  return parts.identical
    ? 'Both sides are the same unit. Press Enter to convert.'
    : `${a} and ${b} are the same unit (1 ${a} = 1 ${b}). Press Enter to convert.`;
}

/** The two sides as typed, for getSameUnitMessage's text in another language. */
export function getSameUnitParts(normalizedSearch: string): { a: string; b: string; identical: boolean } | null {
  if (!normalizedSearch) return null;
  const parsed = parseConversionQuery(normalizedSearch);
  if (!parsed.ok || parsed.kind !== 'unit' || parsed.fromUnit !== parsed.toUnit) return null;
  const { from, to } = getFinderReadings(normalizedSearch);
  if (!from || !to) return null;
  const a = displayTyped(parsed.category, parsed.fromUnit, from.typed);
  const b = displayTyped(parsed.category, parsed.toUnit, to.typed);
  return { a, b, identical: squashNotation(a) === squashNotation(b) };
}

