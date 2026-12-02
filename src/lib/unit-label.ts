// Unit names in a result sentence: "1 tablespoon (US) equals 14,786.7648 cubic millimeters",
// "1 Joule = 6.24151E+18 Electronvolts". Shared by the converter and the widget.

// Words with no separate plural ("11 stone", "760 torr", "100 horsepower") and symbols used as a
// name's first word ("kWh per 100 km").
const NO_PLURAL = new Set(['stone', 'torr', 'horsepower', 'kwh', 'percent', 'mille', 'denier', 'clo', 'tog']);
// Words ending in s, x or z stay as they are, with any prefix ("50 kilohertz", "300 lux",
// "46 centistokes", "20 decitex"), and so do the poise and the rem ("100 centipoise", "5 millirem").
const NO_PLURAL_ENDING = /(poise|rem|[sxz])$/;
const IRREGULAR_PLURALS: Record<string, string> = { foot: 'feet', inch: 'inches' };
// Proper adjectives keep their capital in a sentence.
const PROPER_WORDS = new Set(['british', 'celsius', 'fahrenheit', 'rankine']);

const matchCase = (model: string, word: string) =>
  model[0] === model[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word;

// Names that are already plural ("Bits per second", "Kilobytes per second").
const isPluralForm = (word: string) => /(bits|bytes)$/i.test(word);

function pluralWord(word: string): string {
  const lower = word.toLowerCase();
  if (NO_PLURAL.has(lower) || NO_PLURAL_ENDING.test(lower) || isPluralForm(word)) return word;
  if (IRREGULAR_PLURALS[lower]) return matchCase(word, IRREGULAR_PLURALS[lower]);
  if (/^[A-Z]{2,}$/.test(word)) return `${word}s`; // BTU -> BTUs
  if (/[^aeiou]y$/i.test(word)) return `${word.slice(0, -1)}ies`;
  if (/(ch|sh)$/i.test(word)) return `${word}es`;
  return `${word}s`;
}

function singularWord(word: string): string {
  return isPluralForm(word) ? word.slice(0, -1) : word;
}

// The counted word of a name and where it sits: the last word before "per"/"of" or a bracket
// ("Mile per Gallon (US)", "Inch of mercury", "Short Ton (US)"), else the last word; in a
// hyphenated word, the first part of "-force" units ("Pound-force") and the last part otherwise
// ("Watt-hour").
function inflectHead(name: string, inflect: (word: string) => string): string {
  const split = name.match(/^(.*?)(\s+(?:per|of)\s.*|\s*\(.*\))$/i);
  const head = split ? split[1] : name;
  const rest = split ? split[2] : '';
  const words = head.split(' ');
  const last = words[words.length - 1];
  const parts = last.split('-');
  if (parts.length > 1 && parts[parts.length - 1].toLowerCase() === 'force') {
    parts[0] = inflect(parts[0]);
  } else {
    parts[parts.length - 1] = inflect(parts[parts.length - 1]);
  }
  words[words.length - 1] = parts.join('-');
  return `${words.join(' ')}${rest}`;
}

/**
 * The name in the number form for `count`: plural unless the amount is exactly 1 ("Cubic
 * Millimeter" -> "Cubic Millimeters", "Foot" -> "Feet", "Pound-force" -> "Pounds-force"), and a
 * name that is plural already in the singular for 1 ("Bits per second" -> "Bit per second").
 * Case is kept.
 */
export function unitNameForCount(name: string, count: number): string {
  return inflectHead(name, Math.abs(count) === 1 ? singularWord : pluralWord);
}

/**
 * The name as it reads mid-sentence: ordinary capitalized words in lowercase, everything else as
 * written ("Tablespoon (US)" -> "tablespoon (US)", "British Thermal Unit" -> "British thermal
 * unit", "kWh per 100 km" and "BTU per hour" unchanged).
 */
export function unitNameInSentence(name: string): string {
  return name
    .split(/(\s+)/)
    .map((token) =>
      token
        .split('-')
        .map((part) => {
          const core = part.replace(/[()]/g, '');
          return /^[A-Z][a-z]+$/.test(core) && !PROPER_WORDS.has(core.toLowerCase()) ? part.toLowerCase() : part;
        })
        .join('-'),
    )
    .join('');
}
