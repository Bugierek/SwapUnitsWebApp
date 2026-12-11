// The site's languages. English is the source: its text is written in the code and served at the
// root (/conversions/...). Every other language has its own URLs under its code (/pl/conversions/...),
// rendered on the server from src/i18n/locales/<locale>/. Adding a language: see docs/translations.md
// (`node scripts/i18n/language.mjs add <code>` adds the entry here, its folder and its provider).
// No imports: next.config.ts loads this file to build the locale rewrites.

export const LOCALES = ['en', 'pl', 'fr', 'es', 'pt'] as const;
export type Locale = (typeof LOCALES)[number];
export type TranslatedLocale = Exclude<Locale, 'en'>;

export const DEFAULT_LOCALE: Locale = 'en';
/** The last language picked in the language menu: only a preference, read by the suggestion banner. */
export const LOCALE_STORAGE_KEY = 'swapunits-locale';

export type LocaleInfo = {
  /** The language's own name, as the language menu shows it. */
  name: string;
  /** BCP 47 locale for Intl number and date formatting. */
  intlLocale: string;
  /** Whether numbers are written with a decimal comma (1,5) and typed that way. */
  decimalComma: boolean;
  /** Open Graph locale (og:locale). */
  ogLocale: string;
  /**
   * Whether search engines may index this language's launch pages (src/i18n/rollout.ts). Set it
   * only once the language is complete (`language.mjs status` shows nothing left); until then all
   * its pages are noindex and out of the sitemap. English is always indexed.
   */
  indexed: boolean;
  /** The suggestion banner on English pages, in this language: "This page is available in …". */
  suggestion: { text: string; action: string; dismiss: string };
};

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  en: { name: 'English', intlLocale: 'en-US', decimalComma: false, ogLocale: 'en_US', indexed: true, suggestion: { text: 'This page is available in English.', action: 'Open', dismiss: 'Dismiss' } },
  pl: { name: 'Polski', intlLocale: 'pl-PL', decimalComma: true, ogLocale: 'pl_PL', indexed: true, suggestion: { text: 'Ta strona jest dostępna po polsku.', action: 'Otwórz', dismiss: 'Zamknij' } },
  fr: { name: 'Français', intlLocale: 'fr-FR', decimalComma: true, ogLocale: 'fr_FR', indexed: true, suggestion: { text: 'Cette page existe en français.', action: 'Ouvrir', dismiss: 'Fermer' } },
  es: { name: 'Español', intlLocale: 'es-ES', decimalComma: true, ogLocale: 'es_ES', indexed: true, suggestion: { text: 'Esta página está disponible en español.', action: 'Abrir', dismiss: 'Cerrar' } },
  pt: { name: 'Português', intlLocale: 'pt-BR', decimalComma: true, ogLocale: 'pt_BR', indexed: true, suggestion: { text: 'Esta página está disponível em português.', action: 'Abrir', dismiss: 'Fechar' } },
};

/** The country of a language's number and date formats (en-US: US, pt-BR: BR): its flag and its holidays. */
export const localeCountry = (locale: Locale): string => LOCALE_INFO[locale].intlLocale.split('-')[1];

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/**
 * Paths that exist in English only, served at the root in every language: API routes, the
 * embeddable widget (its language comes from ?lang=), the dev-only automation page, and files.
 */
const ENGLISH_ONLY_PATH = /^\/(?:api|widget|automation|extensions)(?:[/?#]|$)|^\/[^?#]*\.[a-z0-9]+(?:[?#]|$)/i;

export const isEnglishOnlyPath = (path: string): boolean => ENGLISH_ONLY_PATH.test(path);

/** The locale a URL path is in, from its first segment: /pl/units -> pl, /units -> en. */
export function localeOfPath(path: string): Locale {
  const first = path.split(/[/?#]/)[1];
  return first && first !== DEFAULT_LOCALE && isLocale(first) ? first : DEFAULT_LOCALE;
}

/** A path without its locale prefix: /pl/units -> /units, /pl -> /, /units -> /units. */
export function stripLocale(path: string): string {
  const locale = localeOfPath(path);
  if (locale === DEFAULT_LOCALE) return path;
  const rest = path.slice(locale.length + 1);
  return rest === '' ? '/' : rest.startsWith('/') ? rest : `/${rest}`;
}

/**
 * An internal path in a language: /units -> /pl/units, / -> /pl, /#converter -> /pl#converter.
 * English paths, external links, English-only paths and paths already in a language are unchanged.
 */
export function localizePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || !path.startsWith('/') || path.startsWith('//')) return path;
  if (isEnglishOnlyPath(path) || localeOfPath(path) !== DEFAULT_LOCALE) return path;
  return /^\/(?:[?#]|$)/.test(path) ? `/${locale}${path.slice(1)}` : `/${locale}${path}`;
}

/** The same page in another language: /pl/units -> /fr/units or /units. English-only pages go to that language's homepage. */
export function pathInLocale(pathname: string, locale: Locale): string {
  const path = stripLocale(pathname);
  return localizePath(isEnglishOnlyPath(path) ? '/' : path, locale);
}
