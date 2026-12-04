// Builds the finder's index of a language (see finder-locale.ts): every form of every unit name as
// an alias, category names and keywords, SI prefix names, and the language's stop words, connectors
// and exact-case words compiled once. Loaded with the language, so English pages don't ship it.

import type { LocaleBundle, UnitNameForms } from '@/i18n/locale-bundle';
import { LOCALE_INFO } from '@/i18n/config';
import { ALL_SI_PREFIXES } from '@/lib/si-prefixes';
import { unitData } from '@/lib/unit-data';
import { WORD_CHAR, escapeRegex, foldDiacritics, unitKey, type FinderLocale, type FinderLocaleAlias } from '@/lib/finder-locale';

const lower = (text: string) => text.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
const withoutBrackets = (text: string) => text.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

const FORM_KEYS = ['nom', 'gen', 'nomPl', 'genPl', 'locPl'] as const;

const lowerForms = (forms: UnitNameForms): UnitNameForms => ({
  nom: lower(forms.nom),
  gen: lower(forms.gen),
  nomPl: lower(forms.nomPl),
  genPl: lower(forms.genPl),
  locPl: lower(forms.locPl),
});

/**
 * The declined forms of an alias, from the unit's own forms: an alias that is the start of the
 * name ("galon" of "galon amerykański", "mila na galon" of "mila na galon (USA)") takes the same
 * words of each form ("galonów", "mil na galon"); a one-word spelling variant ("newton" for
 * "niuton", "kilowatgodzina") swaps the stem ("newtonów"). Otherwise just the alias.
 */
function aliasForms(alias: string, forms: UnitNameForms): string[] {
  const result = new Set([alias]);
  const nomWords = forms.nom.split(' ');
  const aliasWords = alias.split(' ');
  if (aliasWords.length < nomWords.length && nomWords.slice(0, aliasWords.length).join(' ') === alias) {
    FORM_KEYS.forEach((key) => result.add(forms[key].split(' ').slice(0, aliasWords.length).join(' ')));
    return Array.from(result);
  }
  const isVowel = (letter: string) => /[aeiouyąęó]/.test(letter);
  if (aliasWords.length === 1 && nomWords.length === 1 && isVowel(alias.slice(-1)) === isVowel(forms.nom.slice(-1))) {
    FORM_KEYS.forEach((key) => {
      const form = forms[key];
      let common = 0;
      while (common < form.length && form[common] === forms.nom[common]) common += 1;
      const nomEnding = forms.nom.slice(common);
      if (alias.endsWith(nomEnding)) result.add(alias.slice(0, alias.length - nomEnding.length) + form.slice(common));
    });
  }
  return Array.from(result);
}

