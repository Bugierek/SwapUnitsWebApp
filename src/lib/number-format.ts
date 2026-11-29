import type { NumberFormat } from '@/types';

const SCIENTIFIC_LOWER_BOUND = 1e-7;
const SCIENTIFIC_UPPER_BOUND = 1e9;

export type PrecisionMode = 'rounded' | 'full';

export type ScientificStyle = 'unicode' | 'e';

export type FormatConversionValueOptions = {
  /**
   * Optional hint for how many extra decimal places should be shown.
   * Useful for propagating the user's input precision.
   */
  precisionBoost?: number;
  minFractionDigits?: number;
  maxFractionDigits?: number;
  useGrouping?: boolean;
  forceScientific?: boolean;
  scientificDigits?: number;
  scientificStyle?: ScientificStyle;
  fallback?: string;
  precisionMode?: PrecisionMode;
};

export type FormattedConversionValue = {
  formatted: string;
  usedScientificNotation: boolean;
  roundedValue: number | null;
  fractionDigitsUsed: number | null;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const formatScientificValue = (
  value: number,
  significantDigits: number,
  style: ScientificStyle,
): string => {
  const exponentValue = value.toExponential(significantDigits - 1);
  const match = exponentValue.match(/^(-?\d(?:\.\d+)?)[eE]([+\-]\d+)$/);
  if (!match) {
    return style === 'e' ? exponentValue.replace('e', 'E') : exponentValue.replace('e', '×10^');
  }

  let coefficient = match[1];
  if (coefficient.includes('.')) {
    coefficient = coefficient.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.$/, '');
  }

  const rawExponent = match[2];
  const normalizedExponent = rawExponent.startsWith('-')
    ? `-${rawExponent.slice(1).replace(/^0+/, '') || '0'}`
    : rawExponent.replace(/^\+/, '').replace(/^0+/, '') || '0';

  if (style === 'e') {
    const sign = normalizedExponent.startsWith('-') ? '-' : '+';
    const unsigned = normalizedExponent.startsWith('-')
      ? normalizedExponent.slice(1)
      : normalizedExponent;
    return `${coefficient}E${sign}${unsigned}`;
  }

  return `${coefficient}×10^${normalizedExponent}`;
};

export const formatConversionValue = (
  value: number | null,
  options: FormatConversionValueOptions = {},
): FormattedConversionValue => {
  if (value === null || Number.isNaN(value)) {
    return {
      formatted: options.fallback ?? '—',
      usedScientificNotation: false,
      roundedValue: null,
      fractionDigitsUsed: null,
    };
  }

  if (!Number.isFinite(value)) {
    if (value === Infinity) {
      return { formatted: '∞', usedScientificNotation: false, roundedValue: value, fractionDigitsUsed: null };
    }
    if (value === -Infinity) {
      return { formatted: '-∞', usedScientificNotation: false, roundedValue: value, fractionDigitsUsed: null };
    }
    return {
      formatted: options.fallback ?? '—',
      usedScientificNotation: false,
      roundedValue: value,
      fractionDigitsUsed: null,
    };
  }

  const abs = Math.abs(value);
  const autoScientific =
    abs !== 0 && (abs < SCIENTIFIC_LOWER_BOUND || abs >= SCIENTIFIC_UPPER_BOUND);

  const shouldUseScientific = options.forceScientific ?? autoScientific;
  if (shouldUseScientific) {
    const digits = clamp(Math.round(options.scientificDigits ?? 6), 3, 10);
    return {
      formatted: formatScientificValue(value, digits, options.scientificStyle ?? 'unicode'),
      usedScientificNotation: true,
      roundedValue: value,
      fractionDigitsUsed: null,
    };
  }

  const precisionMode = options.precisionMode ?? 'rounded';
  const hasExplicitMax = typeof options.maxFractionDigits === 'number';
  const baseFractionDigits = hasExplicitMax
    ? clamp(Math.floor(options.maxFractionDigits as number), 0, 12)
    : precisionMode === 'full'
      ? 8
      : 4;
  const boostLimit = hasExplicitMax ? 0 : precisionMode === 'full' ? 4 : 0;
  const boost = clamp(Math.floor(options.precisionBoost ?? 0), 0, boostLimit);
  const maxFractionDigits = clamp(baseFractionDigits + boost, 0, 12);
  const minFractionDigits = clamp(options.minFractionDigits ?? 0, 0, maxFractionDigits);

  const roundingFactor = Math.pow(10, maxFractionDigits);
  const roundedValue = Math.round(value * roundingFactor) / roundingFactor;

  return {
    formatted: Intl.NumberFormat('en-US', {
      useGrouping: options.useGrouping ?? true,
      maximumFractionDigits: maxFractionDigits,
      minimumFractionDigits: minFractionDigits,
    }).format(roundedValue),
    usedScientificNotation: false,
    roundedValue,
    fractionDigitsUsed: maxFractionDigits,
  };
};

