// Feet and inches, the way people in the US write lengths and heights ("6 ft 2.8 in"). The finder's
// answer card, the converters and the widget show it beside a result in ft or in; the height
// converter rounds with the same function. No imports, so it costs the client almost nothing.

export const IN_PER_FT = 12;

// Shown from 1 ft up to 1,000 ft: below a foot inches say it all, above it nobody counts inches.
const MIN_INCHES = IN_PER_FT;
const MAX_INCHES = 1000 * IN_PER_FT;

const INCHES_PER_UNIT: Record<string, number> = { ft: IN_PER_FT, in: 1 };

/** Feet and inches with the inches to one decimal, carried into the feet: 5 ft 11.96 in is 6 ft 0 in, never 5 ft 12 in. */
export const roundFeetInches = (feet: number, inches: number): { feet: number; inches: number } => {
  const shown = Math.round(inches * 10) / 10;
  return shown >= IN_PER_FT ? { feet: feet + 1, inches: shown - IN_PER_FT } : { feet, inches: shown };
};

/** A number of inches as whole feet and the inches left over, with their fraction. */
export const splitInches = (totalInches: number): { feet: number; inches: number } => {
  // Floating point: 182.88 cm is 72 inches, not 71.999…
  const feet = Math.floor(totalInches / IN_PER_FT + 1e-9);
  return { feet, inches: Math.max(totalInches - feet * IN_PER_FT, 0) };
};

/**
 * "6 ft 2.8 in" for a Length value in ft or in (English number format, for numbers.text to
 * localize), or null: another unit or category, outside 1 to 1,000 ft, or a value in feet with no
 * inches left over, which would only repeat it ("6 ft").
 */
export function feetInchesReading(category: string, symbol: string, value: number): string | null {
  const perUnit = INCHES_PER_UNIT[symbol];
  if (category !== 'Length' || perUnit === undefined || !Number.isFinite(value)) return null;
  const totalInches = value * perUnit;
  if (totalInches < MIN_INCHES || totalInches >= MAX_INCHES) return null;
  const split = splitInches(totalInches);
  const { feet, inches } = roundFeetInches(split.feet, split.inches);
  if (inches === 0) return symbol === 'ft' ? null : `${feet} ft`;
  return `${feet} ft ${Number(inches.toFixed(1))} in`;
}

/** The reading as a suffix for a result sentence, " (6 ft 2.8 in)", or "" when there is none. */
export const feetInchesSuffix = (category: string | null | undefined, symbol: string, value: number): string => {
  const reading = category ? feetInchesReading(category, symbol, value) : null;
  return reading ? ` (${reading})` : '';
};
