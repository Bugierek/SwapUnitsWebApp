import { describe, expect, it } from 'vitest';

import { existsSync } from 'node:fs';
import { join } from 'node:path';

import {
  OHMS_LAW_FORMULAS,
  OHMS_LAW_QUANTITIES,
  currentAtOtherVoltages,
  expectAnswer,
  solveOhmsLaw,
  solvePower,
  type OhmsLawQuantity,
} from '@/lib/calculators/electrical';
import { formatWithPrefix, parseCalculatorNumber } from '@/lib/calculators/format';
import { editLinkedField, linkedInputs, readLinkedField, type LinkedFields } from '@/lib/calculators/linked-fields';
import { CALCULATORS, getCalculatorsForCategory } from '@/lib/calculators/registry';
import {
  BAND_COUNTS,
  decodeBands,
  describeBand,
  encodeResistance,
  formatOhms,
  nearestStandardValue,
  STANDARD_VALUES_2_5_PERCENT,
  type BandColor,
} from '@/lib/calculators/resistor';
import { AWG_SIZES, awgDimensions, awgForArea, awgLabel, resistancePerMeter, voltageDrop } from '@/lib/calculators/wire';
import { unitData } from '@/lib/unit-data';

// Equal when both are rounded to `significant` digits, as the handbooks print them.
const amps = (...args: Parameters<typeof solvePower>) => expectAnswer(solvePower(...args));

const closeTo = (actual: number, expected: number, significant: number) => {
  expect(Number(actual.toPrecision(significant))).toBe(Number(expected.toPrecision(significant)));
};

describe('Ohm\'s law', () => {
  const reference = { voltage: 12, current: 2, resistance: 6, power: 24 };
  const keys = OHMS_LAW_QUANTITIES.map(({ key }) => key);
  const pairs = keys.flatMap((a, index) => keys.slice(index + 1).map((b) => [a, b] as [OhmsLawQuantity, OhmsLawQuantity]));

  it.each(pairs)('solves from %s and %s', (a, b) => {
    const result = expectAnswer(solveOhmsLaw({ [a]: reference[a], [b]: reference[b] }));
    for (const key of keys) expect(result.values[key]).toBeCloseTo(reference[key], 12);
    expect(Object.keys(result.formulas).sort()).toEqual(keys.filter((key) => key !== a && key !== b).sort());
  });

  it('needs exactly two positive values, and says which', () => {
    const message = (known: Parameters<typeof solveOhmsLaw>[0]) => {
      const result = solveOhmsLaw(known);
      return result.ok ? null : result.message;
    };
    expect(message({ voltage: 12 })).toBe('Enter any two of the four values.');
    expect(message({ voltage: 12, current: 2, resistance: 6 })).toBe('Enter exactly two values: clear the ones you want worked out.');
    expect(message({ voltage: 12, current: 0 })).toBe('Enter positive numbers.');
    expect(message({ voltage: 12, current: -2 })).toBe('Enter positive numbers.');
    expect(expectAnswer(solveOhmsLaw({ voltage: 12, current: null, resistance: 4 })).values.current).toBe(3);
  });

  it('lists every formula for each quantity, three each', () => {
    for (const group of OHMS_LAW_FORMULAS) {
      expect(group.formulas).toHaveLength(3);
      for (const formula of group.formulas) expect(formula.startsWith(`${group.symbol} = `)).toBe(true);
    }
  });
});

