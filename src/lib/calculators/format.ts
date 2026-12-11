import { foldTypedCharacters } from '@/lib/notation-text';
import { ALL_SI_PREFIXES } from '@/lib/si-prefixes';

// Number formatting and input parsing shared by the calculators. Results are written with the SI
// prefix that keeps the number between 1 and 1,000 (4.7 kΩ, 16.98 A, 2.5 kW), as an engineer
// would write them; input accepts the same prefixes.

const PREFIX_SYMBOLS = ['n', 'µ', 'm', '', 'k', 'M', 'G'] as const;
type PrefixSymbol = (typeof PREFIX_SYMBOLS)[number];

// By exact symbol (si-prefixes' lookup also matches "m" as mega, case-insensitively).
const PREFIX_EXPONENTS = Object.fromEntries(
  PREFIX_SYMBOLS.map((symbol) => [symbol, symbol === '' ? 0 : ALL_SI_PREFIXES.find((prefix) => prefix.symbol === symbol)!.exponent]),
) as Record<PrefixSymbol, number>;

export const isPositive = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

export const isNonNegative = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

// One formatter per precision: building an Intl.NumberFormat costs about 50 times a format call.
const formatters = new Map<number, Intl.NumberFormat>();
export const formatPlain = (value: number, significantDigits = 4): string => {
  let formatter = formatters.get(significantDigits);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', { maximumSignificantDigits: significantDigits });
    formatters.set(significantDigits, formatter);
  }
  return formatter.format(value);
};

/** An amount of money with two decimals, "1,250.00" (no currency sign). */
export const formatMoney = (value: number): string => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// "4.7 kΩ". `prefixes` (smallest first) limits which ones are used, resistors aren't written in
// nΩ; a value outside them keeps the nearest one ("0.47 Ω" when milli isn't allowed).
export const formatWithPrefix = (
  value: number,
  unit: string,
  { prefixes = PREFIX_SYMBOLS }: { prefixes?: readonly PrefixSymbol[] } = {},
): string => {
  if (!Number.isFinite(value)) return '-';
  if (value === 0) return `0 ${unit}`;
  const exponent = Math.floor(Math.log10(Math.abs(value)) / 3) * 3;
  let index = prefixes.findLastIndex((symbol) => PREFIX_EXPONENTS[symbol] <= exponent);
  if (index < 0) index = 0;
  let scaled = value / 10 ** PREFIX_EXPONENTS[prefixes[index]];
  // Rounding can carry into the next prefix (999.96 V is 1,000 V at 4 digits).
  if (Math.abs(Number(scaled.toPrecision(4))) >= 1000 && index < prefixes.length - 1) {
    scaled /= 1000;
    index += 1;
  }
  return `${formatPlain(scaled)} ${prefixes[index]}${unit}`;
};

// A prefix letter typed into a field: the symbols above, K for k, u for µ, and R as the decimal
// point of resistor codes (0R47).
const TYPED_PREFIXES: Record<string, number> = { ...PREFIX_EXPONENTS, K: 3, u: -6, R: 0, r: 0 };
const PREFIX_LETTERS = Object.keys(TYPED_PREFIXES).filter(Boolean).join('');
const WITH_PREFIX = new RegExp(`^(\\d*)([${PREFIX_LETTERS}])(\\d*)$|^([\\d.,]+)([${PREFIX_LETTERS}])$`);

// What someone types into a calculator field: "1500", "1,500", "1.5", "1,5", and with
// `allowPrefix` "4.7k", "4k7", "2.2 M", "0R47". The field's own unit may follow ("10 kΩ", "5 A").
// A comma is a thousands separator when three digits follow it (and the number doesn't start
// with 0), otherwise a decimal comma. Null
// for anything else, including an empty field.
export const parseCalculatorNumber = (
  raw: string,
  { allowPrefix = false, unit }: { allowPrefix?: boolean; unit?: string } = {},
): number | null => {
  let text = foldTypedCharacters(raw).replace(/\s+/g, '');
  if (unit && text.endsWith(unit)) text = text.slice(0, -unit.length);
  else if (unit === 'Ω') text = text.replace(/ohms?$/i, '');
  if (!text) return null;
  let multiplier = 1;
  const match = allowPrefix ? text.match(WITH_PREFIX) : null;
  if (match) {
    const [, whole, letter, fraction, number, trailingLetter] = match;
    multiplier = 10 ** TYPED_PREFIXES[letter ?? trailingLetter];
    text = number ?? (fraction ? `${whole || '0'}.${fraction}` : whole);
  }
  // Thousands only when the first group doesn't start with 0: "0,125" is a decimal comma.
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(text)) text = text.replace(/,/g, '');
  else if (/^\d*,\d+$/.test(text)) text = text.replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text)) return null;
  const value = Number(text) * multiplier;
  return Number.isFinite(value) ? value : null;
};
