'use client';

// Each language's provider, picked by the [locale] layout. Loaded with next/dynamic so a page ships
// only its own language: a Polish page loads the Polish bundle (its chunk is emitted with the server
// HTML, so it's there before hydration), an English page loads none. A static import here would
// put every language into every page's JavaScript. `language.mjs add` adds a line here.
import * as React from 'react';
import dynamic from 'next/dynamic';
import type { Locale } from '@/i18n/config';
import { LocaleProvider } from '@/i18n/locale-provider';

type ProviderComponent = React.ComponentType<{ children: React.ReactNode }>;

const LOCALE_PROVIDERS: Partial<Record<Locale, ProviderComponent>> = {
  pl: dynamic(() => import('@/i18n/locales/pl/provider')),
  fr: dynamic(() => import('@/i18n/locales/fr/provider')),
};

export function PageLocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const Provider = LOCALE_PROVIDERS[locale] ?? LocaleProvider;
  return <Provider>{children}</Provider>;
}
