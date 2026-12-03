import { isPositive, parseCalculatorNumber } from './format';

// Fields where any two give the rest (Ohm's law's V, I, R and P; watts, amps and volts). The two
// most recently typed fields that read as numbers are the inputs and every other field shows what
// follows from them, so typing into a calculated field makes it an input and the older of the two
// inputs becomes calculated.

export const LINKED_INPUTS = 2;

export type LinkedFields<K extends string> = {
  // Typed fields, most recent first: the inputs, plus the field being typed in when it doesn't
  // read as a number (yet), so a field being cleared to retype isn't filled back in under the cursor.
  order: K[];
  // What was typed, for the fields in `order`; the others are calculated.
  texts: Partial<Record<K, string>>;
};

// Field text to a number: prefixes ("4.7k", "500m") and the field's unit ("12 V", "1.5 kW") are
// read, so a calculated value written as "4.7 kΩ" reads back the same.
export const readLinkedField = (text: string, unit: string): number | null =>
  parseCalculatorNumber(text, { allowPrefix: true, unit });

export const linkedInputs = <K extends string>(state: LinkedFields<K>, units: Record<K, string>): K[] =>
  state.order.filter((key) => isPositive(readLinkedField(state.texts[key] ?? '', units[key]))).slice(0, LINKED_INPUTS);

export const editLinkedField = <K extends string>(
  state: LinkedFields<K>,
  key: K,
  text: string,
  units: Record<K, string>,
): LinkedFields<K> => {
  const typed: LinkedFields<K> = {
    order: [key, ...state.order.filter((other) => other !== key)],
    texts: { ...state.texts, [key]: text },
  };
  const inputs = linkedInputs(typed, units);
  const order = typed.order.filter((other) => other === key || inputs.includes(other));
  return { order, texts: Object.fromEntries(order.map((other) => [other, typed.texts[other]])) as Partial<Record<K, string>> };
};
