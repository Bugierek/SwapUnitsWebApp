// What a conversion pair page shows, from the pair and the rates: the copy (formula, relation, rate
// date), the quick tables and the other units. Plain functions, so the website's pair page (server,
// rates fetched there) and the Android app (rates fetched in the app) build the same page.
import type { Preset, UnitCategory } from '@/types';
import type { ResolvedConversionPairPage } from '@/lib/conversion-pairs';
import { getConversionRelation, type FxContext } from '@/lib/conversion-formula';
import { convertNumericValue } from '@/lib/conversion-math';
import { getFuelEconomyDefaultValue } from '@/lib/ev-models';
import type { CurrencyCode, FxRatesResponse } from '@/lib/fx';
import type { PairCopyInput } from '@/lib/pair-metadata';
import { getPresetsForCategory, getUnitsForCategory, isCurrencyCode } from '@/lib/unit-data';

const sampleMultipliers: number[] = [0.25, 0.5, 1, 2, 5, 10, 25, 100];
const temperatureSampleSet: number[] = [-40, -10, 0, 32, 68, 100];
const currencySampleSet: number[] = [1, 5, 10, 20, 50, 100, 500, 1000];
// Amounts people hold or pay: fractions of a bitcoin, satoshis from a tip to a whole coin.
const bitcoinSampleSets: Record<string, number[]> = {
  BTC: [0.0001, 0.001, 0.01, 0.1, 0.5, 1, 5, 10],
  sat: [100, 1000, 10_000, 50_000, 100_000, 1_000_000, 10_000_000, 100_000_000],
};

// Realistic values per Fuel Economy unit (EVs from about 20 to 50 kWh/100mi, gasoline cars from
// about 15 to 50 MPG), so quick-table rows describe real vehicles rather than 2, 4, 6...
const fuelEconomySampleSets: Record<string, number[]> = {
  'km/L': [8, 10, 12, 15, 18, 20, 25],
  'L/100km': [4, 5, 6, 7, 8, 10, 12],
  'L/100mi': [8, 10, 12, 14, 16, 18, 20],
  'MPG (US)': [15, 20, 25, 30, 35, 40, 50],
  'MPG (UK)': [20, 25, 30, 35, 40, 50, 60],
  MPGe: [60, 70, 80, 90, 100, 110, 120, 130, 140],
  'km/kWh': [3, 4, 5, 6, 7, 8],
  'mi/kWh': [2, 2.5, 3, 3.5, 4, 4.5, 5],
  'kWh/100km': [12, 15, 18, 21, 24, 27, 30],
  'kWh/100mi': [20, 25, 30, 35, 40, 45, 50],
  'Wh/km': [120, 150, 180, 210, 240, 270, 300],
  'Wh/mi': [200, 250, 300, 350, 400, 450, 500],
};
const fuelEconomyFallbackSampleSet: number[] = [2, 4, 6, 8, 10, 15, 20];

// Sample inputs for a quick table whose input column is in `unitSymbol`.
const buildSampleValues = (category: UnitCategory, unitSymbol: string): number[] => {
  if (category === 'Temperature') {
    return temperatureSampleSet;
  }
  if (category === 'Fuel Economy') {
    return fuelEconomySampleSets[unitSymbol] ?? fuelEconomyFallbackSampleSet;
  }
  if (category === 'Currency' || (category === 'Bitcoin' && isCurrencyCode(unitSymbol))) {
    return currencySampleSet;
  }
  if (category === 'Bitcoin') {
    return bitcoinSampleSets[unitSymbol] ?? sampleMultipliers;
  }
  return sampleMultipliers;
};

/** The pair's copy, with the rates it uses (null for pairs that need none). */
export function buildPairCopy(resolved: ResolvedConversionPairPage, fxRates: FxRatesResponse | null): PairCopyInput {
  const { category, fromUnit, toUnit } = resolved;
  const fxContext: FxContext | null = fxRates ? { base: fxRates.base as CurrencyCode, rates: fxRates.rates } : null;
  return {
    category,
    from: { symbol: fromUnit.symbol, name: fromUnit.name },
    to: { symbol: toUnit.symbol, name: toUnit.name },
    relation: getConversionRelation(category, fromUnit.symbol, toUnit.symbol, fxContext),
    reverseRelation: getConversionRelation(category, toUnit.symbol, fromUnit.symbol, fxContext),
    fxContext,
    fxDate: fxRates?.date ?? null,
    fxBtc: fxRates?.btc ?? null,
  };
}

type ExampleRow = { input: number; output: number };

/** The quick tables both ways, the category's other units, its presets and the value it opens on. */
export function buildPairPageData(resolved: ResolvedConversionPairPage, copy: PairCopyInput) {
  const { category } = resolved;
  const from = resolved.fromUnit.symbol;
  const to = resolved.toUnit.symbol;
  const fxContext = copy.fxContext ?? undefined;
  const buildRows = (inputUnit: string, outputUnit: string): ExampleRow[] =>
    buildSampleValues(category, inputUnit)
      .map((sample) => {
        const converted = convertNumericValue(category, inputUnit, outputUnit, sample, fxContext);
        return converted === null ? null : { input: sample, output: converted };
      })
      .filter((row): row is ExampleRow => row !== null)
      .slice(0, 10);
  const navbarPresets: Preset[] = getPresetsForCategory(category).slice(0, 12);
  return {
    exampleRows: buildRows(from, to),
    reverseExampleRows: buildRows(to, from),
    otherUnits: getUnitsForCategory(category)
      .filter((unit) => unit.symbol !== from && unit.symbol !== to)
      .map((unit) => ({ symbol: unit.symbol, name: unit.name })),
    navbarPresets,
    // Fuel Economy pages open on a realistic value (a 25 kWh/100mi EV or a 30 MPG car, converted into
    // the "from" unit) instead of 1 kWh/100mi = 100 mi/kWh. Other categories start at 1.
    initialValue: category === 'Fuel Economy' ? getFuelEconomyDefaultValue(from) ?? undefined : undefined,
  };
}
