import { msg } from '@/i18n/translate';
import { refuse } from './electrical';
import { formatPlain, isNonNegative, isPositive } from './format';
import { CALCULATORS_PATH } from './registry';

// Heights in feet and inches and in centimetres. 1 inch is 2.54 cm exactly and 1 foot 12 inches
// (NIST Handbook 44, Appendix C). How a height compares with US adults comes from the CDC's
// measured heights of adults age 20 and older, August 2021–August 2023 (NCHS, Vital and Health
// Statistics Series 3 No. 50, Table 7).

export const CM_PER_IN = 2.54;
export const IN_PER_FT = 12;

export const HEIGHT_PATH = `${CALCULATORS_PATH}/height`;

// A height split into whole feet and the inches left over (`inches` keeps its fraction), and the
// same height to the nearest whole inch (5′ 11.6″ is 6′ 0″).
export type FeetAndInches = { feet: number; inches: number; rounded: { feet: number; inches: number } };

export const cmFromFeetInches = (feet: number, inches: number): number => (feet * IN_PER_FT + inches) * CM_PER_IN;

export const feetInchesFromCm = (cm: number): FeetAndInches => {
  const totalInches = cm / CM_PER_IN;
  // Floating point: 182.88 cm is 72 inches, not 71.999…
  const feet = Math.floor(totalInches / IN_PER_FT + 1e-9);
  const wholeInches = Math.round(totalInches);
  return {
    feet,
    inches: Math.max(totalInches - feet * IN_PER_FT, 0),
    rounded: { feet: Math.floor(wholeInches / IN_PER_FT), inches: wholeInches % IN_PER_FT },
  };
};

// Feet and inches with the inches to one decimal, carried into the feet: 5′ 11.96″ is 6′ 0″, not 5′ 12″.
export const roundFeetInches = (feet: number, inches: number): { feet: number; inches: number } => {
  const shown = Math.round(inches * 10) / 10;
  return shown >= IN_PER_FT ? { feet: feet + 1, inches: shown - IN_PER_FT } : { feet, inches: shown };
};

// 5′ 6″, 5′ 10.9″ (one decimal at most), 6′ (no inches); a no-break space keeps the two together.
export const formatFeetInches = (feet: number, inches: number): string => {
  const shown = roundFeetInches(feet, inches);
  return shown.inches === 0 ? `${shown.feet}′` : `${shown.feet}′\u00a0${formatPlain(shown.inches, 3)}″`;
};

export type HeightResult = {
  ok: true;
  cm: number;
  totalInches: number;
  feetAndInches: FeetAndInches;
  comparison: { men: HeightComparison; women: HeightComparison };
};

// Feet and inches (either may be empty, not both) or centimetres, whichever was typed.
export const height = (input: { feet: number | null; inches: number | null } | { cm: number | null }): HeightResult | ReturnType<typeof refuse> => {
  const cm =
    'cm' in input
      ? input.cm
      : [input.feet, input.inches].every((value) => value === null || isNonNegative(value))
        ? cmFromFeetInches(input.feet ?? 0, input.inches ?? 0)
        : null;
  if (!isPositive(cm)) return refuse(msg('Enter a height above zero.'));
  return {
    ok: true,
    cm,
    totalInches: cm / CM_PER_IN,
    feetAndInches: feetInchesFromCm(cm),
    comparison: { men: compareHeight(cm, 'men'), women: compareHeight(cm, 'women') },
  };
};

// The CDC's Table 7, adults age 20 and older: mean and percentiles in centimetres.
export const US_ADULT_HEIGHTS = {
  men: {
    mean: 175.1,
    percentiles: [
      [5, 162.2], [10, 165.2], [15, 167.5], [25, 170.0], [50, 175.2], [75, 180.1], [85, 183.0], [90, 184.8], [95, 187.2],
    ],
  },
  women: {
    mean: 161.2,
    percentiles: [
      [5, 149.6], [10, 152.0], [15, 153.9], [25, 156.4], [50, 161.2], [75, 166.1], [85, 168.6], [90, 170.4], [95, 172.5],
    ],
  },
} as const satisfies Record<string, { mean: number; percentiles: ReadonlyArray<readonly [number, number]> }>;
export type HeightGroup = keyof typeof US_ADULT_HEIGHTS;

