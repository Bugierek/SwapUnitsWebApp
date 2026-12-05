// The unit pages: /units (every unit A–Z) and /units/<category>/<unit> (one unit, its definition and
// its value in every other unit of the category). Slugs, the default conversion and the definition
// shown for each unit live here so the index, the unit pages, the sitemap and the tests agree.
import type { Unit, UnitCategory } from '@/types';
import { categoryDisplayOrder, getOwnUnitsForCategory, getPresetsForCategory, isEvFuelEconomyUnit, unitData } from '@/lib/unit-data';
import { getCategorySlug } from '@/lib/category-slugs';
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
} from '@/lib/conversion-formula';
import type { FxRatesResponse } from '@/lib/fx';
import { toSuperscript } from '@/lib/notation-text';
import { unitNameInSentence } from '@/lib/unit-label';
import { msg } from '@/i18n/translate';

export const UNITS_PATH = '/units';

/** Categories with unit pages: all but SI Prefixes (prefixes, not units), in display order. */
export const UNIT_PAGE_CATEGORIES = categoryDisplayOrder.filter((category) => category !== 'SI Prefixes');

/** "length", "fuel-economy", "currency": the category page's slug without "-conversion". */
const getUnitCategorySlug = (category: UnitCategory): string =>
  getCategorySlug(category).replace(/-conversion$/, '');

/** The unit slug is the one pair URLs use ("kg", "degC", "MPG-(US)"). */
export const getUnitPagePath = (category: UnitCategory, symbol: string): string =>
  `${UNITS_PATH}/${getUnitCategorySlug(category)}/${normalizeUnitForSlug(symbol)}`;

/** Every unit with a page, in display order (Bitcoin's currencies are Currency's pages). */
export function listUnitPages() {
  return UNIT_PAGE_CATEGORIES.flatMap((category) =>
    getOwnUnitsForCategory(category).map((unit) => ({
      category,
      unit,
      categorySlug: getUnitCategorySlug(category),
      unitSlug: normalizeUnitForSlug(unit.symbol),
      path: getUnitPagePath(category, unit.symbol),
    })),
  );
}

/**
 * The unit a requested URL names, read like pair slugs: exact first, then other capitalisations,
 * URL-encoded or raw symbols ("Mass/KG", "temperature/%C2%B0C"). mW and MW share the lowercase
 * "mw", which goes to MW as it does in pair URLs. Null for unknown categories and units.
 */
export function resolveUnitPage(categorySlug: string, unitSlug: string) {
  const decodedCategory = safeDecodeURIComponent(categorySlug);
  const decodedUnit = safeDecodeURIComponent(unitSlug);
  if (decodedCategory === null || decodedUnit === null) return null;

  const category = UNIT_PAGE_CATEGORIES.find(
    (candidate) => getUnitCategorySlug(candidate) === decodedCategory.toLowerCase(),
  );
  if (!category) return null;
  const unit = matchUnitFromSlugPart(getOwnUnitsForCategory(category), decodedUnit);
  if (!unit) return null;

  return {
    category,
    unit,
    canonicalPath: getUnitPagePath(category, unit.symbol),
    /** True when the requested slugs (after URL-decoding) are already the canonical ones. */
    isCanonical: decodedCategory === getUnitCategorySlug(category) && decodedUnit === normalizeUnitForSlug(unit.symbol),
  };
}

const findUnit = (category: UnitCategory, symbol: string): Unit | undefined =>
  unitData[category].units.find((unit) => unit.symbol === symbol);

/**
 * The unit a unit is usually converted to: its popular pair (the presets) when it has one, else the
 * finder's default target, which is what a value typed with this unit alone converts to.
 */
export function getUnitDefaultTarget(category: UnitCategory, symbol: string): Unit {
  const preset = getPresetsForCategory(category).find((candidate) => candidate.fromUnit === symbol);
  const targetSymbol = preset?.toUnit ?? getDefaultTargetUnit(category, symbol);
  // The parser only returns units of the category, and presets are checked by unit-data.test.ts.
  return findUnit(category, targetSymbol) ?? unitData[category].units[0];
}

/** "mass unit", "fuel economy unit", "currency": what the category's units are called in a sentence. */
export const unitNoun = (category: UnitCategory): string =>
  category === 'Currency' ? 'currency' : `${unitNameInSentence(unitData[category].name)} unit`;

/**
 * The unit every other unit of the category is defined in: the factor-1 unit, °C for temperature
 * and EUR for currency (all their units carry factor 1). Fuel economy has two: km/L for fuel,
 * kWh/100km for electric vehicles (the two only meet through a gasoline-energy equivalence, which
 * is a comparison, not a definition).
 */
const getReferenceUnit = (category: UnitCategory, symbol: string): Unit => {
  const units = unitData[category].units;
  const referenceSymbol =
    category === 'Temperature' ? '°C'
      : category === 'Currency' ? 'EUR'
        : category === 'Fuel Economy' && isEvFuelEconomyUnit(symbol) ? 'kWh/100km'
          : units.find((unit) => unit.factor === 1)?.symbol;
  return units.find((unit) => unit.symbol === referenceSymbol) ?? units[0];
};

