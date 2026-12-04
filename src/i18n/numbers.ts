// Numbers in the chosen language. The site formats numbers in English (en-US) everywhere; these
// rewrite such text for a language with other separators, so English output stays exactly as it
// was and every formatter works in every language. A decimal-comma language groups thousands with
// a space, from 4 or 5 digits as its Intl locale does (pl-PL from 5: 1234,5 but 12 345,6).

import { LOCALE_INFO, type Locale } from '@/i18n/config';

const NBSP = ' ';

// An English number: grouped ("1,234,567.89") or plain ("0.0254", "1234"), with an exponent part
// left to the caller's text ("1.23E+5", "×10^6").
const EN_NUMBER = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d+|\d+/g;

type Grouping = { separator: string; minDigits: number };
const groupingCache = new Map<Locale, Grouping>();

/**
 * How `locale` groups thousands, read from Intl: from 4 digits or from 5 (pl-PL, es-ES), with the
 * locale's own separator when it's a space (fr-FR's narrow no-break space) and a no-break space
 * otherwise. A dot as grouping (de-DE "1.234,5") would read as a decimal point when the text is
 * typed or pasted back, so decimal-comma languages group the SI way: 1 234,5.
 */
function grouping(locale: Locale): Grouping {
  let cached = groupingCache.get(locale);
  if (!cached) {
    const format = new Intl.NumberFormat(LOCALE_INFO[locale].intlLocale);
    const separator = format.formatToParts(12345).find((part) => part.type === 'group')?.value ?? NBSP;
    cached = {
      separator: /\s/.test(separator) ? separator : NBSP,
      minDigits: format.formatToParts(1234).some((part) => part.type === 'group') ? 4 : 5,
    };
    groupingCache.set(locale, cached);
  }
  return cached;
}

function localizeOne(match: string, { separator, minDigits }: Grouping): string {
  const [integerGrouped, fraction] = match.split('.');
  const integer = integerGrouped.replace(/,/g, '');
  const grouped = integer.length >= minDigits ? integer.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : integer;
  return fraction === undefined ? grouped : `${grouped},${fraction}`;
}

/**
 * Text with English-formatted numbers ("1,234.5 m", "≈ 0.4536 kg", "1.23E+5") rewritten for
 * `locale` ("1234,5 m", "≈ 0,4536 kg", "1,23E+5"). English returns the text as it is. Only for
 * text whose digit groups are numbers (results, tables, formulas), not dates or versions.
 */
export function localizeNumberText(text: string, locale: Locale): string {
  if (!LOCALE_INFO[locale].decimalComma) return text;
  const localeGrouping = grouping(locale);
  return text.replace(EN_NUMBER, (match) => localizeOne(match, localeGrouping));
}

/**
 * A value as the converter's input field shows it: the stored text uses a dot ("1.5"), a
 * decimal-comma language shows a comma ("1,5"). The field converts back with toInputValue.
 */
export function toDisplayInput(stored: string, locale: Locale): string {
  return LOCALE_INFO[locale].decimalComma ? stored.replace(/\./g, ',') : stored;
}

/** What a decimal-comma language's input field stores: a typed comma (or dot) becomes a dot. */
export function toInputValue(typed: string, locale: Locale): string {
  return LOCALE_INFO[locale].decimalComma ? typed.replace(/,/g, '.') : typed;
}
