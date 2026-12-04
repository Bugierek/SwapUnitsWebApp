// The site's languages. English is the source: its text is written in the code and rendered on
// the server; other languages are swapped in on the client from src/i18n/locales/<locale>/ (same
// URLs, chosen with the language menu, stored in localStorage). Adding a language: see
// docs/translations.md (`node scripts/i18n/language.mjs add <code>` adds the entry here and its folder).

export const LOCALES = ['en', 'pl', 'fr'] as const;
export type Locale = (typeof LOCALES)[number];
export type TranslatedLocale = Exclude<Locale, 'en'>;

export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_STORAGE_KEY = 'swapunits-locale';

export type LocaleInfo = {
  /** The language's own name, as the language menu shows it. */
  name: string;
  /** BCP 47 locale for Intl number and date formatting. */
  intlLocale: string;
  /** Whether numbers are written with a decimal comma (1,5) and typed that way. */
  decimalComma: boolean;
};

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  en: { name: 'English', intlLocale: 'en-US', decimalComma: false },
  pl: { name: 'Polski', intlLocale: 'pl-PL', decimalComma: true },
  fr: { name: 'Français', intlLocale: 'fr-FR', decimalComma: true },
};

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/**
 * Runs in <head> before first paint: applies a stored non-English choice to <html lang> and
 * data-locale, and hides the page (data-locale-pending, see globals.css) until the provider has
 * loaded that language, so English doesn't flash first. The 2.5 s timeout shows the page anyway
 * if loading stalls. Search engines have no stored choice, so they always get the English page.
 */
export const localeInitScript = `
(function () {
  try {
    var locale = window.localStorage.getItem(${JSON.stringify(LOCALE_STORAGE_KEY)});
    var translated = ${JSON.stringify(LOCALES.filter((locale) => locale !== DEFAULT_LOCALE))};
    if (!locale || translated.indexOf(locale) < 0) return;
    var root = document.documentElement;
    root.lang = locale;
    root.dataset.locale = locale;
    root.setAttribute('data-locale-pending', '');
    window.setTimeout(function () { root.removeAttribute('data-locale-pending'); }, 2500);
  } catch (error) {}
})();
`;
