'use client';

// Hooks for client components: names and numbers in the chosen language. Server components use
// the islands in components.tsx (T, UnitName, CategoryName, N, ...) instead.

import * as React from 'react';
import { useLocale, useT } from '@/i18n/locale-provider';
import { getUnitsForCategory } from '@/lib/unit-data';
import {
  capitalize,
  localizedCategoryName,
  localizedCategoryNameInSentence,
  localizedSectionName,
  localizedUnitName,
  localizedUnitNameForCount,
  localizedUnitNameInSentence,
} from '@/i18n/unit-names';
import { localizeNumberText } from '@/i18n/numbers';

export { useLocale, useT } from '@/i18n/locale-provider';

/** Unit, category and section names in the chosen language (English names as fallback and input). */
export function useNames() {
  const { bundle, locale } = useLocale();
  const t = useT();
  return React.useMemo(
    () => ({
      /**
       * A pair as data names it ("Terabytes to Gigabytes", a preset or saved favorite): kept in
       * English, else built from the units' names ("Terabajty na gigabajty").
       */
      pair: (category: string, fromSymbol: string, toSymbol: string, englishName: string) => {
        if (locale === 'en') return englishName;
        const units = getUnitsForCategory(category as Parameters<typeof getUnitsForCategory>[0]);
        const plural = (symbol: string) =>
          localizedUnitNameForCount(bundle, locale, category, symbol, units.find((unit) => unit.symbol === symbol)?.name ?? symbol, 2);
        return capitalize(t('{from} to {to}', { from: plural(fromSymbol), to: plural(toSymbol) }));
      },
      unit: (category: string, symbol: string, name: string) => localizedUnitName(bundle, category, symbol, name),
      unitInSentence: (category: string, symbol: string, name: string) =>
        localizedUnitNameInSentence(bundle, category, symbol, name),
      unitForCount: (category: string, symbol: string, name: string, count: number) =>
        localizedUnitNameForCount(bundle, locale, category, symbol, name, count),
      category: (category: string, name: string = category) => localizedCategoryName(bundle, category, name),
      categoryInSentence: (category: string, name: string = category) =>
        localizedCategoryNameInSentence(bundle, category, name),
      section: (section: string) => localizedSectionName(bundle, section),
    }),
    [bundle, locale, t],
  );
}

/** Numbers in the chosen language. */
export function useNumbers() {
  const { locale } = useLocale();
  return React.useMemo(
    () => ({
      /** English-formatted numbers in text, rewritten for the language ("1,234.5" -> "1234,5"). */
      text: (text: string) => localizeNumberText(text, locale),
      /** A count: in English the browser's own format, as the site always showed it; else localized. */
      count: (value: number) => (locale === 'en' ? value.toLocaleString() : localizeNumberText(value.toLocaleString('en-US'), locale)),
    }),
    [locale],
  );
}
