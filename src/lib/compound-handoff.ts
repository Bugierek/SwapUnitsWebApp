// The finder's row for the compound unit converter. Its own module, imported only by the
// lazy-loaded combobox, so the compound engine stays out of the homepage's first JavaScript
// (finder-suggestions.ts is imported statically by unit-converter.tsx).
import { parseConversionQuery, stripConnectorWords } from '@/lib/conversion-query-parser';
import { LETTER_REGEX, normalizeFinderInput } from '@/lib/finder-suggestions';
import { getFinderLocale } from '@/lib/finder-locale';
import {
  compoundConverterHref,
  convertCompoundQuery,
  summarizeCompoundResult,
  type CompoundAnswer,
  type CompoundResult,
} from '@/lib/compound-units';

/** `title` and `detail` are English; `result` is what they were written from, for another language. */
export type CompoundHandoff = { href: string; title: string; detail: string; result: CompoundResult };

// Without a target, only a quantity with a name: "5 square kilo" (kg²) is someone typing.
const isDoubtful = (answer: CompoundAnswer) =>
  answer.from.rank > 0 || (answer.to ? answer.to.rank > 0 : answer.quantity === null);

// The chosen language's connectors, likewise ("5 nm n" on the way to Polish "5 nm na ft").
function endsInHalfTypedLocaleConnector(text: string): boolean {
  const last = text.match(/\s(\S+)$/)?.[1];
  return Boolean(last && getFinderLocale()?.connectors.some((connector) => connector.startsWith(last)));
}

/**
 * The row shown instead of "No conversion found." when the finder can't read a query but the
 * compound unit converter can ("3 kN/cm2 to psi", "5 mJ to J"), or can suggest a fix ("kg/cm2 to
 * bar" -> kgf/cm²). Null whenever the parser reads the query, so nothing the finder converts
 * today changes. The combobox only asks when its list is empty.
 *
 * Stricter than the converter page, because this runs on every keystroke: nothing while a
 * connector is half typed ("5 nm t" on the way to "5 nm to ft" would be nm·tonne), only readings
 * where every unit was read exactly, not by case or by splitting ("5 mile per gall" on the way to
 * "gallon" would be mi/(gal·L)), and without a target only a quantity that has a name.
 */
export function getCompoundHandoff(rawQuery: string): CompoundHandoff | null {
  const trimmed = rawQuery.trim();
  if (!trimmed || /\s(?:t|to|i|in|int|into)$/i.test(trimmed) || endsInHalfTypedLocaleConnector(trimmed)) return null;
  const normalized = normalizeFinderInput(trimmed);
  if (!LETTER_REGEX.test(stripConnectorWords(normalized))) return null;
  if (parseConversionQuery(normalized).ok) return null;
  const result = convertCompoundQuery(trimmed);
  if (result.ok && result.answers.some(isDoubtful)) return null;
  // A suggested query ("°F/h" -> "Δ°F/h") meets the same bar ("°F·h", on the way to "°F·h/BTU",
  // would be s·K).
  if (!result.ok && result.error.suggestion && isDoubtful(result.error.suggestion.answer)) return null;
  const summary = summarizeCompoundResult(result);
  return summary ? { href: compoundConverterHref(trimmed), ...summary, result } : null;
}
