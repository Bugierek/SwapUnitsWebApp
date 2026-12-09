// The finder's answer card: what the query converts to, shown at the top of the dropdown as you
// type ("5 kg = 5,000 g") and applied by Enter. It's the parser's own reading of the query, read
// the way the combobox's Enter reads it, so the card and Enter can't disagree.
import {
  describeCompoundAmount,
  isCompoundQuantityQuery,
  parseConversionQuery,
  stripConnectorWords,
  type ParsedConversionPayload,
} from '@/lib/conversion-query-parser';
import { convertNumericValue } from '@/lib/conversion-math';
import { feetInchesReading } from '@/lib/feet-inches';
import { LETTER_REGEX, normalizeFinderInput } from '@/lib/finder-suggestions';
import { getDecimalPrecisionFromInput } from '@/lib/number-format';
import { normalizeLocaleQuery } from '@/lib/finder-locale';
import type { UnitCategory } from '@/types';

export type FinderAnswer = {
  /** The parse result Enter applies. */
  parsed: Extract<ParsedConversionPayload, { kind: 'unit' }>;
  /** The query text the finder keeps after applying it. */
  typedQuery: string;
  category: UnitCategory;
  fromUnit: string;
  toUnit: string;
  value: number;
  /** Decimal places of the typed value, for the converter's rounding (as for the result box). */
  precisionHint: number | null;
  /** A compound amount as typed, "5 ft 7 in" (English number format), shown instead of the collapsed 5.583 ft. */
  compoundAmount: string | null;
  /** Feet and inches beside an amount in ft or in, "6 ft 2.8 in" (English number format); none beside a compound amount. */
  fromReading: string | null;
  toReading: string | null;
};

/**
 * The conversion a finder query asks for, when it names a value and a unit ("5 kg", "5 kg to lb",
 * "1 h 32 min"): the parser's reading, with its default target when none is typed. Null for text
 * without a value, the same unit on both sides, SI-prefix and category queries, and anything the
 * parser can't read.
 */
export function getFinderAnswer(rawQuery: string): FinderAnswer | null {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  // Read as the combobox's Enter reads it: compound quantities ("5ft3in") on the original text.
  let parsed: ParsedConversionPayload | null = null;
  let typedQuery = trimmed;
  const compoundAmount = describeCompoundAmount(trimmed);
  if (compoundAmount !== null) {
    const result = parseConversionQuery(trimmed);
    if (result.ok) parsed = result;
  } else {
    const normalized = normalizeFinderInput(trimmed);
    if (!LETTER_REGEX.test(stripConnectorWords(normalized)) && !isCompoundQuantityQuery(normalized)) {
      return null;
    }
    const result = parseConversionQuery(normalized);
    if (result.ok) {
      parsed = result;
      typedQuery = normalized;
    }
  }

  if (!parsed || parsed.kind !== 'unit' || parsed.valueStrategy !== 'explicit') return null;
  if (parsed.fromUnit === parsed.toUnit) return null;

  // In the chosen language's number format ("1,5" with a decimal comma), as the parser read it.
  const valueToken = normalizeLocaleQuery(trimmed).match(/^[-+]?\d[\d,]*(?:\.\d+)?/)?.[0];
  // Only Length has a feet-and-inches reading, so nothing else is converted here.
  const toValue = parsed.category === 'Length' ? convertNumericValue(parsed.category, parsed.fromUnit, parsed.toUnit, parsed.value) : null;
  return {
    parsed,
    typedQuery,
    category: parsed.category,
    fromUnit: parsed.fromUnit,
    toUnit: parsed.toUnit,
    value: parsed.value,
    precisionHint: valueToken ? getDecimalPrecisionFromInput(valueToken.replace(/,/g, '')) : null,
    compoundAmount,
    fromReading: compoundAmount ? null : feetInchesReading(parsed.category, parsed.fromUnit, parsed.value),
    toReading: toValue === null ? null : feetInchesReading(parsed.category, parsed.toUnit, toValue),
  };
}