describe('watts, amps and volts', () => {
  it('DC: P = V × I', () => {
    expect(amps({ system: 'dc', target: 'current', power: 1500, voltage: 120 }).current).toBe(12.5);
    expect(amps({ system: 'dc', target: 'power', current: 10, voltage: 12 }).power).toBe(120);
    expect(amps({ system: 'dc', target: 'voltage', power: 60, current: 5 }).voltage).toBe(12);
    // The power factor doesn't apply to DC.
    expect(amps({ system: 'dc', target: 'current', power: 1500, voltage: 120, powerFactor: 0.5 }).current).toBe(12.5);
    expect(amps({ system: 'dc', target: 'current', power: 1500, voltage: 120 }).apparentPower).toBeNull();
  });

  it('AC single-phase: P = V × I × PF', () => {
    const result = amps({ system: 'ac-single', target: 'current', power: 1500, voltage: 120, powerFactor: 0.8 });
    expect(result.current).toBeCloseTo(15.625, 12);
    expect(result.apparentPower).toBeCloseTo(1875, 9);
    expect(amps({ system: 'ac-single', target: 'power', current: 10, voltage: 230, powerFactor: 0.9 }).power).toBeCloseTo(2070, 9);
  });

  it('AC three-phase: P = √3 × V × I × PF with line-to-line volts', () => {
    const result = amps({ system: 'ac-three', target: 'current', power: 10000, voltage: 400, powerFactor: 0.85 });
    closeTo(result.current, 16.98, 4);
    closeTo(result.apparentPower!, 11765, 5);
    const back = amps({ system: 'ac-three', target: 'voltage', power: 10000, current: result.current, powerFactor: 0.85 });
    expect(back.voltage).toBeCloseTo(400, 9);
  });

  it('refuses a power factor outside (0, 1] and missing values', () => {
    const message = (input: Parameters<typeof solvePower>[0]) => {
      const result = solvePower(input);
      return result.ok ? null : result.message;
    };
    expect(message({ system: 'ac-single', target: 'current', power: 100, voltage: 120, powerFactor: 1.2 })).toBe('A power factor is between 0 and 1.');
    expect(message({ system: 'ac-single', target: 'current', power: 100, voltage: 120, powerFactor: 0 })).toBe('A power factor is between 0 and 1.');
    expect(message({ system: 'dc', target: 'current', power: 100 })).toBe('Enter positive values for any two of power, voltage and current.');
  });

  it('works out the same load at the other common voltages', () => {
    const result = amps({ system: 'ac-single', target: 'current', power: 1500, voltage: 120 });
    expect(currentAtOtherVoltages(result)).toEqual([
      { voltage: 110, current: expect.closeTo(1500 / 110, 12) },
      { voltage: 230, current: expect.closeTo(1500 / 230, 12) },
      { voltage: 240, current: 6.25 },
    ]);
  });
});

describe('linked fields (any two give the rest)', () => {
  const units: Record<OhmsLawQuantity, string> = { voltage: 'V', current: 'A', resistance: 'Ω', power: 'W' };
  const type = (state: LinkedFields<OhmsLawQuantity>, ...edits: Array<[OhmsLawQuantity, string]>) =>
    edits.reduce((current, [key, text]) => editLinkedField(current, key, text, units), state);
  const empty: LinkedFields<OhmsLawQuantity> = { order: [], texts: {} };

  it('takes the two most recently typed fields as the inputs', () => {
    const state = type(empty, ['voltage', '6'], ['current', '0.5']);
    expect(linkedInputs(state, units)).toEqual(['current', 'voltage']);
    expect(solveOhmsLaw({ voltage: 6, current: 0.5 })).toMatchObject({ values: { resistance: 12, power: 3 } });
  });

  it('typing into a calculated field makes it an input and the older input calculated', () => {
    const state = type(empty, ['voltage', '6'], ['current', '0.5'], ['resistance', '24']);
    expect(state).toEqual({ order: ['resistance', 'current'], texts: { resistance: '24', current: '0.5' } });
  });

  it("keeps the field being cleared or retyped as typed, so it isn't filled back in", () => {
    const cleared = type(empty, ['voltage', '6'], ['current', '0.5'], ['voltage', '']);
    expect(cleared.order).toEqual(['voltage', 'current']);
    expect(linkedInputs(cleared, units)).toEqual(['current']);
    expect(type(cleared, ['voltage', 'abc']).texts.voltage).toBe('abc');
    // Typing into another field then takes that one and the last input; the empty field is calculated again.
    expect(type(cleared, ['resistance', '10'])).toEqual({ order: ['resistance', 'current'], texts: { resistance: '10', current: '0.5' } });
  });

  it('reads calculated values back as written, with prefix and unit', () => {
    const state = type(empty, ['resistance', formatWithPrefix(4700, 'Ω')], ['current', formatWithPrefix(0.5, 'A')]);
    expect(state.texts).toEqual({ resistance: '4.7 kΩ', current: '500 mA' });
    expect(linkedInputs(state, units)).toEqual(['current', 'resistance']);
    for (const [value, unit] of [[4700, 'Ω'], [0.5, 'A'], [0.0005, 'A'], [1500, 'W'], [2.2e6, 'Ω'], [12, 'V']] as const) {
      expect(readLinkedField(formatWithPrefix(value, unit), unit)).toBeCloseTo(value, 12);
    }
  });
});

