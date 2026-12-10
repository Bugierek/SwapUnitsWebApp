'use client';

// Each language's provider, picked by the [locale] layout. Loaded with React.lazy so a page ships
// only its own language: a Polish page loads the Polish bundle, an English page loads none. A static
// import here would put every language into every page's JavaScript. `language.mjs add` adds a
// line here.
//
// Not next/dynamic, and nothing beside the provider: a lazily loaded component that is one of
// several children (next/dynamic renders one, with an extra child on the server only) can come out
// of hydration with its place in the tree, and so every useId below it (Radix's aria-controls and
// ids), different from the server's: a hydration mismatch on translated pages, intermittent because
// it depends on when the chunk arrives. React.lazy as the only child keeps the tree identical.
// The chunk's early download is LocalePreload's job, rendered in <head>, away from the page tree.
import * as React from 'react';
import dynamic from 'next/dynamic';
import type { Locale } from '@/i18n/config';
import { LocaleProvider } from '@/i18n/locale-provider';

type ProviderComponent = React.ComponentType<{ children: React.ReactNode }>;

const LOCALE_PROVIDERS: Partial<Record<Locale, ProviderComponent>> = {
  pl: React.lazy(() => import('@/i18n/locales/pl/provider')),
  fr: React.lazy(() => import('@/i18n/locales/fr/provider')),
  es: React.lazy(() => import('@/i18n/locales/es/provider')),
  pt: React.lazy(() => import('@/i18n/locales/pt/provider')),
};

const LOCALE_PRELOADS: Partial<Record<Locale, React.ComponentType>> = {
  pl: dynamic(() => import('@/i18n/locales/pl/provider').then((module) => module.Preload)),
  fr: dynamic(() => import('@/i18n/locales/fr/provider').then((module) => module.Preload)),
  es: dynamic(() => import('@/i18n/locales/es/provider').then((module) => module.Preload)),
  pt: dynamic(() => import('@/i18n/locales/pt/provider').then((module) => module.Preload)),
};

export function PageLocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const Provider = LOCALE_PROVIDERS[locale] ?? LocaleProvider;
  return <Provider>{children}</Provider>;
}

/**
 * In the layout's <head>: a next/dynamic component that renders nothing, so the server HTML preloads
 * the language's chunk and the browser fetches it with the page's own scripts. Kept out of the
 * page tree (see above).
 */
export function LocalePreload({ locale }: { locale: Locale }) {
  const Preload = LOCALE_PRELOADS[locale];
  return Preload ? <Preload /> : null;
}
