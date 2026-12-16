import * as React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './app.css';

import { DEFAULT_LOCALE, LOCALES, LOCALE_STORAGE_KEY, isLocale, type Locale, type TranslatedLocale } from '@/i18n/config';
import { loadLocaleBundle, type LocaleBundle } from '@/i18n/locale-bundle';
import { App } from './app';
import { routeApiCallsToSite } from './native';

/** The language chosen in Settings, else the phone's, else English. */
function preferredLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage unavailable: fall through to the phone's language.
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const language = tag.toLowerCase().split('-')[0];
    if ((LOCALES as readonly string[]).includes(language)) return language as Locale;
  }
  return DEFAULT_LOCALE;
}

async function start() {
  routeApiCallsToSite();
  const locale = preferredLocale();
  // The bundle loads before the first render, so a translated app never shows English first.
  let bundle: LocaleBundle | null = null;
  if (locale !== DEFAULT_LOCALE) {
    bundle = await loadLocaleBundle(locale as TranslatedLocale).catch(() => null);
  }
  document.documentElement.lang = bundle ? locale : DEFAULT_LOCALE;
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App initialBundle={bundle} />
    </React.StrictMode>,
  );
}

void start();
