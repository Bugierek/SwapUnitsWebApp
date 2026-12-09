import { describe, expect, it } from 'vitest';

import { expectAnswer } from '@/lib/calculators/electrical';
import {
  CONCRETE_BAGS,
  DRY_MIX_LB_PER_FT3,
  FIELD_UNITS,
  GRAVEL_MATERIALS,
  KG_PER_LB,
  M2_PER_FT2,
  M3_PER_FT3,
  M3_PER_GAL,
  M3_PER_YD3,
  M_PER_FT,
  M_PER_IN,
  areaIn,
  carriesInches,
  concrete,
  convertFieldText,
  formatAmount,
  gravel,
  paint,
  parseMeasure,
  poolVolume,
  shapeArea,
  solidVolume,
  volumeIn,
} from '@/lib/calculators/measure';
import { CALCULATORS, CALCULATOR_GROUPS, getCalculatorsInGroup } from '@/lib/calculators/registry';
import { unitData } from '@/lib/unit-data';

const factor = (category: keyof typeof unitData, symbol: string) => unitData[category].units.find((unit) => unit.symbol === symbol)!.factor;
const ft = (value: number) => value * M_PER_FT;
const inch = (value: number) => value * M_PER_IN;

describe('measure: definitions', () => {
  it('match unit-data', () => {
    expect(M_PER_FT).toBe(factor('Length', 'ft'));
    expect(M_PER_IN).toBeCloseTo(factor('Length', 'in'), 15);
    expect(M2_PER_FT2).toBeCloseTo(factor('Area', 'ft²'), 15);
    // Volume's base unit is the litre.
    expect(M3_PER_FT3 * 1000).toBeCloseTo(factor('Volume', 'ft³'), 12);
    expect(M3_PER_YD3 * 1000).toBeCloseTo(factor('Volume', 'yd³'), 12);
    expect(M3_PER_GAL * 1000).toBeCloseTo(factor('Volume', 'gal'), 12);
    expect(KG_PER_LB).toBe(factor('Mass', 'lb'));
    expect(areaIn(factor('Area', 'acre')).acres).toBeCloseTo(1, 12);
  });

  it('has 7.480519 gallons in a cubic foot, as Handbook 44 prints it', () => {
    expect(Number((M3_PER_FT3 / M3_PER_GAL).toFixed(6))).toBe(7.480519);
  });
});

describe('measure: typed values', () => {
  it.each([
    ['12', 'ft', 12],
    ["12' 6\"", 'ft', 12.5],
    ["12'6", 'ft', 12.5],
    ['12′ 6″', 'ft', 12.5],
    ['12’ 6”', 'ft', 12.5],
    ['12 ft 6 in', 'ft', 12.5],
    ['12ft6in', 'ft', 12.5],
    ['5 ft', 'ft', 5],
    ['4"', 'in', 4],
    ['4 in', 'in', 4],
    ['1,5', 'm', 1.5],
    ['2,632.5', 'lb/yd³', 2632.5],
  ] as const)('reads %s in %s', (text, unit, value) => {
    expect(parseMeasure(text, unit)).toBeCloseTo(value, 12);
  });

  it('refuses text that is not a measurement', () => {
    expect(parseMeasure('12 m', 'ft')).toBeNull();
    expect(parseMeasure("6'", 'in')).toBeNull();
    expect(parseMeasure('abc', 'ft')).toBeNull();
  });

  it('tells when a feet field holds inches too', () => {
    expect(carriesInches(`5' 6"`)).toBe(true);
    expect(carriesInches('5 ft 6')).toBe(true);
    expect(carriesInches("5'")).toBe(false);
    expect(carriesInches('5.5')).toBe(false);
  });

  it('converts a field between systems', () => {
    expect(convertFieldText('10', 'ft', 'm')).toBe('3.048');
    expect(convertFieldText("12' 6\"", 'ft', 'm')).toBe('3.81');
    expect(convertFieldText('4', 'in', 'cm')).toBe('10.16');
    expect(convertFieldText('350', 'ft²/gal', 'm²/L')).toBe('8.59');
    expect(convertFieldText('', 'ft', 'm')).toBe('');
    expect(Number(convertFieldText('2632.5', 'lb/yd³', 'kg/m³'))).toBeCloseTo(1562, 0);
    expect(FIELD_UNITS['%']).toBe(1);
  });

  it('formats amounts', () => {
    expect(formatAmount(22023.5)).toBe('22,024');
    expect(formatAmount(1.2345)).toBe('1.235');
    expect(formatAmount(0.0283168)).toBe('0.02832');
  });
});

