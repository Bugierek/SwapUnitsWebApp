'use client';

// Islands for server components, which can't call hooks: each renders the English the server gave
// it, then the chosen language on the client.
//
// <T>Popular conversions</T>: the text must be a single string literal (as JSX text or {'…'}), so
// the catalog test finds it. Values can be text or elements: <T vars={{ link: <Link …>…</Link> }}>
// {'See {link}.'}</T>. A message kept in a variable goes in `text` (<T text={item.label} />), and
// its literal must be marked with msg('…') where it's defined.

import * as React from 'react';
import { useLocale, useT } from '@/i18n/locale-provider';
import { localizeNumberText } from '@/i18n/numbers';
import { loadCategoryCopy, type CategoryCopy } from '@/i18n/locale-bundle';
import type { TranslatedLocale } from '@/i18n/config';
import { useNames } from '@/i18n/hooks';
import { localizedCategoryName, localizedUnitName, localizedUnitNameInSentence } from '@/i18n/unit-names';
import { renderTemplate } from '@/i18n/render-template';

type TProps =
  | { children: string; text?: never; vars?: Record<string, React.ReactNode> }
  | { text: string; children?: never; vars?: Record<string, React.ReactNode> };

export function T({ children, text, vars }: TProps) {
  const t = useT();
  return <>{renderTemplate(t.template((text ?? children) as string), vars)}</>;
}

/** A unit's name in the chosen language: as a label, or mid-sentence. */
export function UnitName({ category, symbol, name, form = 'label' }: { category: string; symbol: string; name: string; form?: 'label' | 'sentence' }) {
  const { bundle } = useLocale();
  return <>{form === 'sentence' ? localizedUnitNameInSentence(bundle, category, symbol, name) : localizedUnitName(bundle, category, symbol, name)}</>;
}

export function CategoryName({ category, name }: { category: string; name: string }) {
  const { bundle } = useLocale();
  return <>{localizedCategoryName(bundle, category, name)}</>;
}

/** A pair's English data name ("Terabytes to Gigabytes") in the chosen language (useNames().pair). */
export function PairName({ category, from, to, children }: { category: string; from: string; to: string; children: string }) {
  return <>{useNames().pair(category, from, to, children)}</>;
}

/** English-formatted numbers in `children` in the chosen language's format: <N>{'1,234.5 m'}</N>. */
export function N({ children }: { children: string }) {
  const { locale } = useLocale();
  return <>{localizeNumberText(children, locale)}</>;
}

// Category copy per language and slug, loaded once.
const copyCache = new Map<string, CategoryCopy | null>();
const copyRequests = new Map<string, Promise<CategoryCopy | null>>();

/** A category's copy in the chosen language, or null in English or until it has loaded. */
function useCategoryCopy(slug: string): { copy: CategoryCopy | null; loading: boolean } {
  const { locale } = useLocale();
  const key = `${locale}|${slug}`;
  const [, rerender] = React.useReducer((count: number) => count + 1, 0);
  React.useEffect(() => {
    if (locale === 'en' || copyCache.has(key)) return;
    let request = copyRequests.get(key);
    if (!request) {
      request = loadCategoryCopy(locale as TranslatedLocale, slug);
      copyRequests.set(key, request);
    }
    let active = true;
    request.then((copy) => {
      copyCache.set(key, copy);
      if (active) rerender();
    });
    return () => {
      active = false;
    };
  }, [key, locale, slug]);
  if (locale === 'en') return { copy: null, loading: false };
  return { copy: copyCache.get(key) ?? null, loading: !copyCache.has(key) };
}

type CopyPath =
  | { field: 'title' | 'heroTagline' | 'description' | 'intro' }
  | { field: 'quickTips' | 'useCases'; index: number }
  | { field: 'seoTitle' | 'seoDescription' }
  | { field: 'faqQuestion' | 'faqAnswer'; index: number };

function pick(copy: CategoryCopy, path: CopyPath): string | undefined {
  switch (path.field) {
    case 'quickTips':
    case 'useCases':
      return copy[path.field][path.index];
    case 'seoTitle':
      return copy.seo.title;
    case 'seoDescription':
      return copy.seo.description;
    case 'faqQuestion':
      return copy.faq[path.index]?.question;
    case 'faqAnswer':
      return copy.faq[path.index]?.answer;
    default:
      return copy[path.field];
  }
}

/**
 * One text of a category page's copy (category-info.ts) in the chosen language; `children` is the
 * English. Hidden while the language's copy loads, so English doesn't flash.
 */
export function CategoryText({ slug, children, ...path }: { slug: string; children: string } & CopyPath) {
  const { copy, loading } = useCategoryCopy(slug);
  if (loading) return <span style={{ visibility: 'hidden' }}>{children}</span>;
  return <>{(copy && pick(copy, path as CopyPath)) ?? children}</>;
}

/**
 * Sets the tab title in the chosen language (the server's <title> is English). `title` is the
 * page's own part; " | SwapUnits" is added as the layout's template does. Renders nothing.
 */
export function DocumentTitle({ title, vars }: { title: string; vars?: Record<string, string> }) {
  const t = useT();
  const { locale } = useLocale();
  // By value: callers pass `vars` as an inline object, new on every render.
  const varsKey = vars ? JSON.stringify(vars) : '';
  React.useEffect(() => {
    if (locale === 'en') return;
    document.title = `${t(title, varsKey ? JSON.parse(varsKey) : undefined)} | SwapUnits`;
  }, [locale, t, title, varsKey]);
  return null;
}

/** The tab title from a category's translated copy (its seo.title). */
export function CategoryDocumentTitle({ slug }: { slug: string }) {
  const { copy } = useCategoryCopy(slug);
  React.useEffect(() => {
    if (copy) document.title = `${copy.seo.title} | SwapUnits`;
  }, [copy]);
  return null;
}
