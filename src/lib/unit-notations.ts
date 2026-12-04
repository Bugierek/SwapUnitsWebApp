// Other ways of writing a unit ("N/mm²" for MPa) and listed units that are the same unit under
// two names (mL and cm³), for the category tables, the pair pages and /unit-notations. The
// notations themselves live in unit-data.ts (UNIT_NOTATIONS), next to the units.
import type { Unit, UnitCategory, UnitNotation } from '@/types';
import { CATEGORY_ORDER, unitData } from '@/lib/unit-data';
import { squashNotation } from '@/lib/notation-text';
import { englishTranslator, msg, joinList } from '@/i18n/translate';

// Categories where an equal factor doesn't mean an equal unit: currencies all carry a placeholder
// factor of 1, temperatures use formulas, and MPGe shares MPG (US)'s factor without being it.
const NOT_RATIO_CATEGORIES = new Set<UnitCategory>(['Currency', 'Temperature', 'Fuel Economy', 'SI Prefixes']);

/** Whether every unit of the category is a fixed multiple of its base unit (a factor table works). */
export const isRatioCategory = (category: UnitCategory): boolean => !NOT_RATIO_CATEGORIES.has(category);

const findUnit = (category: UnitCategory, symbol: string): Unit | undefined =>
  unitData[category]?.units.find((unit) => unit.symbol === symbol);

export function getUnitNotations(category: UnitCategory, symbol: string): UnitNotation[] {
  return findUnit(category, symbol)?.alsoWrittenAs ?? [];
}

/** The unit's notation that `typed` is a way of writing ("n/mm2" -> "N/mm²"), if any. */
export function findNotationAsTyped(category: UnitCategory, symbol: string, typed: string): UnitNotation | undefined {
  return getUnitNotations(category, symbol).find((notation) => squashNotation(notation.text) === squashNotation(typed));
}

/** Other listed units that are exactly this unit (hPa and mbar, mL and cm³). */
export function getSameUnits(category: UnitCategory, symbol: string): Unit[] {
  if (NOT_RATIO_CATEGORIES.has(category)) return [];
  const unit = findUnit(category, symbol);
  // The currencies Bitcoin lists carry Currency's placeholder factor: not equal to BTC.
  if (!unit || unit.unitType === 'currency') return [];
  return unitData[category].units.filter(
    (other) => other.symbol !== symbol && other.factor === unit.factor && other.unitType !== 'currency',
  );
}

/**
 * A sentence about notations as a message: its English template, values, and lists of symbols that
 * are joined with the language's "or" ("N/mm² or MN/m²"). Plain data, so a server page can hand it
 * to a client component that translates it.
 */
export type NotationMessage = { text: string; vars?: Record<string, string>; lists?: Record<string, string[]> };

/** A NotationMessage as text, with `t` (the English translator gives the English sentence). */
export function renderNotationMessage(
  message: NotationMessage,
  t: (key: string, vars?: Record<string, string | number>) => string,
): string {
  const vars: Record<string, string> = { ...message.vars };
  Object.entries(message.lists ?? {}).forEach(([key, items]) => {
    vars[key] = joinList(items, t('or'));
  });
  return t(message.text, vars);
}

const inEnglish = (message: NotationMessage) => renderNotationMessage(message, englishTranslator);

/** A unit's note messages as one text, joined with ". ", or null when there are none (shown "—"). */
export function joinUnitNotes(messages: NotationMessage[], t: Parameters<typeof renderNotationMessage>[1]): string | null {
  return messages.length > 0 ? messages.map((message) => renderNotationMessage(message, t)).join('. ') : null;
}

/** The Notes cell of a category page's unit table, or null for "—". */
export function describeUnitNotes(category: UnitCategory, unit: Unit): string | null {
  return joinUnitNotes(describeUnitNoteMessages(category, unit), englishTranslator);
}