describe('American Wire Gage (NBS Handbook 100)', () => {
  it('has the defining sizes and the gauge ratio', () => {
    expect(awgDimensions('0000').diameterIn).toBeCloseTo(0.46, 12);
    expect(awgDimensions('36').diameterIn).toBeCloseTo(0.005, 12);
    // Diameters are rounded to 0.1 mil, so the ratio holds to that rounding.
    closeTo(awgDimensions('1').diameterIn / awgDimensions('2').diameterIn, 1.1229322, 4);
    closeTo(awgDimensions('4').diameterIn / awgDimensions('10').diameterIn, 2.005, 4);
    expect(AWG_SIZES).toHaveLength(44);
    expect(awgLabel('0000')).toBe('4/0');
    expect(awgLabel('0')).toBe('0');
    expect(awgLabel('12')).toBe('12');
  });

  // Rows of the handbook's tables: diameter in mils, circular mils, Ω per 1,000 ft and Ω/km of
  // copper at 20 °C, and mm².
  it.each([
    ['0000', 460.0, 211600, 0.04901, 107.2],
    ['10', 101.9, 10380, 0.9988, 5.261],
    ['12', 80.8, 6530, 1.59, 3.31],
    ['40', 3.1, 9.61, 1080, 0.00487],
  ] as const)('AWG %s', (gauge, mils, circularMils, ohmsPer1000Ft, areaMm2) => {
    const row = awgDimensions(gauge);
    expect(row.diameterMils).toBe(mils);
    closeTo(row.circularMils, circularMils, 3);
    closeTo(row.areaMm2, areaMm2, 3);
    closeTo(resistancePerMeter('copper', row.areaMm2) * 304.8, ohmsPer1000Ft, 3);
  });

  it('AWG 10 in full (Handbook 100 and 109)', () => {
    const row = awgDimensions('10');
    closeTo(row.diameterMm, 2.588, 4);
    closeTo(row.areaMm2, 5.261, 4);
    closeTo(resistancePerMeter('copper', row.areaMm2) * 304.8, 0.9988, 4);
    closeTo(resistancePerMeter('copper', row.areaMm2) * 1000, 3.277, 4);
    closeTo(resistancePerMeter('copper', row.areaMm2, 75) * 1000, 3.985, 4);
    closeTo(resistancePerMeter('aluminum', row.areaMm2) * 1000, 5.372, 4);
    closeTo(resistancePerMeter('aluminum', row.areaMm2, 75) * 1000, 6.563, 4);
  });

  it('finds the AWG size for a metric cable', () => {
    expect(awgForArea(2.5).nearest.gauge).toBe('13');
    expect(awgForArea(2.5).atLeast?.gauge).toBe('13');
    expect(awgForArea(1.5).nearest.gauge).toBe('15');
    expect(awgForArea(4).atLeast?.gauge).toBe('11');
    expect(awgForArea(5.261).nearest.gauge).toBe('10');
    expect(awgForArea(500).atLeast).toBeNull();
  });
});