export function buildFinderLocale(bundle: LocaleBundle): FinderLocale {
  const formsByUnit = new Map<string, string[]>();
  const bareCounts = new Map<string, number>();
  const units: Array<{ category: string; symbol: string; forms: UnitNameForms }> = [];
  Object.entries(bundle.units).forEach(([category, bySymbol]) => {
    if (category === 'SI Prefixes') return;
    Object.entries(bySymbol).forEach(([symbol, forms]) => units.push({ category, symbol, forms }));
  });

  // Names without their bracket ("piksel (CSS)" -> "piksel") when no other unit has that bare name
  // (not "koń mechaniczny", shared by PS and hp, nor "stopień Celsjusza", which is °C as well as Δ°C).
  const ownNames = new Set(units.map(({ forms }) => lower(forms.nom)));
  units.forEach(({ forms }) => {
    const bare = lower(withoutBrackets(forms.nom));
    if (bare !== lower(forms.nom)) bareCounts.set(bare, (bareCounts.get(bare) ?? 0) + 1);
  });
  const explicitAliases = new Set(units.flatMap(({ forms }) => (forms.aliases ?? []).map(lower)));

  const aliases: FinderLocaleAlias[] = [];
  units.forEach(({ category, symbol, forms }) => {
    const set = new Set<string>();
    FORM_KEYS.forEach((key) => set.add(lower(forms[key])));
    const bare = lower(withoutBrackets(forms.nom));
    if (bare !== lower(forms.nom) && bareCounts.get(bare) === 1 && !ownNames.has(bare) && !explicitAliases.has(bare)) {
      FORM_KEYS.forEach((key) => set.add(lower(withoutBrackets(forms[key]))));
    }
    const lowered = lowerForms(forms);
    (forms.aliases ?? []).forEach((alias) => aliasForms(lower(alias), lowered).forEach((form) => set.add(form)));
    Array.from(set).forEach((form) => set.add(foldDiacritics(form)));
    const list = Array.from(set).filter(Boolean);
    formsByUnit.set(unitKey(category, symbol), list);
    list.forEach((alias) => aliases.push({ alias, symbol, category }));
  });

  // Bitcoin lists the currencies under Currency's names, so their forms read as Bitcoin's units too
  // ("1 btc na złote"). After Currency's: a currency on its own stays Currency's.
  Object.entries(unitData).forEach(([category, data]) => {
    data.units.forEach((unit) => {
      const list = unit.unitType === 'currency' ? formsByUnit.get(unitKey('Currency', unit.symbol)) : undefined;
      if (!list) return;
      formsByUnit.set(unitKey(category, unit.symbol), list);
      list.forEach((alias) => aliases.push({ alias, symbol: unit.symbol, category }));
    });
  });

  // SI prefixes by their names in the language ("mikro na nano"), except a name that is also another
  // unit's (Polish "mili" is the mile's genitive, "kilo" the kilogram) or the English one, which the
  // English index already reads.
  const taken = new Set(aliases.map(({ alias }) => alias));
  const prefixNames = new Map<string, string[]>();
  Object.entries(bundle.units['SI Prefixes'] ?? {}).forEach(([symbol, forms]) => {
    const english = lower(ALL_SI_PREFIXES.find((prefix) => prefix.symbol === symbol)?.prefix ?? '');
    new Set(FORM_KEYS.flatMap((key) => [lower(forms[key]), foldDiacritics(lower(forms[key]))])).forEach((alias) => {
      if (!alias || alias === english || taken.has(alias)) return;
      aliases.push({ alias, symbol, category: 'SI Prefixes' });
      prefixNames.set(symbol, [...(prefixNames.get(symbol) ?? []), alias]);
    });
  });

  const categoryAliases: Array<{ alias: string; category: string }> = [];
  const categoryLabels = new Map<string, { name: string; keywords: string[] }>();
  Object.entries(bundle.categories.categories).forEach(([category, entry]) => {
    const words = new Set([lower(entry.name), lower(entry.nameLower), ...entry.keywords.map(lower)]);
    Array.from(words).forEach((word) => words.add(foldDiacritics(word)));
    words.forEach((alias) => categoryAliases.push({ alias, category }));
    categoryLabels.set(category, { name: entry.name, keywords: Array.from(words) });
  });

  const finder = bundle.finder;
  const stopWords = [...finder.stopWords.map(lower)].sort((a, b) => b.length - a.length);
  // Any run of spaces between a stop word's words: "ile  to" once the English connector "to" is spaced out.
  const stopWordBody = (word: string) => `${escapeRegex(word).replace(/ /g, '\\s+')}(?=$|[^${WORD_CHAR}])`;
  return {
    locale: bundle.locale,
    connectors: finder.connectors.map(lower),
    fromWords: finder.fromWords.map(lower),
    stopWords,
    stopWordPatterns: stopWords.map((word) => new RegExp(`(^|[^${WORD_CHAR}])${stopWordBody(word)}`, 'giu')),
    leadingStopWordPatterns: stopWords.map((word) => new RegExp(`^\\s*${stopWordBody(word)}\\s*`, 'iu')),
    exactCase: Object.entries(finder.exactCase ?? {}).map(([word, symbol]): [RegExp, string] => [
      new RegExp(`(^|[^${WORD_CHAR}])${escapeRegex(word)}(?=$|[^${WORD_CHAR}])`, 'gu'),
      symbol,
    ]),
    decimalComma: LOCALE_INFO[bundle.locale].decimalComma,
    compoundTokens: finder.compoundTokens ?? {},
    perWords: (finder.perWords ?? []).map(lower),
    aliases,
    nameForms: formsByUnit,
    categoryAliases,
    categoryLabels,
    prefixNames,
  };
}
