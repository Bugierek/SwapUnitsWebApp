// Unit and category names in the chosen language, with English (unit-data and unit-label.ts) as
// the fallback. Plain functions so the converter, the widget and tests share them.

import type { Locale } from '@/i18n/config';
import type { LocaleBundle, UnitNameForms } from '@/i18n/locale-bundle';
import { pluralCategory } from '@/i18n/translate';
import { unitNameForCount, unitNameInSentence } from '@/lib/unit-label';

export const capitalize = (text: string) => (text ? text[0].toLocaleUpperCase() + text.slice(1) : text);

function getUnitForms(bundle: LocaleBundle | null, category: string, symbol: string): UnitNameForms | null {
  // The currencies Bitcoin lists are named as in Currency (ISO codes, which no other unit uses).
  return bundle?.units[category]?.[symbol] ?? bundle?.units.Currency?.[symbol] ?? null;
}

/** A unit's name as a label (menus, headings): "Kilogram", "Mila na galon (USA)". */
export function localizedUnitName(bundle: LocaleBundle | null, category: string, symbol: string, englishName: string): string {
  const forms = getUnitForms(bundle, category, symbol);
  return forms ? capitalize(forms.nom) : englishName;
}

/** A unit's name mid-sentence: "kilogram", English "tablespoon (US)". */
export function localizedUnitNameInSentence(
  bundle: LocaleBundle | null,
  category: string,
  symbol: string,
  englishName: string,
): string {
  const forms = getUnitForms(bundle, category, symbol);
  return forms ? forms.nom : unitNameInSentence(englishName);
}

/**
 * The name in the form for `count`, as a label (first letter as the English name has it):
 * English "Kilograms"; Polish one "kilogram", few "kilogramy" (2–4), many "kilogramów" (5+, 0),
 * other "kilograma" (fractions).
 */
export function localizedUnitNameForCount(
  bundle: LocaleBundle | null,
  locale: Locale,
  category: string,
  symbol: string,
  englishName: string,
  count: number,
): string {
  const forms = getUnitForms(bundle, category, symbol);
  if (!forms) return unitNameForCount(englishName, count);
  return formForCount(forms, pluralCategory(locale, Math.abs(count)));
}

function formForCount(forms: UnitNameForms, plural: Intl.LDMLPluralRule): string {
  switch (plural) {
    case 'one':
      return forms.nom;
    case 'few':
      return forms.nomPl;
    case 'many':
      return forms.genPl;
    default:
      return forms.gen;
  }
}

/** A category's name as a label: "Długość", English "Length" (unit-data's name). */
export function localizedCategoryName(bundle: LocaleBundle | null, category: string, englishName: string): string {
  return bundle?.categories.categories[category]?.name ?? englishName;
}

/** A category's name mid-sentence: "zużycie paliwa"; English keeps unit-data's name. */
export function localizedCategoryNameInSentence(bundle: LocaleBundle | null, category: string, englishName: string): string {
  return bundle?.categories.categories[category]?.nameLower ?? englishName;
}

export function localizedSectionName(bundle: LocaleBundle | null, section: string): string {
  return bundle?.categories.sections[section] ?? section;
}