describe('measure: shapes', () => {
  it('works out areas', () => {
    expect(expectAnswer(shapeArea('rectangle', { length: 4, width: 3 })).area).toBe(12);
    expect(expectAnswer(shapeArea('circle', { diameter: 2 })).area).toBeCloseTo(Math.PI, 12);
    expect(expectAnswer(shapeArea('triangle', { length: 4, width: 3 })).area).toBe(6);
    // Oval: a 30 × 15 rectangle less its corners, i.e. a 15 × 15 square and a 15 circle.
    expect(expectAnswer(shapeArea('oval', { length: 30, width: 15 })).area).toBeCloseTo(225 + (Math.PI * 225) / 4, 12);
    expect(expectAnswer(shapeArea('oval', { length: 10, width: 10 })).area).toBeCloseTo((Math.PI * 100) / 4, 12);
  });

  it('refuses missing or impossible measurements', () => {
    expect(shapeArea('rectangle', { length: 4, width: null }).ok).toBe(false);
    expect(shapeArea('circle', { diameter: -1 }).ok).toBe(false);
    expect(shapeArea('oval', { length: 10, width: 20 }).ok).toBe(false);
  });
});

describe('square footage and cubic feet', () => {
  it('gives a 12 ft 6 in × 10 ft room 125 ft²', () => {
    const area = areaIn(expectAnswer(shapeArea('rectangle', { length: ft(12.5), width: ft(10) })).area);
    expect(area.ft2).toBeCloseTo(125, 10);
    expect(area.m2).toBeCloseTo(125 * 0.09290304, 10);
    expect(area.yd2).toBeCloseTo(125 / 9, 10);
  });

  it('gives a 4 × 3 × 2 ft box 24 ft³', () => {
    const volume = volumeIn(expectAnswer(solidVolume('rectangle', { length: ft(4), width: ft(3), height: ft(2) })).volume);
    expect(volume.ft3).toBeCloseTo(24, 10);
    expect(volume.yd3).toBeCloseTo(24 / 27, 10);
    expect(volume.gallons).toBeCloseTo(24 * 1728 / 231, 9);
  });

  it('works out a cylinder', () => {
    const volume = expectAnswer(solidVolume('circle', { diameter: 2, height: 3 })).volume;
    expect(volume).toBeCloseTo(3 * Math.PI, 12);
    expect(solidVolume('circle', { diameter: 2, height: 0 }).ok).toBe(false);
  });
});

describe('concrete', () => {
  it('has the data sheet yields, all 133⅓ lb of mix per cubic foot', () => {
    for (const bag of CONCRETE_BAGS) expect(bag.lb / bag.ft3).toBeCloseTo(DRY_MIX_LB_PER_FT3, 9);
    expect(CONCRETE_BAGS.map((bag) => 27 / bag.ft3).map((n) => Math.round(n * 1e6) / 1e6)).toEqual([45, 60, 90]);
  });

  it('works out a 10 × 10 ft, 4 in slab with 10 % extra', () => {
    const result = expectAnswer(concrete({ shape: 'rectangle', length: ft(10), width: ft(10), depth: inch(4), overagePercent: 10 }));
    expect(volumeIn(result.volume).ft3).toBeCloseTo(100 / 3, 9);
    expect(volumeIn(result.order).yd3).toBeCloseTo((110 / 3) / 27, 9);
    expect(result.bags.map((bag) => bag.count)).toEqual([62, 82, 123]);
    expect(result.dryMixLb).toBeCloseTo((110 / 3) * (400 / 3), 6);
  });

  it('counts post holes and rounds bags up, but not past an exact fit', () => {
    // Nine 12 in holes 36 in deep: 9 × π × 0.25 × 3 ft³.
    const holes = expectAnswer(concrete({ shape: 'circle', diameter: inch(12), depth: inch(36), count: 9 }));
    expect(volumeIn(holes.volume).ft3).toBeCloseTo(9 * Math.PI * 0.75, 9);
    // 1.8 ft³ is exactly three 80 lb bags.
    const exact = expectAnswer(concrete({ shape: 'rectangle', length: ft(1.8), width: ft(1), depth: ft(1) }));
    expect(exact.bags[0].count).toBe(3);
  });

  it('refuses a count that is not whole or a negative extra', () => {
    expect(concrete({ shape: 'rectangle', length: 1, width: 1, depth: 1, count: 1.5 }).ok).toBe(false);
    expect(concrete({ shape: 'rectangle', length: 1, width: 1, depth: 1, overagePercent: -5 }).ok).toBe(false);
  });
});

