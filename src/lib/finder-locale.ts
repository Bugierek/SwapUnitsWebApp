// The finder's reading of the chosen language, on top of English (which always works: symbols,
// English names, aliases and notations mean the same on every page). Set by the LocaleProvider when
// a language loads; null in English, on the server and in tests unless a test sets it. The parser
// (conversion-query-parser) and the list (finder-suggestions) read it; nothing here imports them.
//
// Every form of a unit's translated name is an alias of that unit ("kilogramów", "w funtach" ->
// "funtach"). The chosen language wins: where a translated word is also an English alias or symbol
// of another unit, the translated reading is the default ("cal" is the inch in Polish, not the
// small calorie) and the English one comes by context ("5 cal to J"). Where nothing clashes,
// English names and every symbol work as on English pages. Forms are also indexed without
// diacritics ("funtow").
//
// This module is what every page loads: the active language and the helpers the finder calls per
// keystroke. Building a language's word index (finder-locale-build.ts) loads with the language.

export type FinderLocaleAlias = { alias: string; symbol: string; category: string };

export type FinderLocale = {
  locale: string;
  connectors: string[];
  fromWords: string[];
  /** Longest first, so "ile to jest" is removed before "ile". */
  stopWords: string[];
  /** The stop words compiled: anywhere in a query (bounded by letters of any script), and at its start. */
  stopWordPatterns: RegExp[];
  leadingStopWordPatterns: RegExp[];
  /** Exact-case words, compiled, rewritten to a symbol before parsing ("KM" -> "PS"). */
  exactCase: Array<[RegExp, string]>;
  decimalComma: boolean;
  /** Words for the units of mixed quantities ("5 stóp 7 cali"), by symbol: ft, in, lb, oz, h, min, s. */
  compoundTokens: Record<string, string[]>;
  /** Words that join a name's parts as "per" does ("na"): a number after one is part of the name. */
  perWords: string[];
  /** Lowercase aliases in unit-data order. */
  aliases: FinderLocaleAlias[];
  /** Lowercase name forms per unit (key `category\u0000symbol`), for prefix matching in the list. */
  nameForms: Map<string, string[]>;
  /** Lowercase category names and keywords. */
  categoryAliases: Array<{ alias: string; category: string }>;
  /** Category label and keywords for list rows. */
  categoryLabels: Map<string, { name: string; keywords: string[] }>;
  /** SI prefix names in the language, by prefix symbol ("µ" -> "mikro"). */
  prefixNames: Map<string, string[]>;
};

let active: FinderLocale | null = null;
let version = 0;

export const getFinderLocale = (): FinderLocale | null => active;
/** Changes whenever the language changes; caches built from the locale key on it. */
export const getFinderLocaleVersion = (): number => version;

const listeners = new Set<() => void>();

/** Calls `listener` whenever the language changes (for useSyncExternalStore); returns the unsubscribe. */
export function subscribeFinderLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Sets the finder's language: buildFinderLocale(bundle) from finder-locale-build.ts, or null for English. */
export function setFinderLocale(locale: FinderLocale | null): void {
  active = locale;
  version += 1;
  listeners.forEach((listener) => listener());
}

export const unitKey = (category: string, symbol: string) => `${category}\u0000${symbol}`;

/** "funtów" -> "funtow", "złoty" -> "zloty", "mètre" -> "metre": accents dropped (ł has none to drop). */
export const foldDiacritics = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFC');

/** Letters of any script, for word boundaries that work with ł, ó, ż (\b doesn't). */
export const WORD_CHAR = '\\p{L}\\p{N}';

/** For patterns with the u flag (unlike the parser's escapeRegex, it leaves - alone: the u flag rejects \-). */
export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The query with the language's number format read as the parser expects: a decimal comma
 * between digits ("1,5" -> "1.5") and digits grouped with spaces ("1 000" -> "1000"), and its
 * exact-case words rewritten ("150 KM" -> "150 PS"). English text is returned unchanged.
 */
export function normalizeLocaleQuery(query: string): string {
  const locale = active;
  if (!locale) return query;
  let result = query;
  if (locale.decimalComma) {
    result = result
      .replace(/(^|[^\d.,])(\d{1,3}(?:[   ]\d{3})+)(?=$|[^\d])/g, (match, before: string, digits: string) => `${before}${digits.replace(/[   ]/g, '')}`)
      .replace(/(\d),(\d)/g, '$1.$2');
  }
  locale.exactCase.forEach(([pattern, symbol]) => {
    result = result.replace(pattern, `$1${symbol}`);
  });
  return result;
}

/** A regex alternation of the language's connector words, or null in English. */
export function localeConnectorPattern(): string | null {
  return active && active.connectors.length > 0 ? active.connectors.map(escapeRegex).join('|') : null;
}