describe('voltage drop', () => {
  const area = awgDimensions('12').areaMm2;

  it('single-phase and DC: out and back, 2 × L', () => {
    const result = expectAnswer(voltageDrop({ material: 'copper', areaMm2: area, lengthM: 30, current: 15, voltage: 120, system: 'ac-single' }));
    const expected = 15 * (0.017241 / area) * 60;
    expect(result.drop).toBeCloseTo(expected, 12);
    expect(result.percent).toBeCloseTo((expected / 120) * 100, 12);
    expect(result.loadVoltage).toBeCloseTo(120 - expected, 12);
    expect(result.loopResistance).toBeCloseTo((0.017241 / area) * 60, 12);
    expect(result.formula).toBe('VD = I × R × 2 × L');
    closeTo(result.drop, 4.69, 3);
    expect(expectAnswer(voltageDrop({ material: 'copper', areaMm2: area, lengthM: 30, current: 15, voltage: 120, system: 'dc' })).drop).toBe(result.drop);
  });

  it('three-phase: √3 × L', () => {
    const single = expectAnswer(voltageDrop({ material: 'copper', areaMm2: area, lengthM: 30, current: 15, voltage: 400, system: 'ac-single' }));
    const three = expectAnswer(voltageDrop({ material: 'copper', areaMm2: area, lengthM: 30, current: 15, voltage: 400, system: 'ac-three' }));
    expect(three.formula).toBe('VD = I × R × √3 × L');
    expect(three.drop / single.drop).toBeCloseTo(Math.sqrt(3) / 2, 12);
    // I² × R: two conductors of length L for single-phase, three for three-phase.
    const perMeter = 0.017241 / area;
    expect(single.powerLoss).toBeCloseTo(15 ** 2 * perMeter * 60, 9);
    expect(three.powerLoss).toBeCloseTo(3 * 15 ** 2 * perMeter * 30, 9);
  });

  it('grows with temperature and with aluminum', () => {
    const base = { areaMm2: area, lengthM: 30, current: 15, voltage: 120, system: 'ac-single' as const };
    const cold = expectAnswer(voltageDrop({ ...base, material: 'copper' }));
    const hot = expectAnswer(voltageDrop({ ...base, material: 'copper', temperatureC: 75 }));
    expect(hot.drop / cold.drop).toBeCloseTo(1 + 0.00393 * 55, 12);
    expect(expectAnswer(voltageDrop({ ...base, material: 'aluminum' })).drop / cold.drop).toBeCloseTo(0.028264 / 0.017241, 12);
    expect(voltageDrop({ ...base, material: 'copper', lengthM: 0 }).ok).toBe(false);
    expect(voltageDrop({ ...base, material: 'copper', current: null }).ok).toBe(false);
    expect(voltageDrop({ ...base, material: 'copper', temperatureC: -300 }).ok).toBe(false);
    expect(voltageDrop({ ...base, material: 'copper', temperatureC: Number.NaN }).ok).toBe(false);
  });
});

