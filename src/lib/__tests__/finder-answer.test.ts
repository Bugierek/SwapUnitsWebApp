import { describe, expect, it } from 'vitest';

import { getFinderAnswer } from '@/lib/finder-answer';
import {
  buildFinderItems,
  filterFinderItems,
  normalizeFinderInput,
  orderFinderCategories,
  sortFinderItems,
} from '@/lib/finder-suggestions';
import { unitData } from '@/lib/unit-data';
import type { UnitCategory } from '@/types';

// The finder's answer card ("5 kg = 5,000 g"): the parser's reading, which Enter applies.

const pair = (query: string) => {
  const answer = getFinderAnswer(query);
  return answer ? `${answer.category}:${answer.fromUnit}:${answer.toUnit}` : null;
};

describe('finder answer card', () => {
  it.each([
    // A value and one unit: the parser's default target (Enter used to pick the first, alphabetical row)
    ['5 kg', 'Mass:kg:lb'],
    ['90 min', 'Time:min:s'],
    ['100 km/h', 'Speed:km/h:mph'],
    ['2 TB', 'Data Storage:TB:GB'],
    ['5 cm', 'Length:cm:in'],
    ['2 ha', 'Area:ha:acre'],
    ['300 K', 'Temperature:K:°C'],
    ['30 mpg', 'Fuel Economy:MPG (US):L/100km'],
    ['1 eur', 'Currency:EUR:USD'],
    ['5 ft', 'Length:ft:m'],
    ['100 calories', 'Energy:kcal:kJ'],
    ['5 kN', 'Force:kN:lbf'],
    ['1 miles per gallon', 'Fuel Economy:MPG (US):L/100km'],
    // A complete query
    ['5 kg to lb', 'Mass:kg:lb'],
    ['100 calories to kj', 'Energy:kcal:kJ'],
    ['30 miles per gallon to l/100km', 'Fuel Economy:MPG (US):L/100km'],
    ['20 °C to °F', 'Temperature:°C:°F'],
  ])('%s -> %s', (query, expected) => {
    expect(pair(query)).toBe(expected);
  });

  it('carries the value and the typed precision', () => {
    expect(getFinderAnswer('1.25 kg to lb')).toMatchObject({ value: 1.25, precisionHint: 2 });
    expect(getFinderAnswer('1,000 m to ft')).toMatchObject({ value: 1000, precisionHint: 0 });
    // A compound quantity is read on the text as typed, as Enter reads it
    expect(getFinderAnswer('1 h 32 min 15 sec')).toMatchObject({ fromUnit: 'h', toUnit: 's', value: 1.5375 });
  });

  it('shows nothing without a value, for the same unit twice, or for what the parser cannot read', () => {
    ['', '20', 'kg', 'kg to lb', 'mass', '5 kg to kg', '5 N/mm2 to MPa', 'si kilo to milli', '3 kN/cm2 to psi', 'xyz'].forEach((query) =>
      expect(getFinderAnswer(query), query).toBeNull(),
    );
  });

  it('agrees with the first row (what Enter picked before) for every ordered pair of unit symbols', () => {
    const items = buildFinderItems();
    const mismatches: string[] = [];
    for (const category of Object.keys(unitData) as UnitCategory[]) {
      if (category === 'SI Prefixes') continue;
      const units = unitData[category].units;
      for (const from of units) {
        for (const to of units) {
          if (from.symbol === to.symbol) continue;
          const query = `5 ${from.symbol} to ${to.symbol}`;
          const normalized = normalizeFinderInput(query);
          const rows = filterFinderItems(items, normalized);
          const first = sortFinderItems(rows, orderFinderCategories(rows), normalized)[0]?.value;
          if (pair(query) !== first) mismatches.push(`${query}: card ${pair(query)}, first row ${first}`);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});
