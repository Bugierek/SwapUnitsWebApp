// Message lookup, interpolation and plurals, as plain functions (tested in Node). Messages are
// keyed by their English text: t('Copy result') returns the catalog's translation, or the English
// text itself when there is none (always the case in English). Only string literals go into t(),
// T and msg(), so the catalog test can find every message in the source.

import { LOCALE_INFO, type Locale } from '@/i18n/config';

export type PluralForms = { zero?: string; one?: string; two?: string; few?: string; many?: string; other: string };
export type Message = string | PluralForms;
export type Catalog = Record<string, Message>;
export type Vars = Record<string, string | number>;

const pluralRulesCache = new Map<Locale, Intl.PluralRules>();

export function pluralCategory(locale: Locale, count: number): Intl.LDMLPluralRule {
  let rules = pluralRulesCache.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(LOCALE_INFO[locale].intlLocale);
    pluralRulesCache.set(locale, rules);
  }
  return rules.select(count);
}

/** "{count} units" with { count: 5 } -> "5 units". Unknown names are left as written. */
export function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  );
}

/** "a, b and c" / "a, b or c" with the conjunction given in the chosen language (t('and'), t('or')). */
export function joinList(items: readonly string[], conjunction: string): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}` : (items[0] ?? '');
}

/** Marks a string as a message without translating it, for text defined away from where it's shown. */
export const msg = <S extends string>(text: S): S => text;

/**
 * The catalog key of a message in a context: the same English word meaning two things ("Current":
 * the current category, or electric current) gets one key per meaning, "Current [category menu]".
 */
export const contextKey = (context: string, text: string) => `${text} [${context}]`;

export type Translator = {
  (key: string, vars?: Vars): string;
  /** "{count} unit" / "{count} units": the catalog's form for count, else English one/other. */
  plural: (count: number, one: string, other: string, vars?: Vars) => string;
  /** The translated template, uninterpolated (for T with React elements as values). */
  template: (key: string) => string;
  /** t() for an English text that means different things in different places: t.context('category menu', 'Current'). */
  context: (context: string, key: string, vars?: Vars) => string;
  locale: Locale;
};

export function createTranslator(locale: Locale, catalog: Catalog | null): Translator {
  const template = (key: string): string => {
    const entry = catalog?.[key];
    if (entry === undefined) return key;
    return typeof entry === 'string' ? entry : entry.other;
  };
  const t = ((key: string, vars?: Vars) => interpolate(template(key), vars)) as Translator;
  t.template = template;
  t.context = (context, key, vars) => {
    const keyed = contextKey(context, key);
    const translated = template(keyed);
    return interpolate(translated === keyed ? key : translated, vars);
  };
  t.locale = locale;
  t.plural = (count, one, other, vars) => {
    const all = { count, ...vars };
    const entry = catalog?.[other];
    if (entry && typeof entry !== 'string') {
      const form = entry[pluralCategory(locale, count)] ?? entry.other;
      return interpolate(form, all);
    }
    if (typeof entry === 'string') return interpolate(entry, all);
    return interpolate(pluralCategory('en', count) === 'one' ? one : other, all);
  };
  return t;
}

export const englishTranslator = createTranslator('en', null);