describe('resistor color code', () => {
  const read = (...colors: BandColor[]) => decodeBands(colors);

  it('reads the IEC 60062 and CSU examples', () => {
    expect(read('blue', 'gray', 'red')).toMatchObject({ ohms: 6800, tolerancePercent: 20, tcrPpm: null });
    expect(read('violet', 'green', 'yellow', 'gold')).toMatchObject({ ohms: 750000, tolerancePercent: 5 });
    expect(read('red', 'yellow', 'white', 'orange', 'brown')).toMatchObject({ ohms: 249000, tolerancePercent: 1 });
    expect(read('blue', 'red', 'red', 'gold')?.ohms).toBe(6200);
    expect(read('brown', 'black', 'black', 'brown', 'brown', 'red')).toMatchObject({ ohms: 1000, tolerancePercent: 1, tcrPpm: 50 });
  });

  it('reads gold, silver and pink multipliers exactly', () => {
    expect(read('yellow', 'violet', 'gold', 'gold')?.ohms).toBe(4.7);
    expect(read('yellow', 'violet', 'silver', 'gold')?.ohms).toBe(0.47);
    expect(read('yellow', 'violet', 'pink', 'gold')?.ohms).toBe(0.047);
    const range = read('brown', 'black', 'red', 'gold')!;
    expect(range.minOhms).toBeCloseTo(950, 9);
    expect(range.maxOhms).toBeCloseTo(1050, 9);
  });

  it('rejects colors in the wrong place', () => {
    expect(read('gold', 'black', 'red', 'gold')).toBeNull();
    expect(read('brown', 'black', 'red', 'white')).toBeNull();
    expect(read('brown', 'black', 'red', 'gold', 'green', 'blue', 'red')).toBeNull();
    expect(read('brown', 'black', 'black', 'red', 'brown', 'green')).toBeNull();
  });

  it('writes the IEC 60062 examples', () => {
    const bands = (...args: Parameters<typeof encodeResistance>) => expectAnswer(encodeResistance(...args)).colors;
    expect(bands(6800, 3)).toEqual(['blue', 'gray', 'red']);
    expect(bands(750000, 4)).toEqual(['violet', 'green', 'yellow', 'gold']);
    expect(bands(249000, 5, { tolerance: 'brown' })).toEqual(['red', 'yellow', 'white', 'orange', 'brown']);
    expect(bands(0.47, 4, { tolerance: 'silver' })).toEqual(['yellow', 'violet', 'silver', 'silver']);
    expect(bands(0.1, 5)).toEqual(['brown', 'black', 'black', 'pink', 'gold']);
    expect(bands(5, 6, { tolerance: 'red', tcr: 'yellow' })).toEqual(['green', 'black', 'black', 'silver', 'red', 'yellow']);
  });

  it('rounds to the digits available and says so', () => {
    expect(encodeResistance(4720, 4)).toMatchObject({ ohms: 4700, exact: false });
    expect(encodeResistance(4720, 5)).toMatchObject({ ohms: 4720, exact: true });
    expect(encodeResistance(9.96, 4)).toMatchObject({ ohms: 10, colors: ['brown', 'black', 'black', 'gold'] });
    expect(encodeResistance(0.001, 4)).toEqual({ ok: false, message: 'No multiplier band reaches 0.001 Ω with 4 bands.' });
    expect(encodeResistance(1e12, 4)).toMatchObject({ ok: false });
    expect(encodeResistance(null, 4)).toEqual({ ok: false, message: 'Enter a resistance, such as 4.7k.' });
  });

  it('round-trips every standard value in every decade the bands reach', () => {
    for (const count of BAND_COUNTS) {
      for (let exponent = -2; exponent <= 8; exponent += 1) {
        for (const value of STANDARD_VALUES_2_5_PERCENT) {
          const ohms = exponent >= 0 ? value * 10 ** exponent : value / 10 ** -exponent;
          const encoded = encodeResistance(ohms, count);
          if (!encoded.ok) {
            expect(count >= 5 && exponent === -2, `${ohms} Ω, ${count} bands`).toBe(true);
            continue;
          }
          expect(encoded.exact).toBe(true);
          expect(decodeBands(encoded.colors)?.ohms).toBe(ohms);
        }
      }
    }
  });

  it('finds the nearest standard 2 % / 5 % value', () => {
    expect(nearestStandardValue(4600)).toBe(4700);
    expect(nearestStandardValue(1040)).toBe(1000);
    expect(nearestStandardValue(1050)).toBe(1100);
    expect(nearestStandardValue(9.6)).toBe(10);
    expect(nearestStandardValue(0.33)).toBe(0.33);
    expect(nearestStandardValue(0)).toBeNull();
  });

  it('describes each band as the picker and chart show it', () => {
    expect(describeBand('yellow', 'digit')).toBe('4');
    expect(describeBand('orange', 'multiplier')).toBe('×1k');
    expect(describeBand('white', 'multiplier')).toBe('×1G');
    expect(describeBand('red', 'multiplier')).toBe('×100');
    expect(describeBand('pink', 'multiplier')).toBe('×0.001');
    expect(describeBand('green', 'tolerance')).toBe('±0.5 %');
    expect(describeBand('brown', 'tcr')).toBe('100 ppm/K');
  });

  it('writes resistances as they are marked', () => {
    expect(formatOhms(0.47)).toBe('0.47 Ω');
    expect(formatOhms(4700)).toBe('4.7 kΩ');
    expect(formatOhms(2.2e6)).toBe('2.2 MΩ');
  });
});

