// Page metadata in the page's language: title and description as given (already translated), a
// self-referencing canonical, hreflang alternates between the indexable versions (rollout.ts),
// noindex for translated pages outside the launch set, and the Open Graph locale.

import type { Metadata } from 'next';
import { DEFAULT_LOCALE, LOCALE_INFO, localizePath, type Locale } from '@/i18n/config';
import { indexedTranslations, isIndexable, languageAlternates } from '@/i18n/rollout';
import { getI18n, localeParam } from '@/i18n/server';

export type PageMetadataInput = {
  /** The page's own title part; the layout's template adds " | SwapUnits". */
  title: string;
  description: string;
  type?: 'website' | 'article';
  /** Extra noindex for this page in every language (English pages that shouldn't be indexed). */
  noindex?: boolean;
};

/** Metadata for the page at English path `path` (/units, /conversions/...) in `locale`. */
export function pageMetadata(locale: Locale, path: string, { title, description, type = 'website', noindex = false }: PageMetadataInput): Metadata {
  const url = localizePath(path, locale);
  const indexable = !noindex && isIndexable(locale, path);
  const languages = indexable ? languageAlternates(path) : null;
  const socialTitle = `${title} | SwapUnits`;
  return {
    title,
    description,
    alternates: { canonical: url, ...(languages ? { languages } : {}) },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title: socialTitle,
      description,
      url,
      siteName: 'SwapUnits',
      type,
      locale: LOCALE_INFO[locale].ogLocale,
      ...(indexable
        ? { alternateLocale: [DEFAULT_LOCALE, ...indexedTranslations(path)].filter((other) => other !== locale).map((other) => LOCALE_INFO[other].ogLocale) }
        : {}),
    },
    twitter: { card: 'summary_large_image', title: socialTitle, description },
  };
}

/**
 * generateMetadata for a page whose title and description are fixed messages (msg('…') literals,
 * so the catalog test finds them): `export const generateMetadata = translatedMetadata(PATH, {…})`.
 */
export const translatedMetadata =
  (path: string, text: { title: string; description: string; type?: 'website' | 'article'; noindex?: boolean }) =>
  async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const locale = await localeParam(params);
    const { t } = await getI18n(locale);
    return pageMetadata(locale, path, { ...text, title: t(text.title), description: t(text.description) });
  };
