// The unit pages: /units (every unit A–Z) and /units/<category>/<unit> (one unit, its definition and
// its value in every other unit of the category). Slugs, the default conversion and the definition
// shown for each unit live here so the index, the unit pages, the sitemap and the tests agree.
import type { Unit, UnitCategory } from '@/types';
import { allPresets, categoryDisplayOrder, isEvFuelEconomyUnit, unitData } from '@/lib/unit-data';
import { getCategorySlug } from '@/lib/category-info';
import {
  matchUnitFromSlugPart,
  normalizeUnitForSlug,
  safeDecodeURIComponent,
} from '@/lib/conversion-pairs';
import { getDefaultTargetUnit } from '@/lib/conversion-query-parser';
import {
  buildConversionFormula,
  formatFormulaNumber,
  formatFxDateLabel,
  getConversionRelation,
  type FxContext,
} from '@/lib/conversion-formula';
import { convertNumericValue } from '@/lib/conversion-math';

export const UNITS_PATH = '/units';

/** "length", "fuel-economy", "currency": the category page's slug without "-conversion". */
export const getUnitCategorySlug = (category: UnitCategory): string =>
  getCategorySlug(category).replace(/-conversion$/, '');

/** "kg", "degC", "MPG-(US)": the same slug a pair URL uses for the unit. */
export const getUnitSlug = (symbol: string): string => normalizeUnitForSlug(symbol);

export const getUnitPagePath = (category: UnitCategory, symbol: string): string =>
  `${UNITS_PATH}/${getUnitCategorySlug(category)}/${getUnitSlug(symbol)}`;

export type UnitPageEntry = {
  category: UnitCategory;
  unit: Unit;
  categorySlug: string;
  unitSlug: string;
  path: string;
};

/** Every unit with a page: all categories except SI Prefixes (prefixes, not units), in display order. */
export function listUnitPages(): UnitPageEntry[] {
  return categoryDisplayOrder
    .filter((category) => category !== 'SI Prefixes')
    .flatMap((category) =>
      unitData[category].units.map((unit) => ({
        category,
        unit,
        categorySlug: getUnitCategorySlug(category),
        unitSlug: getUnitSlug(unit.symbol),
        path: getUnitPagePath(category, unit.symbol),
      })),
    );
}

export type ResolvedUnitPage = {
  category: UnitCategory;
  unit: Unit;
  canonicalPath: string;
  /** True when the requested slugs (after URL-decoding) are already the canonical ones. */
  isCanonical: boolean;
};

/**
 * The unit a requested URL names, read like pair slugs: exact first, then other capitalisations,
 * URL-encoded or raw symbols ("Mass/KG", "temperature/%C2%B0C"). mW and MW share the lowercase
 * "mw", which goes to MW as it does in pair URLs. Null for unknown categories and units.
 */
export function resolveUnitPage(categorySlug: string, unitSlug: string): ResolvedUnitPage | null {
  const decodedCategory = safeDecodeURIComponent(categorySlug);
  const decodedUnit = safeDecodeURIComponent(unitSlug);
  if (decodedCategory === null || decodedUnit === null) return null;

  const category = categoryDisplayOrder.find(
    (candidate) =>
      candidate !== 'SI Prefixes' && getUnitCategorySlug(candidate) === decodedCategory.toLowerCase(),
  );
  if (!category) return null;
  const unit = matchUnitFromSlugPart(unitData[category].units, decodedUnit);
  if (!unit) return null;

  return {
    category,
    unit,
    canonicalPath: getUnitPagePath(category, unit.symbol),
    isCanonical:
      decodedCategory === getUnitCategorySlug(category) && decodedUnit === getUnitSlug(unit.symbol),
  };
}

/**
 * The unit a unit is usually converted to: its popular pair (the presets) when it has one, else the
 * finder's default target, which is what a value typed with this unit alone converts to.
 */
export function getUnitDefaultTarget(category: UnitCategory, symbol: string): string {
  const preset = allPresets.find((candidate) => candidate.category === category && candidate.fromUnit === symbol);
  return preset?.toUnit ?? getDefaultTargetUnit(category, symbol);
}

/** Other popular pairs the unit is part of, either way round (the presets). */
export function getUnitPresets(category: UnitCategory, symbol: string) {
  return allPresets.filter(
    (preset) => preset.category === category && (preset.fromUnit === symbol || preset.toUnit === symbol),
  );
}

/**
 * The unit every other unit of the category is defined in. Fuel economy has two: km/L for fuel,
 * kWh/100km for electric vehicles (the two only meet through a gasoline-energy equivalence, which
 * is a comparison, not a definition).
 */
