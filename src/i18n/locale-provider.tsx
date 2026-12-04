'use client';

// The chosen language for the whole site. The server always renders English (pages are static
// and the same for everyone); on the client, a stored choice (applied to <html> by
// localeInitScript before first paint) loads that language's bundle and re-renders in it. The
// first render is English too, so hydration matches the server HTML.

import * as React from 'react';
import { DEFAULT_LOCALE, LOCALE_INFO, LOCALE_STORAGE_KEY, isLocale, type Locale } from '@/i18n/config';
import { loadLocaleBundle, type LocaleBundle } from '@/i18n/locale-bundle';
import { createTranslator, englishTranslator, type Translator } from '@/i18n/translate';
import { setFinderLocale } from '@/lib/finder-locale';

// The finder's word index for a language is built by code that loads with the language.
const loadFinderLocaleBuilder = () => import('@/lib/finder-locale-build');

type LocaleContextValue = {
  locale: Locale;
  bundle: LocaleBundle | null;
  t: Translator;
  intlLocale: string;
  decimalComma: boolean;
  /** Switches language; `persist: false` doesn't store the choice (the widget's lang= parameter). */
  setLocale: (locale: Locale, options?: { persist?: boolean }) => void;
};

const englishValue: LocaleContextValue = {
  locale: DEFAULT_LOCALE,
  bundle: null,
  t: englishTranslator,
  intlLocale: LOCALE_INFO.en.intlLocale,
  decimalComma: false,
  setLocale: () => {},
};

const LocaleContext = React.createContext<LocaleContextValue>(englishValue);

const readStoredLocale = (): Locale => {
  if (typeof document === 'undefined') return DEFAULT_LOCALE;
  const fromRoot = document.documentElement.dataset.locale;
  return isLocale(fromRoot) ? fromRoot : DEFAULT_LOCALE;
};

// A returning visitor's language starts loading as soon as this module runs, before hydration,
// while localeInitScript keeps the page hidden; activate() then reuses the same requests.
if (typeof document !== 'undefined') {
  const stored = readStoredLocale();
  if (stored !== 'en') {
    loadLocaleBundle(stored).catch(() => {});
    loadFinderLocaleBuilder().catch(() => {});
  }
}

const applyToRoot = (locale: Locale) => {
  const root = document.documentElement;
  root.lang = locale;
  if (locale === DEFAULT_LOCALE) delete root.dataset.locale;
  else root.dataset.locale = locale;
};

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<{ locale: Locale; bundle: LocaleBundle | null }>({
    locale: DEFAULT_LOCALE,
    bundle: null,
  });
  const requestRef = React.useRef(0);

  const activate = React.useCallback((locale: Locale) => {
    const request = ++requestRef.current;
    if (locale === 'en') {
      setFinderLocale(null);
      setState({ locale, bundle: null });
      return;
    }
    Promise.all([loadLocaleBundle(locale), loadFinderLocaleBuilder()])
      .then(([bundle, { buildFinderLocale }]) => {
        if (request !== requestRef.current) return;
        setFinderLocale(buildFinderLocale(bundle));
        setState({ locale, bundle });
      })
      .catch((error) => {
        console.warn('[swapunits] could not load language', locale, error);
        document.documentElement.removeAttribute('data-locale-pending');
      });
  }, []);

  React.useEffect(() => {
    const stored = readStoredLocale();
    if (stored !== DEFAULT_LOCALE) activate(stored);
  }, [activate]);

  // Show the page once it has rendered in the chosen language (see localeInitScript).
  React.useEffect(() => {
    if (state.locale === DEFAULT_LOCALE && readStoredLocale() !== DEFAULT_LOCALE) return;
    const frame = window.requestAnimationFrame(() => {
      document.documentElement.removeAttribute('data-locale-pending');
    });
    return () => window.cancelAnimationFrame(frame);
  }, [state]);

  const setLocale = React.useCallback(
    (locale: Locale, options?: { persist?: boolean }) => {
      try {
        if (options?.persist !== false) {
          if (locale === DEFAULT_LOCALE) window.localStorage.removeItem(LOCALE_STORAGE_KEY);
          else window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
        }
      } catch (error) {
        console.warn('[swapunits] could not save language', error);
      }
      applyToRoot(locale);
      activate(locale);
    },
    [activate],
  );

  const value = React.useMemo<LocaleContextValue>(() => {
    const info = LOCALE_INFO[state.locale];
    return {
      locale: state.locale,
      bundle: state.bundle,
      t: state.bundle ? createTranslator(state.locale, state.bundle.ui) : englishTranslator,
      intlLocale: info.intlLocale,
      decimalComma: info.decimalComma,
      setLocale,
    };
  }, [state, setLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => React.useContext(LocaleContext);
export const useT = () => React.useContext(LocaleContext).t;