describe('gravel', () => {
  it('has Los Angeles County\'s weights', () => {
    expect(GRAVEL_MATERIALS.map((material) => material.lbPerYd3)).toEqual([2632.5, 2570, 2025, 2106]);
    expect(GRAVEL_MATERIALS[0].kgPerM3).toBeCloseTo((2632.5 * KG_PER_LB) / M3_PER_YD3, 9);
  });

  it('works out 10 × 10 ft, 3 in deep of stone', () => {
    const density = (2632.5 * KG_PER_LB) / M3_PER_YD3;
    const result = expectAnswer(gravel({ shape: 'rectangle', length: ft(10), width: ft(10), depth: inch(3), density }));
    expect(volumeIn(result.volume).yd3).toBeCloseTo(25 / 27, 9);
    expect(result.shortTons).toBeCloseTo(((25 / 27) * 2632.5) / 2000, 9);
    expect(result.tonnes).toBeCloseTo(((25 / 27) * 2632.5 * KG_PER_LB) / 1000, 9);
  });

  it('refuses a missing weight', () => {
    expect(gravel({ shape: 'circle', diameter: 1, depth: 1, density: null }).ok).toBe(false);
  });
});

describe('paint', () => {
  const room = { length: ft(12), width: ft(10), height: ft(8), coats: 2, coverage: 350 * FIELD_UNITS['ft²/gal'] };

  it('works out a 12 × 10 ft room less a door', () => {
    const result = expectAnswer(paint({ ...room, includeCeiling: false, leaveOut: 21 * M2_PER_FT2 }));
    expect(result.area / M2_PER_FT2).toBeCloseTo(331, 9);
    expect(result.gallons).toBeCloseTo((331 * 2) / 350, 9);
    expect(result.buy).toEqual({ gallons: 2, quarts: 0 });
  });

  it('adds the ceiling and rounds up to quarts', () => {
    const result = expectAnswer(paint({ ...room, includeCeiling: true, leaveOut: 0 }));
    expect(result.ceiling / M2_PER_FT2).toBeCloseTo(120, 9);
    // (352 + 120) × 2 ÷ 350 = 2.697 gal: 2 gal and 3 qt.
    expect(result.buy).toEqual({ gallons: 2, quarts: 3 });
  });

  it('refuses more to leave out than there is', () => {
    expect(paint({ ...room, includeCeiling: false, leaveOut: 400 * M2_PER_FT2 }).ok).toBe(false);
    expect(paint({ ...room, includeCeiling: false, coats: 1.5 }).ok).toBe(false);
  });
});

describe('pool volume', () => {
  it('works out a 32 × 16 ft pool from 3.5 to 8 ft deep', () => {
    const result = expectAnswer(poolVolume({ shape: 'rectangle', length: ft(32), width: ft(16), shallow: ft(3.5), deep: ft(8) }));
    expect(result.averageDepth).toBeCloseTo(ft(5.75), 12);
    expect(volumeIn(result.volume).ft3).toBeCloseTo(2944, 8);
    expect(volumeIn(result.volume).gallons).toBeCloseTo((2944 * 1728) / 231, 6);
  });

  it('uses one depth when no deep end is given', () => {
    const result = expectAnswer(poolVolume({ shape: 'circle', diameter: ft(24), shallow: ft(4), deep: null }));
    expect(volumeIn(result.volume).ft3).toBeCloseTo(Math.PI * 144 * 4, 8);
    expect(result.formula).toBe('V = A × h');
  });

  it('refuses an unreadable deep end', () => {
    expect(poolVolume({ shape: 'rectangle', length: 1, width: 1, shallow: 1, deep: Number.NaN }).ok).toBe(false);
  });
});

describe('calculator groups', () => {
  it('puts every calculator in a group', () => {
    const grouped = CALCULATOR_GROUPS.flatMap((group) => getCalculatorsInGroup(group.key));
    expect(grouped.map((calculator) => calculator.slug).sort()).toEqual(CALCULATORS.map((calculator) => calculator.slug).sort());
    expect(getCalculatorsInGroup('home').map((calculator) => calculator.slug)).toEqual([
      'concrete',
      'square-footage',
      'cubic-feet',
      'gravel',
      'paint',
      'pool-volume',
    ]);
    expect(getCalculatorsInGroup('everyday').map((calculator) => calculator.slug)).toEqual(['height']);
  });
});
