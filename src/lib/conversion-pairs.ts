// Slugs only (category-slugs), not the category copy: this module is part of the converter's client JS.
import { getCategoryBySlug, getCategorySlug } from '@/lib/category-slugs';
import { categoryDisplayOrder, unitData } from '@/lib/unit-data';
import type { Unit, UnitCategory } from '@/types';

const delimiter = '-to-';

export const normalizeUnitForSlug = (unit: string): string =>
  unit
    .replace(/µ/g, 'u')
    // Temperature differences: "Δ°C" -> "delta-degC"; resistance: "kΩ" -> "kohm".
    .replace(/Δ/g, 'delta-')
    .replace(/Ω/g, 'ohm')
    .replace(/°/g, 'deg')
    .replace(/\+/g, 'plus')
    // Symbols that would otherwise be percent-encoded: g₀, %, ‰.
    .replace(/₀/g, '0')
    .replace(/‰/g, 'permille')
    .replace(/%/g, 'percent')
    .replace(/\//g, '-per-')
    // "N·m" -> "N-m", "lbf·ft" -> "lbf-ft" (a raw "·" would be percent-encoded in the URL).
    .replace(/·/g, '-')
    .replace(/\s+/g, '-')
    .replace(/\^2|²/g, '2')
    .replace(/\^3|³/g, '3');

const denormalizeUnitFromSlug = (slugUnit: string): string => {
  let val = slugUnit
    .replace(/-per-/g, '/')
    .replace(/deg/g, '°')
    .replace(/plus/g, '+')
    .replace(/-/g, ' ');
  // Restore common superscripts for area/volume
  val = val.replace(/2\b/g, '²').replace(/3\b/g, '³');
  return val;
};

// Every listed symbol's slug, computed once: pair URLs are built thousands of times (the sitemap,
// static params, finder rows). Other strings (request slugs) are normalized as they come.
const unitSlugs = new Map<string, string>(
  Object.values(unitData).flatMap(({ units }) => units.map((unit) => [unit.symbol, normalizeUnitForSlug(unit.symbol)] as const)),
);
const encodeUnit = (unit: string): string => unitSlugs.get(unit) ?? normalizeUnitForSlug(unit);

export const buildConversionPairSlug = (fromSymbol: string, toSymbol: string): string =>
  `${encodeUnit(fromSymbol)}${delimiter}${encodeUnit(toSymbol)}`;

export const safeDecodeURIComponent = (value: string): string | null => {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
};

const splitPairSlug = (slug: string): [string, string] | null => {
  const exact = slug.split(delimiter);
  if (exact.length === 2) return [exact[0], exact[1]];
  const loose = slug.split(/-to-/i);
  if (loose.length === 2) return [loose[0], loose[1]];
  return null;
};

// Matches one side of a pair slug to a unit. Exact matches are tried before any
// case-insensitive or normalized match, so a canonical slug always resolves to the unit it
// was built from, even if two symbols in a category ever differ only by case (SI Prefixes do,
// e.g. m/M, but they have no pair pages).
// A lowercase or mis-cased slug that matches two units differing only in case goes to the unit
// that had pair pages first, so links that already existed keep their target: "kw-to-mw" has
// redirected to kW-to-MW since before the milliwatt was added. (The finder reads a typed "mw" as
// milliwatts; URLs keep the older meaning.)
const CASE_INSENSITIVE_SLUG_PREFERENCE: Record<string, string> = { mw: 'MW' };

/** The unit one slug part names ("kg", "degC", "MPG-(US)", or a mis-cased "kw"), if any. Shared with the unit pages. */
export const matchUnitFromSlugPart = (units: Unit[], part: string): Unit | undefined => {
  const denormalized = denormalizeUnitFromSlug(part);
  const slugLower = part.toLowerCase();
  const normalizedLower = normalizeUnitForSlug(denormalized).toLowerCase();
  const matchers: Array<(unit: Unit) => boolean> = [
    (unit) => encodeUnit(unit.symbol) === part,
    (unit) => unit.symbol === part,
    (unit) => unit.symbol === denormalized,
    (unit) => encodeUnit(unit.symbol).toLowerCase() === slugLower,
    (unit) => unit.symbol.toLowerCase() === denormalized.toLowerCase(),
    (unit) => normalizeUnitForSlug(unit.symbol).toLowerCase() === normalizedLower,
  ];
  for (const matches of matchers) {
    const found = units.filter(matches);
    if (found.length > 1) {
      const preferred = found.find(
        (unit) => CASE_INSENSITIVE_SLUG_PREFERENCE[unit.symbol.toLowerCase()] === unit.symbol,
      );
      if (preferred) return preferred;
    }
    if (found.length > 0) return found[0];
  }
  return undefined;
};

export type ResolvedConversionPair = {
  fromUnit: Unit;
  toUnit: Unit;
  /** The slug `generateStaticParams`/the sitemap use for this pair, e.g. "degC-to-degF". */
  canonicalSlug: string;
  /** True when the requested slug (after URL-decoding) is already the canonical one. */
  isCanonical: boolean;
};

/**
 * Resolves a requested pair slug (possibly lowercase, URL-encoded or using raw symbols such as
 * "µm") to unit data and the canonical slug. Returns null when either side doesn't match a unit.
 */
export const resolveConversionPairSlug = (
  category: UnitCategory,
  pairSlug: string,
): ResolvedConversionPair | null => {
  const decoded = safeDecodeURIComponent(pairSlug);
  if (decoded === null) return null;
  const parts = splitPairSlug(decoded);
  if (!parts) return null;

  const units = unitData[category]?.units ?? [];
  const fromUnit = matchUnitFromSlugPart(units, parts[0]);
  const toUnit = matchUnitFromSlugPart(units, parts[1]);
  if (!fromUnit || !toUnit) return null;

  const canonicalSlug = buildConversionPairSlug(fromUnit.symbol, toUnit.symbol);
  return {
    fromUnit,
    toUnit,
    canonicalSlug,
    isCanonical: decoded === canonicalSlug,
  };
};

export type ResolvedConversionPairPage = ResolvedConversionPair & {
  category: UnitCategory;
  /** e.g. "/conversions/temperature-conversion/degC-to-degF" */
  canonicalPath: string;
};

/**
 * Resolves the two dynamic segments of a pair page URL. Returns null for unknown categories,
 * SI Prefixes (no pair pages) and slugs that don't match two units of the category.
 */
const sameRatio = (a: number, b: number) => Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b));

