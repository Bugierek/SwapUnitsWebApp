'use client';

// Islands for server components, which can't call hooks: each renders the English the server gave
// it in the page's language (from the URL), on the server and in the browser alike.
//
// <T>Popular conversions</T>: the text must be a single string literal (as JSX text or {'…'}), so
// the catalog test finds it. Values can be text or elements: <T vars={{ link: <Link …>…</Link> }}>
// {'See {link}.'}</T>. A message kept in a variable goes in `text` (<T text={item.label} />), and
// its literal must be marked with msg('…') where it's defined.

import * as React from 'react';
import { useLocale, useT } from '@/i18n/locale-provider';
import { localizeNumberText } from '@/i18n/numbers';
import type { CategoryCopy } from '@/i18n/locale-bundle';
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

// A category page's copy in the page's language, given by the server page (getCategoryCopy in
// server.ts), so it's in the server HTML. Without a provider, or in English, the English stays.
const CategoryCopyContext = React.createContext<Record<string, CategoryCopy | null>>({});

export function CategoryCopyProvider({ copies, children }: { copies: Record<string, CategoryCopy | null>; children: React.ReactNode }) {
  return <CategoryCopyContext.Provider value={copies}>{children}</CategoryCopyContext.Provider>;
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

/** One text of a category page's copy (category-info.ts) in the page's language; `children` is the English. */
export function CategoryText({ slug, children, ...path }: { slug: string; children: string } & CopyPath) {
  const copy = React.useContext(CategoryCopyContext)[slug];
  return <>{(copy && pick(copy, path as CopyPath)) ?? children}</>;
}