describe('number input and output', () => {
  it.each([
    ['1500', 1500],
    ['1,500', 1500],
    ['1,500.5', 1500.5],
    ['1.5', 1.5],
    ['1,5', 1.5],
    ['0,125', 0.125],
    ['.5', 0.5],
    ['2e3', 2000],
    [' 12 ', 12],
  ])('reads %j', (text, value) => {
    expect(parseCalculatorNumber(text)).toBe(value);
  });

  it.each(['', 'abc', '1.2.3', '4.7k', '-5', '1,50,0'])('refuses %j without prefixes', (text) => {
    expect(parseCalculatorNumber(text)).toBeNull();
  });

  it.each([
    ['4.7k', 4700],
    ['4k7', 4700],
    ['4K7', 4700],
    ['2.2M', 2200000],
    ['470R', 470],
    ['0R47', 0.47],
    ['R47', 0.47],
    ['470m', 0.47],
    ['10 kΩ', 10000],
    ['10 k\u2126', 10000],
    ['1 kohm', 1000],
    ['2.2 µ', 2.2e-6],
    ['2.2u', 2.2e-6],
    ['330', 330],
  ])('reads %j with prefixes', (text, value) => {
    expect(parseCalculatorNumber(text, { allowPrefix: true, unit: 'Ω' })).toBeCloseTo(value, 9);
  });

  it('strips only the field\'s own unit', () => {
    expect(parseCalculatorNumber('12 V', { unit: 'V' })).toBe(12);
    expect(parseCalculatorNumber('5 mA', { allowPrefix: true, unit: 'A' })).toBe(0.005);
    expect(parseCalculatorNumber('5 Ω', { unit: 'V' })).toBeNull();
  });

  it('writes values with the prefix an engineer would use', () => {
    expect(formatWithPrefix(4700, 'Ω')).toBe('4.7 kΩ');
    expect(formatWithPrefix(16.9775, 'A')).toBe('16.98 A');
    expect(formatWithPrefix(0.0125, 'A')).toBe('12.5 mA');
    expect(formatWithPrefix(999.96, 'V')).toBe('1 kV');
    expect(formatWithPrefix(0.47, 'Ω', { prefixes: ['', 'k', 'M', 'G'] })).toBe('0.47 Ω');
    expect(formatWithPrefix(2.5e9, 'Ω', { prefixes: ['', 'k', 'M'] })).toBe('2,500 MΩ');
    expect(formatWithPrefix(0, 'W')).toBe('0 W');
  });
});

describe('calculator registry', () => {
  it('has unique slugs and paths, and links from real categories', () => {
    expect(new Set(CALCULATORS.map((calculator) => calculator.slug)).size).toBe(CALCULATORS.length);
    for (const calculator of CALCULATORS) {
      expect(calculator.path).toBe(`/calculators/${calculator.slug}`);
      for (const category of calculator.categories) expect(unitData[category]).toBeDefined();
    }
    expect(getCalculatorsForCategory('Resistance').map((calculator) => calculator.slug)).toContain('resistor-color-code');
  });

  it('has a page for every calculator', () => {
    for (const calculator of CALCULATORS) {
      expect(existsSync(join(process.cwd(), 'src/app/[locale]', calculator.path, 'page.tsx')), calculator.path).toBe(true);
    }
  });
});