export const getDecimalPrecisionFromInput = (
  rawValue: string | number | null | undefined,
): number | null => {
  if (typeof rawValue !== 'string') {
    return null;
  }
  const trimmed = rawValue.trim();
  if (trimmed === '' || /[eE]/.test(trimmed)) {
    return null;
  }
  const decimalMatch = trimmed.match(/\.(\d+)/);
  return decimalMatch ? decimalMatch[1].length : 0;
};

export const precisionBoostFromDecimalPlaces = (
  decimalPlaces: number | null | undefined,
  maxBoost = 4,
): number => {
  if (decimalPlaces === null || decimalPlaces === undefined) {
    return 0;
  }
  return clamp(decimalPlaces - 1, 0, maxBoost);
};

export const scientificBounds = {
  lower: SCIENTIFIC_LOWER_BOUND,
  upper: SCIENTIFIC_UPPER_BOUND,
};

// formatConversionValue's fixed decimals (4 rounded; 8 + up to 4 boost full) turn small values
// into 0: 1 IDR -> EUR (0.0000543) showed "0.0001" and 1 B -> MB (0.00000095) showed "0". Below 1,
// show at least 4 (rounded) or 8 (full) significant digits instead. Returns undefined (keep the
// default, including its input-precision boost) whenever the default already shows enough.
const MIN_SIGNIFICANT_DIGITS: Record<PrecisionMode, number> = { rounded: 4, full: 8 };
export const significantFractionDigits = (
  num: number,
  precisionMode: PrecisionMode,
  precisionBoost = 0,
): number | undefined => {
  const abs = Math.abs(num);
  if (!Number.isFinite(num) || abs === 0 || abs >= 1) return undefined;
  const defaultDigits =
    precisionMode === 'full' ? 8 + Math.min(Math.max(Math.floor(precisionBoost), 0), 4) : 4;
  const needed = MIN_SIGNIFICANT_DIGITS[precisionMode] - 1 - Math.floor(Math.log10(abs));
  return needed > defaultDigits ? needed : undefined;
};

/**
 * A conversion result as the converter's result box shows it: the user's format choice, scientific
 * notation when the magnitude needs it, at least 4 (rounded) / 8 (full) significant digits below 1,
 * and extra decimals for a value typed with decimals (precisionHint). Shared with the unit pages.
 */
export const formatResultNumber = (
  num: number,
  requestedFormat: NumberFormat = 'normal',
  precisionHint?: number | null,
  precisionMode: PrecisionMode = 'rounded',
): {
  formattedString: string;
  actualFormatUsed: NumberFormat;
  scientificReason: 'magnitude' | 'user_choice' | null;
  roundedValue: number | undefined;
} => {
  if (!isFinite(num)) {
    return { formattedString: '-', actualFormatUsed: requestedFormat, scientificReason: null, roundedValue: undefined };
  }

  if (requestedFormat === 'scientific') {
    return {
      formattedString: formatScientificValue(num, 7, 'e'),
      actualFormatUsed: 'scientific',
      scientificReason: 'user_choice',
      roundedValue: num,
    };
  }

  const precisionBoost = precisionBoostFromDecimalPlaces(precisionHint, 3);
  const { formatted, usedScientificNotation, roundedValue } = formatConversionValue(num, {
    precisionBoost,
    scientificStyle: 'e',
    precisionMode,
    maxFractionDigits: significantFractionDigits(num, precisionMode, precisionBoost),
  });

  return {
    formattedString: formatted,
    actualFormatUsed: usedScientificNotation ? 'scientific' : 'normal',
    scientificReason: usedScientificNotation ? 'magnitude' : null,
    roundedValue: roundedValue ?? num,
  };
};