// Pairs a later category repeats from an earlier one in the finder's order (the same two units: same
// symbols, names and ratio). Typography lists Length's mm, cm and in, so its mm/cm/in pairs are
// Length's pages: not pre-built under Typography, 308-redirected there, and linked there directly.
// Keyed "category|from|to"; computed once.
const repeatedPairOwners = (() => {
  const owners = new Map<string, UnitCategory>();
  const earlierCategories: UnitCategory[] = [];
  for (const category of categoryDisplayOrder) {
    const units = unitData[category]?.units ?? [];
    for (const earlier of earlierCategories) {
      const earlierUnits = unitData[earlier].units;
      const twin = (unit: Unit) => earlierUnits.find((other) => other.symbol === unit.symbol && other.name === unit.name);
      const shared = units.filter((unit) => twin(unit));
      for (const from of shared) {
        for (const to of shared) {
          const key = `${category}|${from.symbol}|${to.symbol}`;
          if (from === to || owners.has(key)) continue;
          const [earlierFrom, earlierTo] = [twin(from) as Unit, twin(to) as Unit];
          if (sameRatio(earlierFrom.factor / earlierTo.factor, from.factor / to.factor)) owners.set(key, earlier);
        }
      }
    }
    earlierCategories.push(category);
  }
  return owners;
})();

/** The category whose page a pair is: the earlier category for a repeated pair, else its own. */
export const getPairOwnerCategory = (category: UnitCategory, fromSymbol: string, toSymbol: string): UnitCategory =>
  repeatedPairOwners.get(`${category}|${fromSymbol}|${toSymbol}`) ?? category;

export const resolveConversionPairPage = (
  categorySlug: string,
  pairSlug: string,
): ResolvedConversionPairPage | null => {
  const category = getCategoryBySlug(categorySlug);
  if (!category || category === 'SI Prefixes') {
    return null;
  }
  const pair = resolveConversionPairSlug(category, pairSlug);
  if (!pair) {
    return null;
  }
  // A repeated pair (Typography's cm-to-in) is the earlier category's page.
  const owner = getPairOwnerCategory(category, pair.fromUnit.symbol, pair.toUnit.symbol);
  return {
    ...pair,
    category: owner,
    isCanonical: pair.isCanonical && owner === category,
    canonicalPath: `/conversions/${getCategorySlug(owner)}/${pair.canonicalSlug}`,
  };
};

export const buildConversionPairUrl = (
  category: UnitCategory,
  fromSymbol: string,
  toSymbol: string,
): string => {
  const categorySlug = getCategorySlug(getPairOwnerCategory(category, fromSymbol, toSymbol));
  const pairSlug = buildConversionPairSlug(fromSymbol, toSymbol);
  return `/conversions/${categorySlug}/${pairSlug}`;
};

export const listAllConversionPairs = (): Array<{
  category: UnitCategory;
  categorySlug: string;
  fromSymbol: string;
  toSymbol: string;
  pairSlug: string;
}> => {
  const pairs: Array<{
    category: UnitCategory;
    categorySlug: string;
    fromSymbol: string;
    toSymbol: string;
    pairSlug: string;
  }> = [];

  for (const category of categoryDisplayOrder) {
    if (category === 'SI Prefixes') {
      continue;
    }
    const categorySlug = getCategorySlug(category);
    const units = unitData[category]?.units ?? [];
    for (const fromUnit of units) {
      for (const toUnit of units) {
        if (fromUnit.symbol === toUnit.symbol) continue;
        if (getPairOwnerCategory(category, fromUnit.symbol, toUnit.symbol) !== category) continue;
        pairs.push({
          category,
          categorySlug,
          fromSymbol: fromUnit.symbol,
          toSymbol: toUnit.symbol,
          pairSlug: buildConversionPairSlug(fromUnit.symbol, toUnit.symbol),
        });
      }
    }
  }

  return pairs;
};