/** describeUnitNotes as messages, one per part (shown joined with ". "). */
export function describeUnitNoteMessages(category: UnitCategory, unit: Unit): NotationMessage[] {
  const parts: NotationMessage[] = [];
  const notations = unit.alsoWrittenAs ?? [];
  if (notations.length > 0) {
    parts.push({ text: msg('Also written {notations}'), lists: { notations: notations.map((notation) => notation.text) } });
  }
  const same = getSameUnits(category, unit.symbol);
  if (same.length > 0) {
    parts.push({ text: msg('Same unit as {units}'), lists: { units: same.map((other) => other.symbol) } });
  }
  const efficiency = describeEfficiency(unit);
  if (efficiency) parts.push({ text: efficiency });
  return parts;
}

/** Which way a fuel economy unit reads ("Higher is more efficient" for km/L), else null. */
export function describeEfficiency(unit: Unit): string | null {
  if (unit.unitType === 'direct_efficiency') return msg('Higher is more efficient');
  if (unit.unitType === 'inverse_consumption') return msg('Lower is more efficient');
  return null;
}

const WITHOUT_BRACKETS_WHY = /^Written without brackets: (.+) is the whole denominator\.$/;

/**
 * A notation's explanation as a message to translate: its text (unit-data's `why`, a literal the
 * catalog already has) and values; the derived "without brackets" one is a template with its denominator.
 */
export function getNotationWhyMessage(why: string): { text: string; vars?: Record<string, string> } {
  const match = WITHOUT_BRACKETS_WHY.exec(why);
  return match
    ? { text: msg('Written without brackets: {denominator} is the whole denominator.'), vars: { denominator: match[1] } }
    : { text: why };
}

/**
 * Sentences for a pair page: "mL and cm³ are the same unit under two names: 1 mL = 1 cm³
 * exactly.", "MPa is also written N/mm² or MN/m².", "hPa is the same unit as mbar." Empty when
 * neither unit has another notation or name.
 */
export function describePairNotations(category: UnitCategory, fromSymbol: string, toSymbol: string): string[] {
  return describePairNotationMessages(category, fromSymbol, toSymbol).map(inEnglish);
}

/** describePairNotations as messages. */
export function describePairNotationMessages(category: UnitCategory, fromSymbol: string, toSymbol: string): NotationMessage[] {
  const sentences: NotationMessage[] = [];
  const pairIsOneUnit = getSameUnits(category, fromSymbol).some((unit) => unit.symbol === toSymbol);
  if (pairIsOneUnit) {
    sentences.push({
      text: msg('{from} and {to} are the same unit under two names: 1 {from} = 1 {to} exactly.'),
      vars: { from: fromSymbol, to: toSymbol },
    });
  }
  [fromSymbol, toSymbol].forEach((symbol) => {
    const notations = getUnitNotations(category, symbol);
    if (notations.length > 0) {
      sentences.push({ text: msg('{symbol} is also written {notations}.'), vars: { symbol }, lists: { notations: notations.map((notation) => notation.text) } });
    }
    const same = getSameUnits(category, symbol).filter(
      (unit) => !pairIsOneUnit || (unit.symbol !== fromSymbol && unit.symbol !== toSymbol),
    );
    if (same.length > 0) {
      sentences.push({ text: msg('{symbol} is the same unit as {units}.'), vars: { symbol }, lists: { units: same.map((unit) => unit.symbol) } });
    }
  });
  return sentences;
}

export type NotationRow = {
  unit: Unit;
  notations: UnitNotation[];
  sameAs: Unit[];
};

export type NotationSection = {
  category: UnitCategory;
  rows: NotationRow[];
};

/** Every unit with another notation or name, by category in section order (for /unit-notations). */
export function listNotationSections(): NotationSection[] {
  return CATEGORY_ORDER
    .map((category) => ({
      category,
      rows: (unitData[category]?.units ?? [])
        .map((unit) => ({
          unit,
          notations: unit.alsoWrittenAs ?? [],
          sameAs: getSameUnits(category, unit.symbol),
        }))
        .filter((row) => row.notations.length > 0 || row.sameAs.length > 0),
    }))
    .filter((section) => section.rows.length > 0);
}

/** Whether a category has anything for /unit-notations (the category page links there if so). */
export function categoryHasNotations(category: UnitCategory): boolean {
  return listNotationSections().some((section) => section.category === category);
}
