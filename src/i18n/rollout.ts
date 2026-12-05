// Which translated pages search engines may index. Every page exists in every language (rendered
// on the server in that language), but a translated page is indexable, listed in the sitemap and
// named in hreflang only when its language is `indexed` (config.ts) and the page is in the launch
// set below. Everything else in a translated language is noindex. English is always indexable.
//
// The launch set is the pages most worth translating first: the homepage, the hubs (all units,
// calculators), every category page and the homepage's popular pairs. Widen it once these show up
// as indexed in Search Console, rather than publishing thousands of pages at once.

import { DEFAULT_LOCALE, LOCALES, localizePath, LOCALE_INFO, type Locale } from '@/i18n/config';
import { categoryDisplayOrder } from '@/lib/unit-data';
import { getCategoryPath } from '@/lib/category-slugs';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import { HOME_POPULAR_PAIRS } from '@/lib/popular-pairs';
import { CALCULATORS, CALCULATORS_PATH } from '@/lib/calculators/registry';
import { UNITS_PATH } from '@/lib/unit-pages';

/** English paths of the pages indexable in translated languages. */
export const LAUNCH_PATHS: ReadonlySet<string> = new Set([
  '/',
  UNITS_PATH,
  CALCULATORS_PATH,
  ...CALCULATORS.map((calculator) => calculator.path),
  ...categoryDisplayOrder.map(getCategoryPath),
  ...HOME_POPULAR_PAIRS.map(({ category, from, to }) => buildConversionPairUrl(category, from, to)),
]);

/** Whether the page at English path `path` may be indexed in `locale`. */
export const isIndexable = (locale: Locale, path: string): boolean =>
  locale === DEFAULT_LOCALE || (LOCALE_INFO[locale].indexed && LAUNCH_PATHS.has(path));

/** The translated languages in which the page at `path` is indexable. */
export const indexedTranslations = (path: string): Locale[] =>
  LOCALES.filter((locale) => locale !== DEFAULT_LOCALE && isIndexable(locale, path));

/**
 * hreflang alternates for the page at English path `path`: every indexable version, English as
 * x-default, or null when only the English page is indexable (no alternates needed).
 */
export function languageAlternates(path: string): Record<string, string> | null {
  const translations = indexedTranslations(path);
  if (translations.length === 0) return null;
  const languages: Record<string, string> = { en: path };
  for (const locale of translations) languages[locale] = localizePath(path, locale);
  languages['x-default'] = path;
  return languages;
}
