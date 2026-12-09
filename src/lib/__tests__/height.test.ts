import { describe, expect, it } from 'vitest';

import { expectAnswer } from '@/lib/calculators/electrical';
import {
  CM_HEIGHTS,
  CM_PER_IN,
  FEET_HEIGHTS,
  HEIGHT_PAGES,
  HEIGHT_PATH,
  US_ADULT_HEIGHTS,
  cmFromFeetInches,
  cmHeightPage,
  compareHeight,
  feetHeightPage,
  feetHeightSlug,
  feetInchesFromCm,
  formatFeetInches,
  getHeightPage,
  height,
  typedHeight,
} from '@/lib/calculators/height';
import { unitData } from '@/lib/unit-data';

const factor = (symbol: string) => unitData.Length.units.find((unit) => unit.symbol === symbol)!.factor;

describe('height: conversions', () => {
  it('uses the inch and foot of unit-data', () => {
    expect(CM_PER_IN / 100).toBeCloseTo(factor('in'), 15);
    expect((12 * CM_PER_IN) / 100).toBeCloseTo(factor('ft'), 15);
  });

  it('converts feet and inches to cm', () => {
    expect(cmFromFeetInches(5, 9)).toBeCloseTo(175.26, 10);
    expect(cmFromFeetInches(6, 0)).toBeCloseTo(182.88, 10);
    expect(cmFromFeetInches(4, 6)).toBeCloseTo(137.16, 10);
  });

  it('converts cm to feet and inches, carrying a rounded 12 inches into the feet', () => {
    const tall = feetInchesFromCm(180);
    expect(tall.feet).toBe(5);
    expect(tall.inches).toBeCloseTo(180 / 2.54 - 60, 10);
    expect(tall.rounded).toEqual({ feet: 5, inches: 11 });
    // 182.88 cm is exactly 72 inches, not 5 ft 11.999…
    expect(feetInchesFromCm(182.88)).toMatchObject({ feet: 6, rounded: { feet: 6, inches: 0 } });
    expect(feetInchesFromCm(182.88).inches).toBeCloseTo(0, 9);
    // 5 ft 11.6 in rounds to 6 ft.
    expect(feetInchesFromCm(cmFromFeetInches(5, 11.6)).rounded).toEqual({ feet: 6, inches: 0 });
  });

  it('formats heights', () => {
    expect(formatFeetInches(5, 6)).toBe('5′\u00a06″');
    expect(formatFeetInches(6, 0)).toBe('6′');
    expect(formatFeetInches(5, 10.866)).toBe('5′\u00a010.9″');
    expect(formatFeetInches(5, 11.96)).toBe('6′');
    expect(typedHeight(5, 6)).toBe(`5'6"`);
    expect(typedHeight(5, 11.97)).toBe(`6'`);
  });

  it('refuses no height or a negative one', () => {
    expect(height({ feet: null, inches: null }).ok).toBe(false);
    expect(height({ feet: 0, inches: 0 }).ok).toBe(false);
    expect(height({ feet: -5, inches: 6 }).ok).toBe(false);
    expect(height({ cm: 0 }).ok).toBe(false);
    expect(height({ cm: Number.NaN }).ok).toBe(false);
    expect(expectAnswer(height({ feet: 5, inches: null })).cm).toBeCloseTo(152.4, 10);
    expect(expectAnswer(height({ feet: null, inches: 70 })).cm).toBeCloseTo(177.8, 10);
  });
});

describe('height: compared with US adults', () => {
  it('reads the published percentiles exactly', () => {
    for (const group of ['men', 'women'] as const) {
      for (const [percentile, cm] of US_ADULT_HEIGHTS[group].percentiles) {
        expect(compareHeight(cm, group)).toEqual({ taller: true, percent: percentile });
      }
    }
  });

  it('interpolates in a straight line between them', () => {
    // A quarter of the way from the men's 50th (175.2) to the 75th (180.1).
    expect(compareHeight(175.2 + (180.1 - 175.2) / 4, 'men')).toEqual({ taller: true, percent: 56 });
    expect(compareHeight(165, 'women')).toEqual({ taller: true, percent: Math.round(50 + ((165 - 161.2) / (166.1 - 161.2)) * 25) });
  });

  it('says no more than 95 % outside the table', () => {
    expect(compareHeight(150, 'men')).toEqual({ taller: false, percent: 95 });
    expect(compareHeight(200, 'men')).toEqual({ taller: true, percent: 95 });
    expect(compareHeight(140, 'women')).toEqual({ taller: false, percent: 95 });
  });
});

describe('height: pages', () => {
  it('covers 4 ft 6 in to 7 ft and 140 to 215 cm', () => {
    expect(FEET_HEIGHTS).toHaveLength(31);
    expect(FEET_HEIGHTS[0]).toEqual({ feet: 4, inches: 6 });
    expect(FEET_HEIGHTS.at(-1)).toEqual({ feet: 7, inches: 0 });
    expect(CM_HEIGHTS).toHaveLength(76);
    expect(HEIGHT_PAGES).toHaveLength(31 + 76);
  });

  it('has unique, URL-safe slugs that resolve', () => {
    expect(new Set(HEIGHT_PAGES.map((page) => page.slug)).size).toBe(HEIGHT_PAGES.length);
    for (const page of HEIGHT_PAGES) {
      expect(page.slug).toMatch(/^[a-z0-9-]+$/);
      expect(page.path).toBe(`${HEIGHT_PATH}/${page.slug}`);
      expect(getHeightPage(page.slug)).toBe(page);
    }
  });

  it('names the slugs as people search', () => {
    expect(feetHeightSlug(5, 6)).toBe('5-feet-6-inches-in-cm');
    expect(feetHeightSlug(5, 1)).toBe('5-feet-1-inch-in-cm');
    expect(feetHeightSlug(6, 0)).toBe('6-feet-in-cm');
    expect(cmHeightPage(180)?.slug).toBe('180-cm-in-feet');
    expect(feetHeightPage(66)?.slug).toBe('5-feet-6-inches-in-cm');
    expect(feetHeightPage(53)).toBeUndefined();
    expect(cmHeightPage(139)).toBeUndefined();
  });
});
