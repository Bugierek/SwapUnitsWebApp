// Kept free of imports so client components (the /units filter) can use it without pulling in the
// unit data.

/** Typed text with case, joiners and the way powers are written evened out ("n/mm2" = "N/mm²"). */
export const squashNotation = (text: string) =>
  text.toLowerCase().replace(/[·*.\-\s^]/g, '').replace(/²/g, '2').replace(/³/g, '3').replace(/μ/g, 'µ');

/**
 * Characters typed in place of a unit's own, folded the same way by the parser, the finder's list
 * and the compound engine: the increment sign a Mac types (Option-J) for the Δ of Δ°C, the ohm sign
 * (U+2126) for the Greek capital omega the SI writes Ω with (U+03A9), and the Greek small mu
 * (U+03BC) for the micro sign (U+00B5).
 */
export const foldTypedCharacters = (text: string) =>
  text.replace(/∆/g, 'Δ').replace(/\u2126/g, '\u03A9').replace(/\u03BC/g, '\u00B5');

/** '⁰'…'⁹', indexed by digit. */
export const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** An exponent in superscript: -19 -> "⁻¹⁹" (for "× 10⁻¹⁹"). */
export const toSuperscript = (value: number | string): string =>
  String(value).replace(/-/g, '⁻').replace(/\d/g, (digit) => SUPERSCRIPT_DIGITS[Number(digit)]);
