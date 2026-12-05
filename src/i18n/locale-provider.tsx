'use client';

// The page's language. It comes from the URL (/pl/... is Polish, the root is English): the
// [locale] layout renders the language's own provider (locales/<locale>/provider.tsx), which hands
// its bundle in as `initialBundle`, so the server HTML and the first client render are already in
// that language. The embeddable widget is the one place that switches language on the client
// (its ?lang= parameter), through setLocale, which loads the bundle on demand.

import * as React from 'react';
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale, type TranslatedLocale } from '@/i18n/config';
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
  /** Switches the language on this page only (the widget's lang= parameter); pages switch by URL. */
  setLocale: (locale: Locale) => void;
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

export function LocaleProvider({ initialBundle = null, children }: { initialBundle?: LocaleBundle | null; children: React.ReactNode }) {
  const [state, setState] = React.useState<{ locale: Locale; bundle: LocaleBundle | null }>(() => ({
    locale: initialBundle?.locale ?? DEFAULT_LOCALE,
    bundle: initialBundle,
  }));
  const requestRef = React.useRef(0);

  // The finder reads the language's words; its index is built in the browser, after hydration.
  React.useEffect(() => {
    const { bundle } = state;
    if (!bundle) {
      setFinderLocale(null);
      return;
    }
    let active = true;
    loadFinderLocaleBuilder()
      .then(({ buildFinderLocale }) => {
        if (active) setFinderLocale(buildFinderLocale(bundle));
      })
      .catch((error) => console.warn('[swapunits] could not load the finder words', error));
    return () => {
      active = false;
    };
  }, [state]);

  const setLocale = React.useCallback((locale: Locale) => {
    const request = ++requestRef.current;
    const apply = (bundle: LocaleBundle | null) => {
      if (request !== requestRef.current) return;
      document.documentElement.lang = locale;
      setState({ locale, bundle });
    };
    if (locale === DEFAULT_LOCALE) {
      apply(null);
      return;
    }
    loadLocaleBundle(locale as TranslatedLocale)
      .then(apply)
      .catch((error) => console.warn('[swapunits] could not load language', locale, error));
  }, []);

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
