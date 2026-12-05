// The page's language on the server: messages, names and numbers for metadata, JSON-LD and
// anything else rendered outside the client islands. Same functions as the islands and hooks, so
// the server text and the page text agree.

import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/config';
import { categoryCopyFile, type CategoryCopy, type LocaleBundle } from '@/i18n/locale-bundle';
import { createTranslator, englishTranslator, type Translator } from '@/i18n/translate';
import { localizeNumberText } from '@/i18n/numbers';
import {
  capitalize,
  localizedCategoryName,
  localizedCategoryNameInSentence,
  localizedUnitName,
  localizedUnitNameForCount,
  localizedUnitNameInSentence,
} from '@/i18n/unit-names';

export type ServerI18n = {
  locale: Locale;
  bundle: LocaleBundle | null;
  t: Translator;
  /** English-formatted numbers in text, in the language's format. */
  numbers: (text: string) => string;
  unit: (category: string, symbol: string, name: string) => string;
  unitInSentence: (category: string, symbol: string, name: string) => string;
  unitForCount: (category: string, symbol: string, name: string, count: number) => string;
  category: (category: string, name?: string) => string;
  categoryInSentence: (category: string, name?: string) => string;
  /** "Kilograms to pounds" in the language (useNames().pair's rule); English keeps `englishName`. */
  pair: (category: string, from: { symbol: string; name: string }, to: { symbol: string; name: string }, englishName: string) => string;
};

const loadBundle = async (locale: Locale): Promise<LocaleBundle | null> =>
  locale === DEFAULT_LOCALE ? null : ((await import(`@/i18n/locales/${locale}/index.ts`)).default as LocaleBundle);

export async function getI18n(locale: Locale): Promise<ServerI18n> {
  const bundle = await loadBundle(locale);
  const t = bundle ? createTranslator(locale, bundle.ui) : englishTranslator;
  return {
    locale,
    bundle,
    t,
    numbers: (text) => localizeNumberText(text, locale),
    unit: (category, symbol, name) => localizedUnitName(bundle, category, symbol, name),
    unitInSentence: (category, symbol, name) => localizedUnitNameInSentence(bundle, category, symbol, name),
    unitForCount: (category, symbol, name, count) => localizedUnitNameForCount(bundle, locale, category, symbol, name, count),
    category: (category, name = category) => localizedCategoryName(bundle, category, name),
    categoryInSentence: (category, name = category) => localizedCategoryNameInSentence(bundle, category, name),
    pair: (category, from, to, englishName) => {
      if (!bundle) return englishName;
      const plural = (unit: { symbol: string; name: string }) => localizedUnitNameForCount(bundle, locale, category, unit.symbol, unit.name, 2);
      return capitalize(t('{from} to {to}', { from: plural(from), to: plural(to) }));
    },
  };
}

/** A category page's copy in a language (null in English, or when it has none). */
export async function getCategoryCopy(locale: Locale, slug: string): Promise<CategoryCopy | null> {
  if (locale === DEFAULT_LOCALE) return null;
  try {
    const mod = await import(`@/i18n/locales/${locale}/category-copy/${categoryCopyFile(slug)}.json`);
    return (mod.default ?? mod) as CategoryCopy;
  } catch {
    return null;
  }
}

/** The [locale] segment's language (the layout has already 404'd anything that isn't one). */
export async function localeParam(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  return isLocale(locale) ? locale : DEFAULT_LOCALE;
}
