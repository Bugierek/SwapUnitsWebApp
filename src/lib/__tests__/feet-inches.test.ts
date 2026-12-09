import { describe, expect, it } from 'vitest';

import { describeCompoundAmount, parseConversionQuery, rewriteTypedShorthand } from '@/lib/conversion-query-parser';
import { convertNumericValue } from '@/lib/conversion-math';
import { feetInchesReading, roundFeetInches, splitInches } from '@/lib/feet-inches';
import { getFinderAnswer } from '@/lib/finder-answer';
import { normalizeFinderInput } from '@/lib/finder-suggestions';

describe('feet and inches: the reading', () => {
  it('shows a length in ft or in as feet and inches', () => {
    expect(feetInchesReading('Length', 'in', convertNumericValue('Length', 'cm', 'in', 190)!)).toBe('6 ft 2.8 in');
    expect(feetInchesReading('Length', 'ft', convertNumericValue('Length', 'm', 'ft', 1.9)!)).toBe('6 ft 2.8 in');
    expect(feetInchesReading('Length', 'in', 74)).toBe('6 ft 2 in');
    expect(feetInchesReading('Length', 'in', 72)).toBe('6 ft');
    expect(feetInchesReading('Length', 'ft', 12.5)).toBe('12 ft 6 in');
  });

  it('carries a rounded 12 inches into the feet', () => {
    expect(roundFeetInches(5, 11.96)).toEqual({ feet: 6, inches: 0 });
    expect(feetInchesReading('Length', 'in', 71.97)).toBe('6 ft');
    // 182.88 cm is exactly 72 inches, not 5 ft 11.999…
    expect(splitInches(182.88 / 2.54)).toEqual({ feet: 6, inches: 0 });
    expect(feetInchesReading('Length', 'in', convertNumericValue('Length', 'cm', 'in', 182.88)!)).toBe('6 ft');
  });

  it('stays out of the way elsewhere', () => {
    // Below a foot, above 1,000 ft, whole feet in a feet result, other units and categories.
    expect(feetInchesReading('Length', 'in', 11.9)).toBeNull();
    expect(feetInchesReading('Length', 'ft', 1000)).toBeNull();
    expect(feetInchesReading('Length', 'ft', 6)).toBeNull();
    expect(feetInchesReading('Length', 'm', 1.9)).toBeNull();
    expect(feetInchesReading('Typography', 'in', 20)).toBeNull();
    expect(feetInchesReading('Length', 'in', Number.NaN)).toBeNull();
    expect(feetInchesReading('Length', 'in', -74)).toBeNull();
  });
});

describe('feet and inches: the finder', () => {
  it('reads a value and a lone "in" or inch mark as inches', () => {
    for (const query of ['74 in', '74in', '74"', '74 IN', '74 ″', '74”']) {
      // The shared step, so the parser, the answer card, Enter and the dropdown all read inches.
      expect(rewriteTypedShorthand(query), query).toBe('74 inch');
      expect(normalizeFinderInput(query), query).toBe('74 inch');
      expect(parseConversionQuery(query), query).toMatchObject({ fromUnit: 'in', value: 74 });
      expect(getFinderAnswer(query), query).toMatchObject({ fromUnit: 'in', toUnit: 'cm', value: 74 });
    }
    // "in" is still the connector everywhere else.
    expect(rewriteTypedShorthand('in')).toBe('in');
    expect(rewriteTypedShorthand('5 kg in lb')).toBe('5 kg in lb');
    expect(parseConversionQuery('5 kg in lb')).toMatchObject({ fromUnit: 'kg', toUnit: 'lb' });
    expect(parseConversionQuery('5 in to cm')).toMatchObject({ fromUnit: 'in', toUnit: 'cm', value: 5 });
  });

  it('keeps a compound amount as typed', () => {
    expect(describeCompoundAmount('5ft7in')).toBe('5 ft 7 in');
    expect(describeCompoundAmount(`6' 2"`)).toBe('6 ft 2 in');
    expect(describeCompoundAmount('1 h 32 min')).toBe('1 h 32 min');
    expect(describeCompoundAmount('6 lb 3 oz to kg')).toBe('6 lb 3 oz');
    expect(describeCompoundAmount('5 kg')).toBeNull();
    expect(getFinderAnswer('5 ft 7 in')).toMatchObject({ compoundAmount: '5 ft 7 in', fromUnit: 'ft' });
    expect(getFinderAnswer('5 kg')?.compoundAmount).toBeNull();
  });
});

describe('feet and inches: the answer card', () => {
  it('carries the readings', () => {
    expect(getFinderAnswer('190cm')).toMatchObject({ fromReading: null, toReading: '6 ft 2.8 in' });
    expect(getFinderAnswer('74 in')).toMatchObject({ fromReading: '6 ft 2 in', toReading: null });
    // Beside a compound amount, which already reads as feet and inches, there is none.
    expect(getFinderAnswer('5 ft 7 in')?.fromReading).toBeNull();
    expect(getFinderAnswer('5 kg')).toMatchObject({ fromReading: null, toReading: null });
  });
});
