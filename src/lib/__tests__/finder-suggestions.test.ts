import { describe, expect, it } from 'vitest';

import {
  buildFinderItems,
  filterFinderItems,
  getFinderItemNote,
  getFinderReadings,
  getSameUnitMessage,
  normalizeFinderInput,
  orderFinderCategories,
  sortFinderItems,
} from '@/lib/finder-suggestions';
import { categoryDisplayOrder, unitData } from '@/lib/unit-data';
import type { UnitCategory } from '@/types';

// The finder's suggestion list (the dropdown under the search box), run the way the combobox runs
// it. The first row is what Enter picks, so for a complete "A to B" query it must be the pair the
// parser reads.

const items = buildFinderItems();
const orderedCategories = orderFinderCategories(items);

const suggest = (query: string) => {
  const normalized = normalizeFinderInput(query);
  return sortFinderItems(filterFinderItems(items, normalized), orderedCategories, normalized);
};
const first = (query: string) => suggest(query)[0]?.value ?? null;
const firstNote = (query: string) => {
  const normalized = normalizeFinderInput(query);
  const row = suggest(query)[0];
  return row ? getFinderItemNote(row, getFinderReadings(normalized)) : null;
};

describe('finder list: first row for a complete query', () => {
  it.each([
    // Notations and aliases typed in full list their unit (they used to show "No conversion found").
    ['5 N/mm2 to psi', 'Pressure:MPa:psi'],
    ['250 cc to ml', 'Volume:cm³:mL'],
    ['100 kph to mph', 'Speed:km/h:mph'],
    ['5 feet to m', 'Length:ft:m'],
    ['10 pounds to kg', 'Mass:lb:kg'],
    ['5 lbs to kg', 'Mass:lb:kg'],
    ['3600 Ws to Wh', 'Energy:J:Wh'],
    ['500 Cal to kJ', 'Energy:kcal:kJ'],
    // Milliwatt vs megawatt: exact case, and all-lowercase "mw" means milliwatts.
    ['5 kW to MW', 'Power:kW:MW'],
    ['5 kW to mW', 'Power:kW:mW'],
    ['5 kW to mw', 'Power:kW:mW'],
    ['5 MW to W', 'Power:MW:W'],
    ['5 mw to w', 'Power:mW:W'],
    // A pair from a higher-ranked category whose symbols only start the same way used to win.
    ['5 hp to PS', 'Power:hp:PS'],
    ['5 W to kW', 'Power:W:kW'],
    ['5 kilowatt to watt', 'Power:kW:W'],
    ['5 B to MB', 'Data Storage:B:MB'],
    // "X per Y" names in their written forms, and names with "100" in them (they listed nothing).
    ['5 liters per 100 km to mpg', 'Fuel Economy:L/100km:MPG (US)'],
    ['5 liter per 100 km to mpg', 'Fuel Economy:L/100km:MPG (US)'],
    ['20 kwh per 100 km to mi/kwh', 'Fuel Economy:kWh/100km:mi/kWh'],
    ['30 miles per gallon to km/l', 'Fuel Economy:MPG (US):km/L'],
    ['30 mi/gal to km/l', 'Fuel Economy:MPG (US):km/L'],
    ['100 calories to kj', 'Energy:kcal:kJ'],
    ['100 cal to kj', 'Energy:cal:kJ'],
  ])('%s', (query, expected) => {
    expect(first(query)).toBe(expected);
  });

  it('keeps the pint first for "pt (UK)" now that Typography also has a pt', () => {
    // An identical symbol in another category is not a case clash, so it doesn't pin pt's rows.
    expect(first('pt (UK)')).toBe('Volume:pt (UK):cm³');
  });

  it('every ordered pair of unit symbols lists that pair first', () => {
    const mismatches: string[] = [];
    for (const category of Object.keys(unitData) as UnitCategory[]) {
      if (category === 'SI Prefixes') continue;
      const units = unitData[category].units;
      for (const from of units) {
        for (const to of units) {
          if (from.symbol === to.symbol) continue;
          const query = `5 ${from.symbol} to ${to.symbol}`;
          // A pair whose symbols an earlier category also lists (Typography's mm, cm, in are
          // Length's; Absorbed Dose's rad and mrad are spelled like Angle's) lists that category's
          // row first: identical symbols read as the older unit.
          const owner = categoryDisplayOrder.find((candidate) => {
            if (candidate === 'SI Prefixes') return false;
            const symbols = unitData[candidate].units.map((unit) => unit.symbol);
            return symbols.includes(from.symbol) && symbols.includes(to.symbol);
          });
          if (first(query) !== `${owner}:${from.symbol}:${to.symbol}`) mismatches.push(query);
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});

describe('finder list: matching', () => {
  it('lists a unit typed as a bare notation', () => {
    expect(suggest('cc').every((row) => row.fromSymbol === 'cm³')).toBe(true);
    expect(suggest('kph').length).toBeGreaterThan(0);
    expect(suggest('5 N/mm2')[0]?.fromSymbol).toBe('MPa');
  });

  it('never matches a notation from partial text', () => {
    // "d" must not list litres because of "dm³", nor "n/m" pascals because of "N/m²".
    expect(suggest('d').some((row) => row.fromSymbol === 'L')).toBe(false);
    expect(suggest('n/m')).toEqual([]);
    expect(suggest('N/mm')).toEqual([]);
    // "meter" is also the SI prefix m's alias; prefix rows still match by prefix only.
    expect(suggest('5 meter').some((row) => row.kind === 'si-prefix')).toBe(false);
  });

  it('keeps a number after "per" as part of the unit name', () => {
    const rows = suggest('5 kwh per 100 km');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.fromSymbol === 'kWh/100km')).toBe(true);
    expect(suggest('liter per 100').every((row) => ['L/100km', 'L/100mi'].includes(row.fromSymbol))).toBe(true);
  });

  it('lists a partly typed multi-word name after a value, in any of its written forms', () => {
    expect(suggest('5 mile per g')[0]?.fromSymbol).toBe('MPG (US)');
    expect(suggest('5 miles per g')[0]?.fromSymbol).toBe('MPG (US)');
    expect(suggest('5 liters per 1')[0]?.fromSymbol).toBe('L/100km');
    expect(suggest('5 british p')[0]?.fromSymbol).toBe('GBP');
    expect(suggest('pounds p')[0]?.fromSymbol).toBe('psi');
  });

  it('does not match a name form that starts with an abbreviation by prefix', () => {
    // psi is also "lb per square inch", but a bare "l" isn't the start of psi.
    expect(first('5 L to mm')).toBe('Volume:L:mm³');
    expect(suggest('5 l').some((row) => row.fromSymbol === 'psi')).toBe(false);
  });

  it('lists a compound symbol typed exactly before units of other categories that only start with it', () => {
    // Enter picks the first row: "kg/m" is Linear Density's kg/m, not Density's kg/m³.
    expect(first('kg/m')).toMatch(/^Linear Density:kg\/m:/);
    expect(first('5 lb/ft')).toMatch(/^Linear Density:lb\/ft:/);
    expect(first('g/m')).toMatch(/^Linear Density:g\/m:/);
    expect(first('kg/m3')).toMatch(/^Density:kg\/m³:/);
    expect(first('kg/')).toMatch(/^Density:/);
  });

  it('lists the food Calorie (kcal) for "calorie" typed partly or in full', () => {
    expect(suggest('5 calo')[0]?.fromSymbol).toBe('kcal');
    expect(suggest('calo')[0]?.fromSymbol).toBe('kcal');
    // Never the small calorie on its own; longer names that start with "calorie per" ("calorie per
    // gram °C") are listed after the kcal rows.
    const rows = suggest('5 calories');
    const kcalRows = rows.filter((row) => row.fromSymbol === 'kcal').length;
    expect(kcalRows).toBeGreaterThan(0);
    expect(rows.slice(0, kcalRows).every((row) => row.fromSymbol === 'kcal')).toBe(true);
    expect(rows.slice(kcalRows).every((row) => row.fromSymbol.startsWith('cal/'))).toBe(true);
  });

  it('lists nothing for a unit typed with the other m/M prefix', () => {
    expect(suggest('5 mJ to J')).toEqual([]);
    // While it's still the start of a listed symbol in this case: that unit only (mPa·s, MHz).
    expect(suggest('mPa').every((row) => row.fromSymbol === 'mPa·s')).toBe(true);
    expect(suggest('5 MH').every((row) => row.fromSymbol === 'MHz')).toBe(true);
    expect(suggest('5 MH').length).toBeGreaterThan(0);
    expect(suggest('5 mHz to Hz')).toEqual([]);
    expect(suggest('5 Mg to kg')).toEqual([]);
    expect(suggest('5 ML')).toEqual([]);
    expect(suggest('5 Mm2')).toEqual([]);
    expect(first('5 mj to j')).toBe('Energy:MJ:J');
  });
});

describe('finder list: a capital symbol and its lowercase twin', () => {
  // The order of the from-units in the list, each once.
  const fromUnits = (query: string) => [...new Set(suggest(query).map((row) => `${row.category}:${row.fromSymbol}`))];

  it.each([
    ['5 T', 'Magnetic Flux Density:T', 'Mass:t'],
    ['5 G', 'Magnetic Flux Density:G', 'Mass:g'],
    ['5 A', 'Electric Current:A', 'Time:a'],
    ['5 S', 'Conductance:S', 'Time:s'],
    ['5 H', 'Inductance:H', 'Time:h'],
    ['5 mS', 'Conductance:mS', 'Time:ms'],
    ['5 kN', 'Force:kN', 'Speed:kn'],
  ])('%s lists %s first and %s right after it', (query, firstUnit, secondUnit) => {
    expect(fromUnits(query).slice(0, 2)).toEqual([firstUnit, secondUnit]);
  });

  it('follows the text as it grows', () => {
    expect(fromUnits('5 Ton')[0]).toBe('Mass:t');
    expect(fromUnits('5 Tesla')[0]).toBe('Magnetic Flux Density:T');
    expect(first('5 T to kg')).toBe('Mass:t:kg');
    expect(first('5 fl')).toMatch(/^Volume:fl oz/);
  });
});

describe('finder list: hints', () => {
  it('explains a row listed because of a notation, in the notation as written', () => {
    expect(firstNote('5 N/mm2 to psi')).toBe('N/mm² = MPa');
    expect(firstNote('5 n/mm^2 to psi')).toBe('N/mm² = MPa');
    expect(firstNote('250 cc to ml')).toBe('cc = cm³');
    expect(firstNote('5 kg to pounds')).toBe('pounds = lb');
    expect(firstNote('5 lbf/in2 to N/mm2')).toBe('lbf/in² = psi · N/mm² = MPa');
    expect(firstNote('30 mi/gal to km/l')).toBe('mi/gal = MPG (US)');
    expect(firstNote('30 miles per gallon to km/l')).toBe('miles per gallon = MPG (US)');
  });

  it('says that "calories" are food Calories and how to get the small calorie', () => {
    expect(firstNote('100 calories to kj')).toBe('calories = kcal (food); type cal for the small calorie');
    expect(firstNote('500 kj to calories')).toBe('calories = kcal (food); type cal for the small calorie');
    expect(firstNote('100 cal to kj')).toBeNull();
  });

  it('adds nothing when a unit is typed as (the start of) its symbol or name', () => {
    expect(firstNote('5 MPa to psi')).toBeNull();
    expect(firstNote('5 kilo')).toBeNull();
    expect(firstNote('5 kg to lb')).toBeNull();
  });

  it('says when both sides are the same unit instead of "No conversion found"', () => {
    expect(getSameUnitMessage(normalizeFinderInput('5 N/mm2 to MPa'))).toBe(
      'N/mm² and MPa are the same unit (1 N/mm² = 1 MPa). Press Enter to convert.',
    );
    expect(getSameUnitMessage(normalizeFinderInput('5 kg to kg'))).toBe('Both sides are the same unit. Press Enter to convert.');
    expect(getSameUnitMessage(normalizeFinderInput('5 kg to g'))).toBeNull();
  });
});
