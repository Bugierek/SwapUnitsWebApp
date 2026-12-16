import * as React from 'react';
import { registerPlugin } from '@capacitor/core';

import { LOCALE_INFO } from '@/i18n/config';
import { useLocale, useNumbers } from '@/i18n/hooks';
import { convertNumericValue } from '@/lib/conversion-math';
import { formatResultNumber } from '@/lib/number-format';
import { getUnitsForCategory, pairUsesLiveRates, unitData } from '@/lib/unit-data';
import type { FavoriteItem, UnitCategory } from '@/types';

import { isNativeApp } from './native';
import { useAppStrings } from './strings';

// The home screen widget's rows (SwapUnitsWidget.java shows them). Every value that isn't an
// exchange rate is worked out here, with the website's conversion and number formatting, in the
// app's language; currency and bitcoin rows carry only their codes and the widget prices them from
// swapunits.com's rates whenever it refreshes.

export type WidgetPair = { category: UnitCategory; fromUnit: string; toUnit: string };

type WidgetRow = { category: UnitCategory; from: string; to: string; label: string; live: boolean; value?: string };

type WidgetStatus = { placed: number; canPin: boolean };

export const SwapUnitsWidget = registerPlugin<{
  update(data: { rows: WidgetRow[]; intlLocale: string; decimalComma: boolean; ratesNote: string; ratesPending: string }): Promise<void>;
  status(): Promise<WidgetStatus>;
  pin(): Promise<{ requested: boolean }>;
}>('SwapUnitsWidget');

export const WIDGET_ROWS = 4;

/** What the widget shows after the favorites (and instead of them, before there are any). */
const DEFAULT_PAIRS: WidgetPair[] = [
  { category: 'Currency', fromUnit: 'EUR', toUnit: 'USD' },
  { category: 'Mass', fromUnit: 'kg', toUnit: 'lb' },
  { category: 'Length', fromUnit: 'km', toUnit: 'mi' },
  { category: 'Temperature', fromUnit: '°C', toUnit: '°F' },
];

const hasUnits = ({ category, fromUnit, toUnit }: WidgetPair) => {
  if (!unitData[category]) return false;
  const symbols = getUnitsForCategory(category).map((unit) => unit.symbol);
  return symbols.includes(fromUnit) && symbols.includes(toUnit);
};

/** The favorites first, then the defaults, without repeats: four rows. */
export function widgetPairs(favorites: FavoriteItem[]): WidgetPair[] {
  const pairs: WidgetPair[] = [];
  const seen = new Set<string>();
  for (const pair of [...favorites, ...DEFAULT_PAIRS]) {
    const key = `${pair.fromUnit}|${pair.toUnit}`;
    if (seen.has(key) || !hasUnits(pair)) continue;
    seen.add(key);
    pairs.push({ category: pair.category, fromUnit: pair.fromUnit, toUnit: pair.toUnit });
    if (pairs.length === WIDGET_ROWS) break;
  }
  return pairs;
}

/** Keeps the widget's rows in step with the favorites and the app's language. */
export function useWidgetSync(favorites: FavoriteItem[], ready: boolean) {
  const { locale } = useLocale();
  const numbers = useNumbers();
  const s = useAppStrings();

  React.useEffect(() => {
    if (!isNativeApp || !ready) return;
    const rows: WidgetRow[] = widgetPairs(favorites).map(({ category, fromUnit, toUnit }) => {
      const base = { category, from: fromUnit, to: toUnit, label: `1 ${fromUnit}` };
      if (pairUsesLiveRates(category, fromUnit, toUnit)) return { ...base, live: true };
      const result = convertNumericValue(category, fromUnit, toUnit, 1);
      const value = result === null ? '–' : `${numbers.text(formatResultNumber(result).formattedString)} ${toUnit}`;
      return { ...base, live: false, value };
    });
    const info = LOCALE_INFO[locale];
    void SwapUnitsWidget.update({
      rows,
      intlLocale: info.intlLocale,
      decimalComma: info.decimalComma,
      ratesNote: s('Exchange rates from {date}'),
      ratesPending: s('Loading exchange rates…'),
    }).catch(() => {});
    // s and numbers change with the locale, which is a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, locale, ready]);
}
