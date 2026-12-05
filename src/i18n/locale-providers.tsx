'use client';

// Each language's provider, picked by the [locale] layout. Loaded with React.lazy so a page ships
// only its own language: a Polish page loads the Polish bundle, an English page loads none. A static
// import here would put every language into every page's JavaScript. `language.mjs add` adds a
// line here.
//
// Not next/dynamic: its wrapper renders two children on the server and React counts them
// differently while hydrating, so every useId below it (Radix's aria-controls and ids) came out
// different on the client, a hydration mismatch on every translated page. React.lazy adds no
// sibling: the server waits for the module, the client hydrates once its chunk has loaded.
// next/dynamic is still used beside the page, for a component that renders nothing: it puts a
// preload for the chunk in the server HTML, so the browser fetches it with the page's own scripts
// instead of after them. Nothing below it uses ids, so its extra child does no harm there.
import * as React from 'react';
import dynamic from 'next/dynamic';
import type { Locale } from '@/i18n/config';
import { LocaleProvider } from '@/i18n/locale-provider';

type ProviderComponent = React.ComponentType<{ children: React.ReactNode }>;

const LOCALE_PROVIDERS: Partial<Record<Locale, ProviderComponent>> = {
  pl: React.lazy(() => import('@/i18n/locales/pl/provider')),
  fr: React.lazy(() => import('@/i18n/locales/fr/provider')),
};

const LOCALE_PRELOADS: Partial<Record<Locale, React.ComponentType>> = {
  pl: dynamic(() => import('@/i18n/locales/pl/provider').then((module) => module.Preload)),
  fr: dynamic(() => import('@/i18n/locales/fr/provider').then((module) => module.Preload)),
};

export function PageLocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const Provider = LOCALE_PROVIDERS[locale] ?? LocaleProvider;
  const Preload = LOCALE_PRELOADS[locale];
  return (
    <>
      {Preload ? <Preload /> : null}
      <Provider>{children}</Provider>
    </>
  );
}
