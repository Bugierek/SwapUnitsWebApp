// What a translated language ships: interface messages, unit and category names, and the words
// the finder reads in that language. Loaded on the client only when the language is chosen (one
// chunk per language), and imported directly by tests.

import type { Locale as DateFnsLocale } from 'date-fns';
import type { TranslatedLocale } from '@/i18n/config';
import type { Catalog } from '@/i18n/translate';

/**
 * A unit's name in the forms a sentence needs. Polish has them all; a language without cases
 * repeats the same word. `aliases` are other words typed for this unit only (the finder reads them).
 */
export type UnitNameForms = {
  /** Nominative singular, lowercase as mid-sentence: "kilogram", "mila na galon (USA)". */
  nom: string;
  /** Genitive singular (after fractions: "1,5 kilograma"). */
  gen: string;
  /** Nominative plural (after 2–4: "2 kilogramy"). */
  nomPl: string;
  /** Genitive plural (after 5+: "5 kilogramów"). */
  genPl: string;
  /** Locative plural ("w kilogramach"). */
  locPl: string;
  aliases?: string[];
};

export type LocaleUnits = Record<string, Record<string, UnitNameForms>>;

export type LocaleCategories = {
  categories: Record<string, { name: string; nameLower: string; keywords: string[] }>;
  sections: Record<string, string>;
};

/** The finder's words in a language (see conversion-query-parser's locale support). */
export type LocaleFinderWords = {
  /** Words between the two units: "na", "w", "do" ("5 kg na funty"). */
  connectors: string[];
  /** Words before the from-unit, ignored: "z" ("z kg na lb"). */
  fromWords: string[];
  /** Words and phrases ignored anywhere: "ile to", "przelicz". Longest first is not required. */
  stopWords: string[];
  /** Words that mean a unit only in this exact case: "KM" (koń mechaniczny) is PS, "km" stays km. */
  exactCase?: Record<string, string>;
  /** Words for the units of mixed quantities ("5 stóp 7 cali"), by symbol: ft, in, lb, oz, h, min, s. */
  compoundTokens?: Record<string, string[]>;
  /** The word that joins a name's parts, as English "per" ("litr na 100 km"); a number after it belongs to the name. */
  perWords?: string[];
};

export type LocaleBundle = {
  locale: TranslatedLocale;
  ui: Catalog;
  units: LocaleUnits;
  categories: LocaleCategories;
  finder: LocaleFinderWords;
  /** date-fns's locale for the language (dates in the history list and favorites). */
  dateLocale: DateFnsLocale;
};

const bundleRequests = new Map<TranslatedLocale, Promise<LocaleBundle>>();

/** A language's bundle (locales/<locale>/index.ts), one chunk per language, requested once. */
export function loadLocaleBundle(locale: TranslatedLocale): Promise<LocaleBundle> {
  let request = bundleRequests.get(locale);
  if (!request) {
    request = import(`@/i18n/locales/${locale}/index.ts`).then((mod) => mod.default as LocaleBundle);
    request.catch(() => bundleRequests.delete(locale));
    bundleRequests.set(locale, request);
  }
  return request;
}

/** A category page's copy (category-info.ts's text fields) in a language. */
export type CategoryCopy = {
  title: string;
  heroTagline: string;
  description: string;
  intro: string;
  quickTips: string[];
  useCases: string[];
  seo: { title: string; description: string };
  faq: Array<{ question: string; answer: string }>;
};

/** The file name of a category's copy: its slug with "/" as "-" (standards/nist-si-tenfold). */
export const categoryCopyFile = (slug: string) => slug.replace(/\//g, '-');

export function loadCategoryCopy(locale: TranslatedLocale, slug: string): Promise<CategoryCopy | null> {
  return import(`@/i18n/locales/${locale}/category-copy/${categoryCopyFile(slug)}.json`)
    .then((mod) => (mod.default ?? mod) as CategoryCopy)
    .catch(() => null);
}
