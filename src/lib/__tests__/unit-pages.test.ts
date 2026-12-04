import { describe, expect, it } from 'vitest';

import sitemap from '@/app/sitemap';
import { listAllConversionPairs } from '@/lib/conversion-pairs';
import { convertNumericValue } from '@/lib/conversion-math';
import { unitData } from '@/lib/unit-data';
import { getDefaultTargetUnit } from '@/lib/conversion-query-parser';
import {
  UNITS_PATH,
  formatDefinitionNumber,
  getUnitDefaultTarget,
  getUnitDefinition,
  getUnitPagePath,
  listUnitPages,
  resolveUnitPage,
} from '@/lib/unit-pages';
import type { FxRatesResponse } from '@/lib/fx';
import type { UnitCategory } from '@/types';

// /units (all units A–Z) and the per-unit pages /units/<category>/<unit>.

const pages = listUnitPages();
const unitOf = (category: UnitCategory, symbol: string) => {
  const unit = unitData[category].units.find((candidate) => candidate.symbol === symbol);
  if (!unit) throw new Error(`${category} has no ${symbol}`);
  return unit;
};
const definitionText = (category: UnitCategory, symbol: string) => getUnitDefinition(category, unitOf(category, symbol)).text;

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
// "1,609.344" -> 1609.344, "1.602176634 × 10⁻¹⁹" -> 1.602176634e-19, "10¹²" -> 1e12
const parseDefinitionNumber = (text: string): number => {
  const power = text.match(/^(?:(.+) × )?10(⁻?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/);
  if (!power) return Number(text.replace(/,/g, ''));
  const exponent = Number([...power[3]].map((char) => SUPERSCRIPTS.indexOf(char)).join('')) * (power[2] ? -1 : 1);
  return Number(power[1] ?? 1) * 10 ** exponent;
};

describe('unit pages', () => {
  it('has a page for every unit except SI prefixes, each with its own URL-safe path', () => {
    // Bitcoin's currencies are Currency's units, with their pages there.
    const expected = (Object.keys(unitData) as UnitCategory[])
      .filter((category) => category !== 'SI Prefixes')
      .reduce((sum, category) => sum + unitData[category].units.filter((unit) => unit.unitType !== 'currency').length, 0);
    expect(pages.length).toBe(expected);
    expect(new Set(pages.map((page) => page.path)).size).toBe(pages.length);
    pages.forEach((page) => expect(page.path, page.unit.symbol).toMatch(/^\/units\/[a-z-]+\/[A-Za-z0-9()\-]+$/));
    expect(getUnitPagePath('Mass', 'kg')).toBe('/units/mass/kg');
    expect(getUnitPagePath('Temperature', '°C')).toBe('/units/temperature/degC');
    expect(getUnitPagePath('Fuel Economy', 'MPG (US)')).toBe('/units/fuel-economy/MPG-(US)');
    expect(getUnitPagePath('Torque', 'N·m')).toBe('/units/torque/N-m');
  });

  it('resolves every canonical path to its unit', () => {
    const problems = pages.filter(({ categorySlug, unitSlug, unit, path }) => {
      const resolved = resolveUnitPage(categorySlug, unitSlug);
      return !resolved || !resolved.isCanonical || resolved.unit.symbol !== unit.symbol || resolved.canonicalPath !== path;
    });
    expect(problems.map((page) => page.path)).toEqual([]);
  });

  it('resolves other spellings to the canonical page (the [...slug] route 308s them there)', () => {
    const cases: Array<[string, string, string]> = [
      ['mass', 'KG', '/units/mass/kg'],
      ['Mass', 'kg', '/units/mass/kg'],
      ['temperature', 'degc', '/units/temperature/degC'],
      ['temperature', '%C2%B0C', '/units/temperature/degC'],
      ['length', '%C2%B5m', '/units/length/um'],
      ['fuel-economy', 'mpg-(us)', '/units/fuel-economy/MPG-(US)'],
      // mW and MW share "mw", which goes to MW as in pair URLs (kw-to-mw -> kW-to-MW).
      ['power', 'mw', '/units/power/MW'],
      ['power', 'mW', '/units/power/mW'],
    ];
    cases.forEach(([categorySlug, unitSlug, path]) => {
      const resolved = resolveUnitPage(categorySlug, unitSlug);
      expect(resolved?.canonicalPath, `${categorySlug}/${unitSlug}`).toBe(path);
    });
    expect(resolveUnitPage('mass', 'KG')?.isCanonical).toBe(false);
    [['mass', 'furlong'], ['si-prefixes', 'k'], ['standards', 'k'], ['mass', '%E0%A4%A']].forEach(([categorySlug, unitSlug]) =>
      expect(resolveUnitPage(categorySlug, unitSlug), `${categorySlug}/${unitSlug}`).toBeNull(),
    );
  });

  it('gives every unit a default conversion that has a pair page: the popular pair first, else the finder default', () => {
    const pairPages = new Set(listAllConversionPairs().map((pair) => `${pair.category}:${pair.fromSymbol}:${pair.toSymbol}`));
    const missing = pages
      .map(({ category, unit }) => `${category}:${unit.symbol}:${getUnitDefaultTarget(category, unit.symbol).symbol}`)
      .filter((key) => !pairPages.has(key));
    expect(missing).toEqual([]);
    const target = (category: UnitCategory, symbol: string) => getUnitDefaultTarget(category, symbol).symbol;
    // The popular pair wins where it differs from the finder ("30 mpg" -> L/100km, "5 J" -> kJ).
    expect(target('Fuel Economy', 'MPG (US)')).toBe('km/L');
    expect(target('Energy', 'J')).toBe('cal');
    expect(target('Length', 'ft')).toBe('m'); // finder default
    expect(target('Fuel Economy', 'MPG (UK)')).toBe('L/100km'); // finder default
    expect(target('Currency', 'EUR')).toBe('USD');
  });

  it("keeps the finder's default target inside the unit's own category, for every unit", () => {
    // UNIT_SPECIFIC_TARGETS is keyed by symbol alone; h, d and a are also SI prefixes.
    const problems: string[] = [];
    (Object.keys(unitData) as UnitCategory[]).forEach((category) => {
      const symbols = unitData[category].units.map((unit) => unit.symbol);
      symbols.forEach((symbol) => {
        const target = getDefaultTargetUnit(category, symbol);
        if (target === symbol || !symbols.includes(target)) problems.push(`${category}: ${symbol} -> ${target}`);
      });
    });
    expect(problems).toEqual([]);
    // The time units' targets don't leak into SI prefixes of the same symbol (atto, deci, hecto).
    expect(['a', 'd', 'h'].map((symbol) => getDefaultTargetUnit('SI Prefixes', symbol))).toEqual(['y', 'y', 'y']);
  });

  it.each<[UnitCategory, string, string]>([
    ['Length', 'ft', '1 ft = 0.3048 m'],
    ['Length', 'mi', '1 mi = 1,609.344 m'],
    ['Length', 'nm', '1 nm = 10⁻⁹ m'],
    ['Mass', 'lb', '1 lb = 0.45359237 kg'],
    ['Area', 'ft²', '1 ft² = 0.09290304 m²'],
    ['Volume', 'fl oz', '1 fl oz = 0.0295735295625 L'],
    ['Energy', 'eV', '1 eV = 1.602176634 × 10⁻¹⁹ J'],
    ['Force', 'lbf', '1 lbf = 4.4482216152605 N'],
    ['Speed', 'km/h', '1 km/h ≈ 0.2777777778 m/s'],
    ['Data Storage', 'TB', '1 TB = 10¹² B'],
    ['Data Storage', 'TiB', '1 TiB = 1.099511627776 × 10¹² B'],
    ['Bitcoin', 'sat', '1 sat = 10⁻⁸ BTC'],
    ['Temperature', '°F', '°C = (°F - 32) × 5/9'],
    ['Temperature', 'K', '°C = K - 273.15'],
    // Consumption against distance per fuel: a formula. EV units are defined in kWh/100km.
    ['Fuel Economy', 'L/100km', 'km/L = 100 ÷ (L/100km)'],
    ['Fuel Economy', 'MPG (US)', '1 MPG (US) ≈ 0.4251437074 km/L'],
    ['Fuel Economy', 'km/kWh', 'kWh/100km = 100 ÷ (km/kWh)'],
    ['Fuel Economy', 'Wh/km', '1 Wh/km = 0.1 kWh/100km'],
    ['Fuel Economy', 'kWh/100mi', '1 kWh/100mi ≈ 0.6213711922 kWh/100km'],
  ])('%s %s: %s', (category, symbol, expected) => {
    expect(definitionText(category, symbol)).toBe(expected);
  });

  it('marks the reference units', () => {
    const references = pages
      .filter(({ category, unit }) => getUnitDefinition(category, unit).isReference)
      .map(({ unit }) => unit.symbol);
    expect(references).toEqual([
      'm', 'kg', '°C', 's', 'Pa', 'm²', 'L', 'J', 'm/s', 'W', 'N', 'N·m', 'kg/m³', 'km/L', 'kWh/100km', 'B', 'bps', 'EUR', 'BTC',
      'rad', 'm/s²', 'rad/s', 'Hz', 'm³/s', 'kg/s', 'lx', '%', 'mm',
      'Pa·s', 'm²/s', 'ΔK', 'W/m²', 'W/(m·K)', 'W/(m²·K)', 'm²·K/W', 'J/(kg·K)', 'J/kg', 'J/m³', 'kg/m', 'kg/m²',
      'A', 'V', 'Ω', 'C', 'F', 'H', 'S', 'S/m', 'T', 'A/m', 'Wb', 'cd/m²',
      'Bq', 'Gy', 'Sv', 'C/kg', 'Sv/h', 'mol', 'mol/m³', 'g/L',
    ]);
    expect(getUnitDefinition('Fuel Economy', unitOf('Fuel Economy', 'kWh/100km')).note).toBe('Reference unit for electric vehicles');
  });

  it('shows the ECB rate for a currency, and nothing without rates', () => {
    const fx: FxRatesResponse = { base: 'EUR', date: '2026-11-27', rates: { USD: 1.25 } as FxRatesResponse['rates'] };
    const usd = getUnitDefinition('Currency', unitOf('Currency', 'USD'), fx);
    expect(usd.text).toBe('1 USD = 0.8 EUR');
    expect(usd.note).toBe('ECB reference rate, November 27, 2026');
    expect(getUnitDefinition('Currency', unitOf('Currency', 'USD'))).toMatchObject({ text: null, note: null });
  });

  it('defines every other unit with a number that matches its conversion', () => {
    const problems: string[] = [];
    for (const { category, unit } of pages) {
      if (category === 'Currency') continue;
      const definition = getUnitDefinition(category, unit);
      if (definition.isReference) continue;
      if (!definition.text) {
        problems.push(`${unit.symbol}: no definition`);
        continue;
      }
      // "1 <unit> = <number> <reference unit>", "≈" when rounded
      const factor = definition.text.match(/^1 .+? ([=≈]) (.+) (\S+)$/);
      if (!factor) continue; // a formula
      const expected = convertNumericValue(category, unit.symbol, factor[3], 1)!;
      const shown = parseDefinitionNumber(factor[2]);
      const tolerance = factor[1] === '≈' ? 1e-9 : 1e-13;
      if (Math.abs(shown - expected) > tolerance * Math.abs(expected)) problems.push(`${definition.text} (expected ${expected})`);
    }
    expect(problems).toEqual([]);
  });

  it('formats definition numbers in full, without binary noise', () => {
    expect(formatDefinitionNumber(0.3048 * 0.3048)).toEqual({ text: '0.09290304', approximate: false });
    expect(formatDefinitionNumber(1 / 3)).toEqual({ text: '0.3333333333', approximate: true });
    expect(formatDefinitionNumber(31_557_600)).toEqual({ text: '31,557,600', approximate: false });
    expect(formatDefinitionNumber(1e-5)).toEqual({ text: '10⁻⁵', approximate: false });
  });

  it('lists /units and every unit page in the sitemap', () => {
    const urls = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
    expect(urls.has(UNITS_PATH)).toBe(true);
    expect(pages.filter((page) => !urls.has(page.path)).map((page) => page.path)).toEqual([]);
  });
});
