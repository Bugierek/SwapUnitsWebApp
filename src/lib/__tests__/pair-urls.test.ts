import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  buildConversionPairUrl,
  getPairOwnerCategory,
  listAllConversionPairs,
  resolveConversionPairPage,
} from '@/lib/conversion-pairs';
import { HOME_POPULAR_PAIRS } from '@/lib/popular-pairs';
import { unitData } from '@/lib/unit-data';
import type { UnitCategory } from '@/types';

// Every pair URL that existed when this fixture was written (all of them are in the sitemap and
// indexed). Pair URLs are built from unit symbols, so renaming a symbol or changing the slug rules
// silently breaks them. New units may add URLs; none of these may disappear. To add the new ones
// to the fixture, regenerate it from listAllConversionPairs().
const KNOWN_URLS = readFileSync(fileURLToPath(new URL('./fixtures/pair-urls.txt', import.meta.url)), 'utf8')
  .split('\n')
  .filter(Boolean);

const currentPairs = listAllConversionPairs();
const currentUrls = new Set(currentPairs.map((pair) => `/conversions/${pair.categorySlug}/${pair.pairSlug}`));

describe('pair page URLs', () => {
  it('keeps every previously published pair URL', () => {
    expect(KNOWN_URLS.length).toBeGreaterThan(2000);
    expect(KNOWN_URLS.filter((url) => !currentUrls.has(url))).toEqual([]);
  });

  it('resolves every canonical slug to itself and to the units it was built from', () => {
    const problems: string[] = [];
    for (const pair of currentPairs) {
      const resolved = resolveConversionPairPage(pair.categorySlug, pair.pairSlug);
      if (
        !resolved ||
        !resolved.isCanonical ||
        resolved.fromUnit.symbol !== pair.fromSymbol ||
        resolved.toUnit.symbol !== pair.toSymbol
      ) {
        problems.push(`${pair.categorySlug}/${pair.pairSlug}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('resolves lowercase variants to the same canonical page (the [...slug] route 308s them there)', () => {
    // Two pages whose slugs differ only in case (kW-to-MW and kW-to-mW) share one lowercase
    // variant; it keeps going to the page that existed first (see conversion-pairs.ts).
    const lowerCount = new Map<string, number>();
    for (const pair of currentPairs) {
      const key = `${pair.categorySlug}/${pair.pairSlug.toLowerCase()}`;
      lowerCount.set(key, (lowerCount.get(key) ?? 0) + 1);
    }
    const knownUrls = new Set(KNOWN_URLS);
    const problems: string[] = [];
    for (const pair of currentPairs) {
      const lower = pair.pairSlug.toLowerCase();
      if (lower === pair.pairSlug) continue;
      const resolved = resolveConversionPairPage(pair.categorySlug, lower);
      if ((lowerCount.get(`${pair.categorySlug}/${lower}`) ?? 0) > 1) {
        // "mw-to-mw" (MW-to-mW or mW-to-MW) reads as MW to MW, a same-unit pair with no page: 404.
        const sameUnit = resolved !== null && resolved.fromUnit.symbol === resolved.toUnit.symbol;
        const target = resolved ? `/conversions/${pair.categorySlug}/${resolved.canonicalSlug}` : null;
        if (target !== null && !sameUnit && !knownUrls.has(target)) problems.push(`${pair.categorySlug}/${lower} (ambiguous)`);
        continue;
      }
      if (!resolved || resolved.isCanonical || resolved.canonicalSlug !== pair.pairSlug) {
        problems.push(`${pair.categorySlug}/${lower}`);
      }
    }
    expect(problems).toEqual([]);
    // The lowercase variant of an existing megawatt page still goes there, not to milliwatts.
    expect(resolveConversionPairPage('power-conversion', 'kw-to-mw')?.canonicalSlug).toBe('kW-to-MW');
    expect(resolveConversionPairPage('power-conversion', 'kW-to-mW')?.canonicalSlug).toBe('kW-to-mW');
    // A lowercase m in a mis-cased slug is milli, as in the finder: mV, not MV; mΩ, not MΩ.
    expect(resolveConversionPairPage('voltage-conversion', 'mv-to-v')?.canonicalSlug).toBe('mV-to-V');
    expect(resolveConversionPairPage('resistance-conversion', 'MOHM-TO-OHM')?.canonicalSlug).toBe('mohm-to-ohm');
    expect(resolveConversionPairPage('resistance-conversion', 'Mohm-to-ohm')?.canonicalSlug).toBe('Mohm-to-ohm');
  });

  it('has no pair pages for same-unit pairs or SI prefixes', () => {
    expect(currentPairs.filter((pair) => pair.fromSymbol === pair.toSymbol)).toEqual([]);
    expect(resolveConversionPairPage('standards/nist-si-tenfold', 'k-to-M')).toBeNull();
  });
});

describe('pairs a later category repeats', () => {
  it('are exactly Typography\'s mm, cm and in pairs, which are Length\'s, and Bitcoin\'s pairs of two currencies, which are Currency\'s', () => {
    const repeated: string[] = [];
    (Object.keys(unitData) as UnitCategory[]).forEach((category) => {
      const symbols = unitData[category].units.map((unit) => unit.symbol);
      symbols.forEach((from) =>
        symbols.forEach((to) => {
          const owner = getPairOwnerCategory(category, from, to);
          if (from !== to && owner !== category) repeated.push(`${category} ${from}-to-${to} -> ${owner}`);
        }),
      );
    });
    const currencies = unitData.Currency.units.map((unit) => unit.symbol);
    expect(repeated.sort()).toEqual(
      [
        ...['mm-to-cm', 'mm-to-in', 'cm-to-mm', 'cm-to-in', 'in-to-mm', 'in-to-cm'].map((pair) => `Typography ${pair} -> Length`),
        ...currencies.flatMap((from) => currencies.filter((to) => to !== from).map((to) => `Bitcoin ${from}-to-${to} -> Currency`)),
      ].sort(),
    );
  });

  it('get no page of their own, redirect to the earlier category and are linked there', () => {
    expect(currentPairs.some((pair) => pair.categorySlug === 'typography-conversion' && pair.pairSlug === 'cm-to-in')).toBe(false);
    expect(resolveConversionPairPage('typography-conversion', 'cm-to-in')).toMatchObject({
      category: 'Length',
      isCanonical: false,
      canonicalPath: '/conversions/length-conversion/cm-to-in',
    });
    expect(buildConversionPairUrl('Typography', 'cm', 'in')).toBe('/conversions/length-conversion/cm-to-in');
    // Typography's own pairs stay Typography pages.
    expect(buildConversionPairUrl('Typography', 'px', 'pt')).toBe('/conversions/typography-conversion/px-to-pt');
    expect(resolveConversionPairPage('typography-conversion', 'pt-to-mm')).toMatchObject({ category: 'Typography', isCanonical: true });
  });
});

describe('homepage popular conversions', () => {
  it('link pre-built pair pages in their own category, each once', () => {
    const urls = HOME_POPULAR_PAIRS.map(({ category, from, to }) => buildConversionPairUrl(category, from, to));
    expect(urls.filter((url) => !currentUrls.has(url))).toEqual([]);
    expect(HOME_POPULAR_PAIRS.filter(({ category, from, to }) => getPairOwnerCategory(category, from, to) !== category)).toEqual([]);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