// How many of the group are shorter: interpolated in a straight line between the published
// percentiles and rounded to a whole percent. Outside the 5th to 95th the table says no more than
// "shorter than 95 %" or "taller than 95 %".
export type HeightComparison = { taller: boolean; percent: number };

export const compareHeight = (cm: number, group: HeightGroup): HeightComparison => {
  const points = US_ADULT_HEIGHTS[group].percentiles;
  const [lowest, highest] = [points[0], points[points.length - 1]];
  if (cm < lowest[1]) return { taller: false, percent: 100 - lowest[0] };
  if (cm > highest[1]) return { taller: true, percent: highest[0] };
  const upper = points.findIndex(([, value]) => value >= cm);
  const [p1, v1] = points[Math.max(upper - 1, 0)];
  const [p2, v2] = points[upper];
  const percentile = v2 === v1 ? p2 : p1 + ((cm - v1) / (v2 - v1)) * (p2 - p1);
  return { taller: true, percent: Math.round(percentile) };
};

// The height pages: 4′ 6″ to 7′ 0″ in cm, and 140 to 215 cm in feet and inches, the heights
// people look up.
export const FEET_HEIGHTS: ReadonlyArray<{ feet: number; inches: number }> = Array.from({ length: (7 - 4) * IN_PER_FT - 6 + 1 }, (_, index) => {
  const total = 4 * IN_PER_FT + 6 + index;
  return { feet: Math.floor(total / IN_PER_FT), inches: total % IN_PER_FT };
});
export const CM_HEIGHTS: ReadonlyArray<number> = Array.from({ length: 215 - 140 + 1 }, (_, index) => 140 + index);

// "5-feet-6-inches-in-cm", "5-feet-1-inch-in-cm", "6-feet-in-cm"; "180-cm-in-feet".
export const feetHeightSlug = (feet: number, inches: number): string =>
  inches === 0 ? `${feet}-feet-in-cm` : `${feet}-feet-${inches}-${inches === 1 ? 'inch' : 'inches'}-in-cm`;
export const cmHeightSlug = (cm: number): string => `${cm}-cm-in-feet`;

export type HeightPage = { slug: string; path: string } & ({ kind: 'feet'; feet: number; inches: number } | { kind: 'cm'; cm: number });

export const HEIGHT_PAGES: ReadonlyArray<HeightPage> = [
  ...FEET_HEIGHTS.map(({ feet, inches }) => {
    const slug = feetHeightSlug(feet, inches);
    return { kind: 'feet' as const, feet, inches, slug, path: `${HEIGHT_PATH}/${slug}` };
  }),
  ...CM_HEIGHTS.map((cm) => {
    const slug = cmHeightSlug(cm);
    return { kind: 'cm' as const, cm, slug, path: `${HEIGHT_PATH}/${slug}` };
  }),
];

const BY_SLUG = new Map(HEIGHT_PAGES.map((page) => [page.slug, page]));
export const getHeightPage = (slug: string): HeightPage | undefined => BY_SLUG.get(slug);

// The page for a whole number of inches or centimetres, when there is one.
export const feetHeightPage = (totalInches: number): HeightPage | undefined =>
  getHeightPage(feetHeightSlug(Math.floor(totalInches / IN_PER_FT), totalInches % IN_PER_FT));
export const cmHeightPage = (cm: number): HeightPage | undefined => getHeightPage(cmHeightSlug(cm));

export const HEIGHT_FORMULAS = {
  toCm: 'cm = (ft × 12 + in) × 2.54',
  toFeet: 'in = cm ÷ 2.54, ft = in ÷ 12',
} as const;

// "5 feet 6 inches", "5 feet 1 inch", "6 feet", "5 feet 10.9 inches": a message and its
// placeholders, rounded as formatFeetInches rounds.
export const spokenHeight = (feet: number, inches: number) => {
  const shown = roundFeetInches(feet, inches);
  return {
    template: shown.inches === 0 ? msg('{feet} feet') : shown.inches === 1 ? msg('{feet} feet 1 inch') : msg('{feet} feet {inches} inches'),
    vars: { feet: String(shown.feet), inches: formatPlain(shown.inches, 3) },
  };
};

// 5'6" as people type it, for titles: 5'6", 5'10.9", 6'.
export const typedHeight = (feet: number, inches: number): string => {
  const shown = roundFeetInches(feet, inches);
  return shown.inches === 0 ? `${shown.feet}'` : `${shown.feet}'${formatPlain(shown.inches, 3)}"`;
};
