import { interpolate, msg } from '@/i18n/translate';
import type { Refusal } from './electrical';
import { formatPlain, formatWithPrefix } from './format';

// The resistor color code. Digits, multipliers, tolerances and temperature coefficients are the
// Colorado State University table; pink for the multiplier 10⁻³ was added to IEC 60062 in 2016. A
// resistor with three bands has no tolerance band and is ±20 %.

export type BandColor =
  | 'black' | 'brown' | 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'violet' | 'gray' | 'white'
  | 'gold' | 'silver' | 'pink';

export type BandColorInfo = {
  name: string;
  // The swatch drawn on the page, and whether its label needs dark text.
  swatch: string;
  darkText: boolean;
  digit?: number;
  multiplierExponent?: number;
  tolerancePercent?: number;
  tcrPpm?: number;
};

export const BAND_COLORS: Record<BandColor, BandColorInfo> = {
  black: { name: msg('Black'), swatch: '#111111', darkText: false, digit: 0, multiplierExponent: 0 },
  brown: { name: msg('Brown'), swatch: '#7c4a21', darkText: false, digit: 1, multiplierExponent: 1, tolerancePercent: 1, tcrPpm: 100 },
  red: { name: msg('Red'), swatch: '#d62828', darkText: false, digit: 2, multiplierExponent: 2, tolerancePercent: 2, tcrPpm: 50 },
  orange: { name: msg('Orange'), swatch: '#f77f00', darkText: true, digit: 3, multiplierExponent: 3, tcrPpm: 15 },
  yellow: { name: msg('Yellow'), swatch: '#f6d32d', darkText: true, digit: 4, multiplierExponent: 4, tcrPpm: 25 },
  green: { name: msg('Green'), swatch: '#2a9d4b', darkText: false, digit: 5, multiplierExponent: 5, tolerancePercent: 0.5 },
  blue: { name: msg('Blue'), swatch: '#1d63d8', darkText: false, digit: 6, multiplierExponent: 6, tolerancePercent: 0.25 },
  violet: { name: msg('Violet'), swatch: '#7b3fc4', darkText: false, digit: 7, multiplierExponent: 7, tolerancePercent: 0.1 },
  gray: { name: msg('Gray'), swatch: '#8d8d8d', darkText: true, digit: 8, multiplierExponent: 8, tolerancePercent: 0.05 },
  white: { name: msg('White'), swatch: '#f5f5f5', darkText: true, digit: 9, multiplierExponent: 9 },
  gold: { name: msg('Gold'), swatch: '#c9a227', darkText: true, multiplierExponent: -1, tolerancePercent: 5 },
  silver: { name: msg('Silver'), swatch: '#c0c0c0', darkText: true, multiplierExponent: -2, tolerancePercent: 10 },
  pink: { name: msg('Pink'), swatch: '#f4a6c6', darkText: true, multiplierExponent: -3 },
};

export const BAND_COLOR_LIST = Object.keys(BAND_COLORS) as BandColor[];

// Resistor values and multipliers go up in kilo, mega and giga; below 1 Ω they're decimals.
const OHM_PREFIXES = ['', 'k', 'M', 'G'] as const;

export type BandCount = 3 | 4 | 5 | 6;
export type BandRole = 'digit' | 'multiplier' | 'tolerance' | 'tcr';

export const BAND_COUNTS: BandCount[] = [3, 4, 5, 6];
export const NO_BAND_TOLERANCE_PERCENT = 20;

// Two significant digits for 3 and 4 bands, three for 5 and 6.
export const significantDigits = (count: BandCount): number => (count <= 4 ? 2 : 3);

export const bandRoles = (count: BandCount): BandRole[] => [
  ...Array<BandRole>(significantDigits(count)).fill('digit'),
  'multiplier',
  ...(count >= 4 ? (['tolerance'] as BandRole[]) : []),
  ...(count === 6 ? (['tcr'] as BandRole[]) : []),
];

const ROLE_FIELD = {
  digit: 'digit',
  multiplier: 'multiplierExponent',
  tolerance: 'tolerancePercent',
  tcr: 'tcrPpm',
} as const satisfies Record<BandRole, keyof BandColorInfo>;

// What a color means in a role, or undefined when it can't be that band.
export const bandValue = (color: BandColor, role: BandRole): number | undefined => BAND_COLORS[color][ROLE_FIELD[role]];

export const colorsForRole = (role: BandRole): BandColor[] =>
  BAND_COLOR_LIST.filter((color) => bandValue(color, role) !== undefined);

// "4", "×1k", "×0.01", "±5 %", "100 ppm/K".
export const describeBand = (color: BandColor, role: BandRole): string => {
  const value = bandValue(color, role) as number;
  if (role === 'digit') return String(value);
  if (role === 'multiplier') return `×${formatWithPrefix(10 ** value, '', { prefixes: OHM_PREFIXES }).replace(' ', '')}`;
  if (role === 'tolerance') return `±${formatPlain(value)} %`;
  return `${value} ppm/K`;
};