export function getReferenceUnit(category: UnitCategory, symbol: string): Unit | undefined {
  const units = unitData[category].units;
  if (category === 'Temperature') return units.find((unit) => unit.symbol === '°C');
  if (category === 'Currency') return units.find((unit) => unit.symbol === 'EUR');
  if (category === 'Fuel Economy' && isEvFuelEconomyUnit(symbol)) {
    return units.find((unit) => unit.symbol === 'kWh/100km');
  }
  return units.find((unit) => unit.factor === 1);
}

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};
const toSuperscript = (text: string): string =>
  text.replace(/[-0-9]/g, (char) => SUPERSCRIPT_DIGITS[char] ?? char);

// A definition shows every digit up to 14 significant ones (0.0295735295625 L, 1,609.344 m). A
// value that needs more is rounded to 10 and marked approximate (lbf is 4.4482216152605 N exactly,
// 14 digits; 1 mi/kWh is 62.137119223733… kWh/100km). Below 10⁻⁴ and from 10⁹, powers of ten.
const DEFINITION_DIGITS = 14;
const APPROXIMATE_DIGITS = 10;

export function formatDefinitionNumber(value: number): { text: string; approximate: boolean } {
  // 15 digits drop the binary noise of computed factors (0.3048² = 0.09290304000000001).
  const precise = Number(value.toPrecision(15));
  const approximate = Number(value.toPrecision(DEFINITION_DIGITS)) !== precise;
  const shown = Number(value.toPrecision(approximate ? APPROXIMATE_DIGITS : DEFINITION_DIGITS));
  const abs = Math.abs(shown);
  if (abs !== 0 && (abs < 1e-4 || abs >= 1e9)) {
    const [coefficient, exponent] = shown.toExponential().split('e');
    const power = `10${toSuperscript(exponent.replace('+', ''))}`;
    return { text: coefficient === '1' ? power : `${coefficient} × ${power}`, approximate };
  }
  return {
    text: new Intl.NumberFormat('en-US', { maximumSignificantDigits: DEFINITION_DIGITS }).format(shown),
    approximate,
  };
}

export type UnitDefinition = {
  /** The unit the definition is in (km/L or kWh/100km for fuel economy). */
  referenceSymbol: string;
  /** This unit is the one the others are defined in. */
  isReference: boolean;
  /** "1 ft = 0.3048 m", "°C = (°F - 32) × 5/9", "km/L = 100 ÷ (L/100km)". Null for the reference unit and for a currency without rates. */
  text: string | null;
  /** The value in `text` is rounded ("≈" instead of "="). */
  approximate: boolean;
  /** "ECB reference rate, November 28, 2026", "Reference unit for electric vehicles". */
  note: string | null;
};

const REFERENCE_NOTES: Partial<Record<string, string>> = {
  'Currency:EUR': 'Base currency of the ECB reference rates',
  'Fuel Economy:km/L': 'Reference unit for fuel',
  'Fuel Economy:kWh/100km': 'Reference unit for electric vehicles',
};

/**
 * How the unit is defined in its category's reference unit: a factor ("1 lb = 0.45359237 kg"), a
 * formula for temperatures and for fuel economy units that run the other way (consumption against
 * distance per fuel), or today's ECB rate for a currency (`fx`; the text is null without it).
 */
export function getUnitDefinition(category: UnitCategory, unit: Unit, fx?: { context: FxContext; date: string } | null): UnitDefinition {
  const reference = getReferenceUnit(category, unit.symbol);
  const referenceSymbol = reference?.symbol ?? unit.symbol;
  const base = { referenceSymbol, approximate: false, note: null };
  if (!reference || reference.symbol === unit.symbol) {
    return { ...base, isReference: true, text: null, note: REFERENCE_NOTES[`${category}:${unit.symbol}`] ?? null };
  }

  if (category === 'Currency') {
    const rate = fx ? convertNumericValue(category, unit.symbol, referenceSymbol, 1, fx.context) : null;
    return {
      ...base,
      isReference: false,
      text: rate === null ? null : `1 ${unit.symbol} = ${formatFormulaNumber(rate)} ${referenceSymbol}`,
      note: fx && rate !== null ? `ECB reference rate, ${formatFxDateLabel(fx.date)}` : null,
    };
  }

  const relation = getConversionRelation(category, unit.symbol, referenceSymbol);
  if (!relation) return { ...base, isReference: false, text: null };

  let approximate = false;
  const formatNumber = (value: number): string => {
    const formatted = formatDefinitionNumber(value);
    approximate ||= formatted.approximate;
    return formatted.text;
  };

  if (relation.kind === 'proportional') {
    const factor = formatNumber(relation.factor);
    return { ...base, isReference: false, approximate, text: `1 ${unit.symbol} ${approximate ? '≈' : '='} ${factor} ${referenceSymbol}` };
  }
  const formula = buildConversionFormula(relation, unit.symbol, referenceSymbol, formatNumber, category);
  return {
    ...base,
    isReference: false,
    approximate,
    text: formula && approximate ? formula.replace(' = ', ' ≈ ') : formula,
  };
}