// Reference units whose role is narrower than "the unit every other <category> unit is defined in":
// the note shown with them on /units and the role in their unit page's lead sentence.
const REFERENCE_ROLES: Partial<Record<string, { note: string; role: string; lead: string }>> = {
  EUR: {
    note: msg('Base currency of the ECB reference rates'),
    role: 'the base currency of the ECB reference rates',
    lead: msg('The {unit} ({symbol}) is the base currency of the ECB reference rates'),
  },
  'km/L': {
    note: msg('Reference unit for fuel'),
    role: 'the unit the other liquid-fuel units are defined in',
    lead: msg('The {unit} ({symbol}) is the unit the other liquid-fuel units are defined in'),
  },
  'kWh/100km': {
    note: msg('Reference unit for electric vehicles'),
    role: 'the unit the other electric vehicle units are defined in',
    lead: msg('The {unit} ({symbol}) is the unit the other electric vehicle units are defined in'),
  },
};

// A definition shows every digit up to 14 significant ones (0.0295735295625 L, 1,609.344 m). A
// value that needs more is rounded to 10 and marked approximate (lbf is 4.4482216152605 N exactly,
// 14 digits; 1 mi/kWh is 62.137119223733… kWh/100km). Below 10⁻⁴ and from 10⁹, powers of ten.
const DEFINITION_DIGITS = 14;
const APPROXIMATE_DIGITS = 10;
const DEFINITION_NUMBER_FORMAT = new Intl.NumberFormat('en-US', { maximumSignificantDigits: DEFINITION_DIGITS });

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
  return { text: DEFINITION_NUMBER_FORMAT.format(shown), approximate };
}

export type UnitDefinition = {
  /** This unit is the one the others are defined in. */
  isReference: boolean;
  /** "1 ft = 0.3048 m", "°C = (°F - 32) × 5/9", "km/L = 100 ÷ (L/100km)". Null for the reference unit and for a currency without rates. */
  text: string | null;
  /** "ECB reference rate, November 28, 2026", "Reference unit for electric vehicles". */
  note: string | null;
  /** The date (YYYY-MM-DD) of the ECB rate in a currency's note, so a page can write it in its language. */
  fxDate?: string;
};

/**
 * How the unit is defined in its category's reference unit: a factor ("1 lb = 0.45359237 kg", "≈"
 * when rounded), a formula for temperatures and for fuel economy units that run the other way
 * (consumption against distance per fuel), or today's ECB rate for a currency (`fx`; the text is
 * null without it).
 */
export function getUnitDefinition(category: UnitCategory, unit: Unit, fx?: FxRatesResponse | null): UnitDefinition {
  const reference = getReferenceUnit(category, unit.symbol);
  if (reference.symbol === unit.symbol) {
    return { isReference: true, text: null, note: REFERENCE_ROLES[unit.symbol]?.note ?? null };
  }

  const relation = getConversionRelation(category, unit.symbol, reference.symbol, fx);
  if (relation?.kind === 'currency') {
    return relation.rate === null || !fx
      ? { isReference: false, text: null, note: null }
      : {
          isReference: false,
          text: `1 ${unit.symbol} = ${formatFormulaNumber(relation.rate)} ${reference.symbol}`,
          note: `ECB reference rate, ${formatFxDateLabel(fx.date, 'en-US')}`,
          fxDate: fx.date,
        };
  }

  let approximate = false;
  const formatNumber = (value: number): string => {
    const formatted = formatDefinitionNumber(value);
    approximate ||= formatted.approximate;
    return formatted.text;
  };
  const text =
    relation?.kind === 'proportional'
      ? `1 ${unit.symbol} = ${formatNumber(relation.factor)} ${reference.symbol}`
      : buildConversionFormula(relation, unit.symbol, reference.symbol, formatNumber, category);
  return { isReference: false, text: text && approximate ? text.replace(' = ', ' ≈ ') : text, note: null };
}

/**
 * The unit page's lead sentence: the definition itself, or for a reference unit what it's the
 * reference for ("The kilogram (kg) is the unit every other mass unit is defined in").
 */
export function describeUnitDefinition(category: UnitCategory, unit: Unit, definition: UnitDefinition): string {
  if (definition.text) return definition.text;
  const subject = `The ${unitNameInSentence(unit.name)} (${unit.symbol}) is`;
  if (!definition.isReference) return `${subject} a ${unitNoun(category)}`; // a currency without today's rate
  return `${subject} ${REFERENCE_ROLES[unit.symbol]?.role ?? `the unit every other ${unitNoun(category)} is defined in`}`;
}

/**
 * The lead sentence as a template to translate, with {unit} (the unit's name mid-sentence), {symbol}
 * and {category} (the category's name mid-sentence) as values; null when the lead is the definition
 * itself (`definition.text`). Renders as describeUnitDefinition does in English.
 */
export function getUnitLeadTemplate(category: UnitCategory, unit: Unit, definition: UnitDefinition): string | null {
  if (definition.text) return null;
  const isCurrency = category === 'Currency';
  if (!definition.isReference) {
    return isCurrency ? msg('The {unit} ({symbol}) is a currency') : msg('The {unit} ({symbol}) is a {category} unit');
  }
  const role = REFERENCE_ROLES[unit.symbol];
  if (role) return role.lead;
  return isCurrency
    ? msg('The {unit} ({symbol}) is the unit every other currency is defined in')
    : msg('The {unit} ({symbol}) is the unit every other {category} unit is defined in');
}

/**
 * A definition's note as a message to translate: its text and values. The ECB note's date is written
 * in `intlLocale` ("4 grudnia 2026" on a Polish page).
 */
export function getDefinitionNoteMessage(
  definition: UnitDefinition,
  intlLocale: string,
): { text: string; vars?: Record<string, string> } | null {
  if (!definition.note) return null;
  return definition.fxDate
    ? { text: msg('ECB reference rate, {date}'), vars: { date: formatFxDateLabel(definition.fxDate, intlLocale) } }
    : { text: definition.note };
}