// mantissa × 10^exponent, dividing for negative exponents so 47 × 10⁻² is exactly 0.47.
const scale = (mantissa: number, exponent: number): number =>
  exponent >= 0 ? mantissa * 10 ** exponent : mantissa / 10 ** -exponent;

// Equal to rounding error: 4.7 kΩ typed is the 4.7 kΩ the bands mark.
export const isSameResistance = (a: number, b: number): boolean => Math.abs(a - b) <= Math.abs(b) * 1e-9;

export type DecodedResistor = {
  ohms: number;
  tolerancePercent: number;
  minOhms: number;
  maxOhms: number;
  tcrPpm: number | null;
};

export const decodeBands = (colors: BandColor[]): DecodedResistor | null => {
  const count = colors.length as BandCount;
  if (!BAND_COUNTS.includes(count)) return null;
  const roles = bandRoles(count);
  if (!colors.every((color, index) => bandValue(color, roles[index]) !== undefined)) return null;
  const valueOf = (role: BandRole) => {
    const index = roles.indexOf(role);
    return index < 0 ? undefined : (bandValue(colors[index], role) as number);
  };
  const mantissa = Number(colors.filter((_, index) => roles[index] === 'digit').map((color) => bandValue(color, 'digit')).join(''));
  const ohms = scale(mantissa, valueOf('multiplier') as number);
  const tolerancePercent = valueOf('tolerance') ?? NO_BAND_TOLERANCE_PERCENT;
  return {
    ohms,
    tolerancePercent,
    minOhms: ohms * (1 - tolerancePercent / 100),
    maxOhms: ohms * (1 + tolerancePercent / 100),
    tcrPpm: valueOf('tcr') ?? null,
  };
};

const DIGIT_COLORS = colorsForRole('digit');
const multiplierColor = (exponent: number): BandColor | undefined =>
  BAND_COLOR_LIST.find((color) => bandValue(color, 'multiplier') === exponent);

// Resistances as they are marked: 0.47 Ω rather than 470 mΩ, then kΩ, MΩ and GΩ.
export const formatOhms = (ohms: number): string => formatWithPrefix(ohms, 'Ω', { prefixes: OHM_PREFIXES });

// With {ohms} and {count} filled in, this is the refusal's message.
export const NO_MULTIPLIER = msg('No multiplier band reaches {ohms} with {count} bands.');

export type EncodedResistor = { ok: true; colors: BandColor[]; ohms: number; exact: boolean };

// Every band for a resistance, its value rounded to the bands' significant digits (`exact` is
// false when that changed it), with the given tolerance and temperature coefficient bands. Refused
// when no multiplier band fits: below 0.01 Ω with two digits, 0.1 Ω with three, or above the white
// band's 10⁹.
export const encodeResistance = (
  ohms: number | null,
  count: BandCount,
  { tolerance = 'gold', tcr = 'brown' }: { tolerance?: BandColor; tcr?: BandColor } = {},
): EncodedResistor | Refusal => {
  if (ohms === null || !Number.isFinite(ohms) || ohms <= 0) return { ok: false, message: msg('Enter a resistance, such as 4.7k.') };
  const digits = significantDigits(count);
  let exponent = Math.floor(Math.log10(ohms)) - (digits - 1);
  let mantissa = Math.round(scale(ohms, -exponent));
  // 9.96 rounds to 100 with two digits: move up one decade.
  if (mantissa >= 10 ** digits) {
    mantissa /= 10;
    exponent += 1;
  }
  const multiplier = multiplierColor(exponent);
  if (!multiplier) return { ok: false, message: interpolate(NO_MULTIPLIER, { ohms: formatOhms(ohms), count }) };
  const extra: Partial<Record<BandRole, BandColor>> = { tolerance, tcr };
  const colors = [
    ...String(mantissa).padStart(digits, '0').split('').map((digit) => DIGIT_COLORS[Number(digit)]),
    multiplier,
    ...bandRoles(count).slice(digits + 1).map((role) => extra[role] as BandColor),
  ];
  const encoded = scale(mantissa, exponent);
  return { ok: true, colors, ohms: encoded, exact: isSameResistance(encoded, ohms) };
};

// The 24 standard first-two-digit values for 2 % and 5 % resistors (the E24 series).
export const STANDARD_VALUES_2_5_PERCENT = [
  10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91,
];

// The nearest standard value, measured on the series' geometric scale, so 9.6 Ω is 10 Ω.
export const nearestStandardValue = (ohms: number): number | null => {
  if (!Number.isFinite(ohms) || ohms <= 0) return null;
  // The decade the value is in, with the next decade's 10 as its top end.
  const exponent = Math.floor(Math.log10(ohms)) - 1;
  const candidates = [...STANDARD_VALUES_2_5_PERCENT, 100].map((value) => scale(value, exponent));
  return candidates.reduce((best, value) =>
    Math.abs(Math.log(value / ohms)) < Math.abs(Math.log(best / ohms)) ? value : best,
  );
};
