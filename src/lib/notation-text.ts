// Kept free of imports so client components (the /units filter) can use it without pulling in the
// unit data.

/** Typed text with case, joiners and the way powers are written evened out ("n/mm2" = "N/mm²"). */
export const squashNotation = (text: string) =>
  text.toLowerCase().replace(/[·*.\-\s^]/g, '').replace(/²/g, '2').replace(/³/g, '3').replace(/μ/g, 'µ');

/** '⁰'…'⁹', indexed by digit. */
export const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** An exponent in superscript: -19 -> "⁻¹⁹" (for "× 10⁻¹⁹"). */
export const toSuperscript = (value: number | string): string =>
  String(value).replace(/-/g, '⁻').replace(/\d/g, (digit) => SUPERSCRIPT_DIGITS[Number(digit)]);
