import { unitData } from '@/lib/unit-data';
import type { UnitCategory, Unit, UnitData } from '@/types';
import { msg } from '@/i18n/translate';
import { ALL_SI_PREFIXES, matchSiPrefixToken } from '@/lib/si-prefixes';
import { getCategoryDefaultPair } from '@/lib/category-defaults';
import { CATEGORY_KEYWORDS } from '@/lib/category-keywords';
import { foldTypedCharacters } from '@/lib/notation-text';
import { unitNameInSentence } from '@/lib/unit-label';
import {
  WORD_CHAR,
  getFinderLocale,
  getFinderLocaleVersion,
  localeConnectorPattern,
  normalizeLocaleQuery,
} from '@/lib/finder-locale';

export type AliasEntry = {
  symbol: string;
  category: UnitCategory;
};

type AliasIndex = Map<string, AliasEntry[]>;

type ValueStrategy = 'explicit' | 'force-default' | 'preserve-existing';

type UnitParseSuccess = {
  ok: true;
  kind: 'unit';
  value: number;
  fromUnit: string;
  toUnit: string;
  category: UnitCategory;
  valueStrategy: ValueStrategy;
};

type SiPrefixParseSuccess = {
  ok: true;
  kind: 'si-prefix';
  value: number;
  fromPrefixSymbol: string;
  toPrefixSymbol: string;
  inputText: string;
  valueStrategy: ValueStrategy;
};

type CategoryParseSuccess = {
  ok: true;
  kind: 'category';
  category: UnitCategory;
};

export type ParseSuccess = UnitParseSuccess | SiPrefixParseSuccess | CategoryParseSuccess;
export type ParseResult = ParseSuccess | ParseFailure;
export type ParsedConversionPayload = ParseSuccess;

type ParseFailure = {
  ok: false;
  error: string;
  suggestions?: string[];
};

const CONNECTOR_GLOBAL_REGEX = /\b(to|into|in)\b/gi;
const CONNECTOR_WORDS = new Set(['to', 'into', 'in']);

// A "to" / "in" written against one of these characters is part of a unit symbol, not the
// connector: "lbf·in", "lb-in", "in-lb", "lb/in³", "in²", "in³". (\b alone treats all of them as
// word boundaries, which is what used to turn "5 in² to cm²" into "5 in | ² to cm²".)
// The combobox uses findConnectorMatches / stripConnectorWords too, so both finders agree.
const CONNECTOR_GLUE_BEFORE = new Set(['·', '-', '/']);
const CONNECTOR_GLUE_AFTER = new Set(['·', '-', '²', '³']);

const isGluedConnector = (text: string, index: number, length: number): boolean =>
  CONNECTOR_GLUE_BEFORE.has(text[index - 1] ?? '') ||
  CONNECTOR_GLUE_AFTER.has(text[index + length] ?? '');

// The chosen language's connectors ("na", "w", "do"), lowercase only, so a capital "W" stays the
// watt; bounded by letters of any script, since \b doesn't know ł or ó. Rebuilt when the language
// changes (finder-locale.ts).
let localeConnectorRegex: { version: number; regex: RegExp | null } | null = null;
function getLocaleConnectorRegex(): RegExp | null {
  const version = getFinderLocaleVersion();
  if (localeConnectorRegex?.version !== version) {
    const pattern = localeConnectorPattern();
    localeConnectorRegex = {
      version,
      regex: pattern ? new RegExp(`(^|[^${WORD_CHAR}])(${pattern})(?=$|[^${WORD_CHAR}])`, 'gu') : null,
    };
  }
  return localeConnectorRegex.regex;
}

function findLocaleConnectorMatches(text: string): Array<{ index: number; word: string }> {
  const regex = getLocaleConnectorRegex();
  if (!regex) return [];
  const matches: Array<{ index: number; word: string }> = [];
  for (const match of text.matchAll(regex)) {
    const index = (match.index ?? -1) + match[1].length;
    if (index < 0 || isGluedConnector(text, index, match[2].length)) continue;
    matches.push({ index, word: match[2] });
  }
  return matches;
}

/** The "to" / "into" / "in" connector words in `text`, skipping ones that belong to a unit symbol. */
export function findConnectorMatches(text: string): Array<{ index: number; word: string }> {
  const matches: Array<{ index: number; word: string }> = [];
  for (const match of text.matchAll(CONNECTOR_GLOBAL_REGEX)) {
    const index = match.index ?? -1;
    if (index < 0 || isGluedConnector(text, index, match[0].length)) continue;
    matches.push({ index, word: match[0] });
  }
  const localeMatches = findLocaleConnectorMatches(text);
  if (localeMatches.length === 0) return matches;
  return [...matches, ...localeMatches].sort((a, b) => a.index - b.index);
}

/** `text` without its English connector words only (the chosen language's stay). */
export function stripEnglishConnectorWords(text: string): string {
  return text.replace(CONNECTOR_GLOBAL_REGEX, (word: string, _connector: string, offset: number, whole: string) =>
    isGluedConnector(whole, offset, word.length) ? word : ' ',
  );
}

/** `text` with its connector words replaced by spaces; "in" inside a symbol ("lbf·in", "in²") is kept. */
export function stripConnectorWords(text: string): string {
  const english = stripEnglishConnectorWords(text);
  const regex = getLocaleConnectorRegex();
  if (!regex) return english;
  return english.replace(regex, (whole: string, before: string, word: string, offset: number, text: string) =>
    isGluedConnector(text, offset + before.length, word.length) ? whole : `${before} `,
  );
}

// Notations that only mean their unit typed in exactly this case, because the lowercase form is
// already another unit: "Mb/s" is megabits per second, while "MB/s" (and the all-lowercase
// "mb/s", which keeps its old meaning) is megabytes; "Cal" (food Calorie) is a kilocalorie, while
// "cal" is the small calorie. b = bit and B = byte (IEC 80000-13). Derived from the notations in
// unit-data.ts (see getNotationAliases), so a new clash is covered without editing this.
let cachedCaseExactNotationRules: Array<[RegExp, string]> | null = null;

function getCaseExactNotationRules(): Array<[RegExp, string]> {
  if (!cachedCaseExactNotationRules) {
    cachedCaseExactNotationRules = getNotationAliases()
      .filter((notation) => notation.exactCase)
      .map((notation) => [
        new RegExp(`(^|[\\s\\d.,(])${escapeRegex(notation.text)}(?=$|[\\s,;)])`, 'g'),
        `$1${notation.symbol}`,
      ]);
  }
  return cachedCaseExactNotationRules;
}

/** Rewrites the case-sensitive notations above to their unit symbol. Used by both finders. */
export function rewriteCaseExactNotations(text: string): string {
  return getCaseExactNotationRules().reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);
}

// SI prefixes are case-sensitive: m is milli (10⁻³), M is mega (10⁶). A listed unit typed with the
// other prefix and otherwise exactly ("mHz", "mJ/kg", "mB", "ML", "Ms", "MPa·s") is a unit
// SwapUnits doesn't list, not the listed one 10⁹ times off, so the finder says so (the compound
// converter has these units). Derived from the data: every symbol whose name starts a word with
// mega/milli and whose rest is a unit of the same category (itself or with another prefix: "kJ/L"
// for MJ/L), with its notations, keyboard forms and powers typed as digits. Unchanged: text with no
// capital to go by ("mhz", "mbps", "500ml"), units that only start with an m (min, mi, mph, mmHg,
// MiB), and pairs both listed (mW and MW, resolved by exact case).
type PrefixCaseForm = { pattern: RegExp; message: string; info: UnlistedSymbolInfo };
/** What a refused m/M form stands for, so the message can be written in another language. */
export type UnlistedSymbolInfo = { typed: string; prefix: 'm' | 'M'; category: UnitCategory; symbol: string; name: string };
let cachedPrefixCaseForms: PrefixCaseForm[] | null = null;

const OTHER_PREFIX: Record<string, { letter: string; word: string; rule: string }> = {
  m: { letter: 'M', word: 'mega', rule: 'a capital M is mega, 10⁶' },
  M: { letter: 'm', word: 'milli', rule: 'a lowercase m is milli, 10⁻³' },
};

function getPrefixCaseForms(): PrefixCaseForm[] {
  if (cachedPrefixCaseForms) return cachedPrefixCaseForms;
  const texts = (units: Unit[]) => units.flatMap((unit) => [unit.symbol, ...(unit.alsoWrittenAs ?? []).map((notation) => notation.text)]);
  const listed = new Set(texts(Object.values(unitData).flatMap(({ units }) => units as Unit[])));
  const otherPrefixes = ALL_SI_PREFIXES.map((prefix) => prefix.symbol).filter((symbol) => symbol !== 'm' && symbol !== 'M');
  const forms: PrefixCaseForm[] = [];
  (Object.entries(unitData) as Array<[UnitCategory, UnitData]>).forEach(([category, { units }]) => {
    if (category === 'SI Prefixes') return;
    const own = texts(units as Unit[]);
    (units as Unit[]).forEach((unit) => {
      const prefix = unit.symbol[0];
      const other = OTHER_PREFIX[prefix];
      const rest = unit.symbol.slice(1);
      if (!other || !rest || !/\b(mega|milli)/i.test(unit.name)) return;
      if (!own.some((text) => text === rest || otherPrefixes.some((symbol) => text === `${symbol}${rest}`))) return;
      const typed = [unit.symbol, ...(unit.alsoWrittenAs ?? []).map((notation) => notation.text).filter((text) => text.startsWith(prefix))]
        .map((text) => `${other.letter}${text.slice(1)}`)
        .filter((text) => !listed.has(text) && text !== text.toLowerCase());
      if (typed.length === 0) return;
      const variants = new Set(
        typed.flatMap(notationKeyboardForms).flatMap((text) => [
          text,
          text.replace(/²/g, '2').replace(/³/g, '3'),
          text.replace(/²/g, '^2').replace(/³/g, '^3'),
        ]),
      );
      const alternatives = Array.from(variants).sort((a, b) => b.length - a.length).map(escapeRegex).join('|');
      const typedName = unitNameInSentence(unit.name.replace(/\b(mega|milli)/i, (word) => (word[0] === word[0].toUpperCase() ? other.word[0].toUpperCase() + other.word.slice(1) : other.word)));
      forms.push({
        // "mPa s" is the millipascal second (a listed unit), not a millipascal.
        pattern: new RegExp(`(^|[\\s\\d.,(])(?:${alternatives})(?=$|[\\s,;)])(?!\\ss(?![A-Za-z]))`),
        message: `${typed[0]} means ${typedName}, which SwapUnits doesn't list (${other.rule}). ${unit.symbol} is ${unitNameInSentence(unit.name)}.`,
        info: { typed: typed[0], prefix: other.letter as 'm' | 'M', category, symbol: unit.symbol, name: unit.name },
      });
    });
  });
  cachedPrefixCaseForms = forms;
  return forms;
}

/** The message for a unit typed with the other m/M prefix in `text` ("5 mHz to Hz", "5 ML"), or null. */
export function findUnlistedExactSymbol(text: string): string | null {
  return getPrefixCaseForms().find((form) => form.pattern.test(text))?.message ?? null;
}

/** The parts of a findUnlistedExactSymbol message (the finder's parse error), or null for any other text. */
export function describeUnlistedExactSymbol(message: string): UnlistedSymbolInfo | null {
  return getPrefixCaseForms().find((form) => form.message === message)?.info ?? null;
}

// "m2" -> "m²", "ft^3" -> "ft³", but not the "e2" / "e3" of scientific notation ("1e3 g", "2.5e2"),
// which used to become "1e³" and stop the query from parsing. A replace callback instead of a
// lookbehind, which Safari < 16.4 can't parse.
const isExponentMarker = (letters: string, offset: number, whole: string): boolean =>
  letters.toLowerCase() === 'e' && /[\d.]/.test(whole[offset - 1] ?? '');

/** Turns "m2"/"m^2" into "m²" and "m3"/"m^3" into "m³". Used by both finders. */
export function toSuperscriptPowers(text: string): string {
  return text
    .replace(/([a-z]+)\^?2(?=\s|$|[^0-9])/gi, (match: string, letters: string, offset: number, whole: string) =>
      isExponentMarker(letters, offset, whole) ? match : `${letters}²`,
    )
    .replace(/([a-z]+)\^?3(?=\s|$|[^0-9])/gi, (match: string, letters: string, offset: number, whole: string) =>
      isExponentMarker(letters, offset, whole) ? match : `${letters}³`,
    );
}

/**
 * Spaces out connector words glued to numbers or symbols ("5mto ft" -> "5m to ft") without
 * splitting a unit symbol that contains "in" ("lbf·in", "in-lb", "in²", "lb/in³"). Shared by the
 * parser's normalizeQuery and the combobox's normalizeInput.
 */
export function spaceConnectorWords(text: string): string {
  return text.replace(
    /(^|[^a-zA-Z°µμ·\-/])(to|into|in)(?=$|[^a-zA-Z°µμ·\-²³])/gi,
    '$1 $2 ',
  );
}
const STOP_WORDS = [
  'convert',
  'please',
  'me',
  'for',
  'how much is',
  'how much',
  'how many',
  'calculate',
  'calc',
  'what is',
  "what's",
  'whats',
  'the value of',
  'value of',
  'value',
  'amount of',
  'amount',
];

const SUPERSCRIPT_DIGIT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
};

const EXTRA_UNIT_SYNONYMS: Record<string, string[]> = {
  'MPG (US)': ['mpg', 'mpg us', 'mpg (us)', 'mpg-us', 'mpgus'],
  'MPG (UK)': ['mpg uk', 'mpg(uk)', 'mpg-uk', 'imperial mpg', 'uk mpg', 'mpg', 'mile per imperial gallon', 'miles per imperial gallon'],
  USD: ['usd', 'us dollar', 'us dollars', 'dollar', 'dollars'],
  EUR: ['eur', 'euro', 'euros'],
  GBP: ['gbp', 'pound', 'pounds', 'british pound', 'sterling'],
  CHF: ['chf', 'swiss franc', 'swiss francs'],
  JPY: ['jpy', 'yen', 'japanese yen'],
  PLN: ['pln', 'zloty', 'złoty', 'zł'],
  CAD: ['cad', 'canadian dollar', 'canadian dollars'],
  AUD: ['aud', 'australian dollar', 'australian dollars'],
  NZD: ['nzd', 'new zealand dollar', 'new zealand dollars'],
  SEK: ['sek', 'swedish krona', 'swedish kronor'],
  NOK: ['nok', 'norwegian krone', 'norwegian kroner'],
  DKK: ['dkk', 'danish krone', 'danish kroner'],
  kg: ['kilogram', 'kilograms', 'kilo', 'kilos'],
  g: ['gram', 'grams'],
  mg: ['milligram', 'milligrams'],
  lb: ['pound', 'pounds', 'lbs'],
  oz: ['ounce', 'ounces'],
  mi: ['mile', 'miles'],
  ft: ['foot', 'feet'],
  yd: ['yard', 'yards'],
  in: ['inch', 'inches'],
  km: ['kilometer', 'kilometers', 'kilometre', 'kilometres'],
  m: ['meter', 'meters', 'metre', 'metres'],
  cm: ['centimeter', 'centimeters', 'centimetre', 'centimetres'],
  mm: ['millimeter', 'millimeters', 'millimetre', 'millimetres'],
  L: ['liter', 'liters', 'litre', 'litres'],
  mL: ['milliliter', 'milliliters', 'millilitre', 'millilitres'],
  min: ['minute', 'minutes', 'mins'],
  s: ['sec', 'secs'],
  h: ['hr', 'hrs'],
  a: ['yr', 'yrs'],
  '°C': ['celsius', 'centigrade', 'c', 'deg c', 'degc', 'c deg', 'c-degree'],
  '°F': ['fahrenheit', 'f', 'deg f', 'degf', 'f deg', 'f-degree'],
  'm/s': ['meter per second', 'meters per second', 'metre per second', 'metres per second'],
  'km/h': ['kilometer per hour', 'kilometers per hour', 'kilometre per hour', 'kilometres per hour'],
  'mph': ['mile per hour', 'miles per hour'],
  'BTU': ['british thermal unit', 'british thermal units'],
  '\u00B5m': ['micrometer', 'micrometers', 'micrometre', 'micrometres', 'micron', 'microns', 'um'],
  '\u00B5s': ['microsecond', 'microseconds', 'us'],
  'm\u00B2': ['square meter', 'square meters', 'square metre', 'square metres', 'sq meter', 'sq meters', 'sqm', 'm2'],
  'cm\u00B2': ['square centimeter', 'square centimeters', 'square centimetre', 'square centimetres', 'cm2'],
  'mm\u00B2': ['square millimeter', 'square millimeters', 'square millimetre', 'square millimetres', 'mm2'],
  'ft\u00B2': ['square foot', 'square feet', 'ft2', 'sq ft'],
  'in\u00B2': ['square inch', 'square inches', 'in2', 'sq in'],
  'm\u00B3': ['cubic meter', 'cubic meters', 'cubic metre', 'cubic metres', 'm3'],
  'cm\u00B3': ['cubic centimeter', 'cubic centimeters', 'cubic centimetre', 'cubic centimetres', 'cm3'],
  'mm\u00B3': ['cubic millimeter', 'cubic millimeters', 'cubic millimetre', 'cubic millimetres', 'mm3'],
  'ft\u00B3': ['cubic foot', 'cubic feet', 'ft3', 'cu ft'],
  t: ['metric ton', 'metric tons', 'tonne', 'tonnes', 'ton', 'tons'],
  'Wh/km': [
    'wh per km',
    'wh per kilometer',
    'wh per kilometre',
    'watt hour per km',
    'watt hours per km',
    'watt-hour per kilometer',
    'watt-hours per kilometer',
    'watt hour per kilometer',
    'watt hour per kilometre',
    'watt hours per kilometre',
  ],
  'Wh/mi': [
    'wh per mi',
    'wh per mile',
    'watt hour per mile',
    'watt hours per mile',
    'watt-hour per mile',
    'watt-hours per mile',
  ],
  // Mass. No "us ..." aliases: a standalone "us" is read as microseconds (µs).
  'ton (UK)': ['uk ton', 'uk tons', 'imperial ton', 'imperial tons'],
  // Volume. Plain "fluid ounce" / "pint" / "gallon" mean the US units; the imperial ones are
  // named "Imperial ..." (see unit-data.ts) so they don't share those aliases.
  'in³': ['cubic inch', 'cubic inches', 'in3', 'cu in'],
  'yd³': ['cubic yard', 'cubic yards', 'yd3', 'cu yd'],
  tsp: ['teaspoon', 'teaspoons'],
  tbsp: ['tablespoon', 'tablespoons', 'tbs'],
  'fl oz': ['floz', 'fl. oz', 'fluid ounce', 'fluid ounces'],
  cup: ['cup', 'cups'],
  pt: ['pint', 'pints'],
  qt: ['quart', 'quarts'],
  'fl oz (UK)': ['uk fl oz', 'fl oz uk', 'imperial fl oz', 'uk fluid ounce', 'uk fluid ounces'],
  'pt (UK)': ['uk pint', 'uk pints', 'pint uk', 'pt uk'],
  'gal (UK)': ['uk gallon', 'uk gallons', 'gallon uk', 'gal uk'],
  // Pressure
  mmHg: ['mm hg', 'millimeters of mercury', 'millimetres of mercury', 'millimetre of mercury'],
  inHg: ['in hg', 'inches of mercury'],
  hPa: ['hectopascals'],
  mbar: ['millibars'],
  // Energy. The plain word "calorie(s)" means kcal (see EVERYDAY_NAMES); cal is the small calorie.
  Wh: ['watt hour', 'watt hours', 'watt-hour', 'watt-hours'],
  eV: ['electron volt', 'electron volts', 'electron-volt', 'electron-volts'],
  thm: ['therm', 'therms'],
  // Speed
  'ft/s': ['foot per second', 'feet per second'],
  // Power
  hp: ['horsepower', 'bhp', 'mechanical horsepower'],
  PS: ['metric horsepower', 'metric hp', 'cv'],
  'BTU/h': ['btu per hour', 'btu/hr', 'btuh', 'btu/hour'],
  // Force
  kgf: ['kilogram force', 'kilograms-force', 'kilopond', 'kp'],
  lbf: ['pound force', 'pounds force', 'pounds-force', 'lb force'],
  // Torque. Written forms people actually use for the same unit ("Nm", "lb-ft", "ft-lbs",
  // "in-lb", "kgm"); hyphen forms also get a spaced variant automatically.
  'N·m': ['nm', 'n m', 'n-m', 'n.m', 'newton meter', 'newton meters', 'newton metre', 'newton metres', 'newton-meter', 'newton-meters', 'newton-metre', 'newton-metres'],
  'N·cm': ['ncm', 'n cm', 'n-cm', 'newton centimeter', 'newton centimeters', 'newton centimetre', 'newton centimetres'],
  'kgf·m': ['kgm', 'kg m', 'kg-m', 'kgf m', 'kgf-m'],
  'kgf·cm': ['kgcm', 'kg cm', 'kg-cm', 'kgf cm', 'kgf-cm'],
  'lbf·ft': [
    'lb ft', 'lb-ft', 'lbft', 'lbs ft', 'lb·ft', 'lbf ft', 'lbf-ft',
    'ft lb', 'ft-lb', 'ftlb', 'ft lbs', 'ft-lbs', 'ft·lb', 'ft lbf', 'ft-lbf', 'ft·lbf',
    'foot pound', 'foot pounds', 'foot-pound', 'foot-pounds', 'pound foot', 'pound feet', 'pound-foot', 'pound-feet', 'pound-force feet',
  ],
  'lbf·in': [
    'lb in', 'lb-in', 'lbin', 'lbs in', 'lb·in', 'lbf in', 'lbf-in',
    'in lb', 'in-lb', 'inlb', 'in lbs', 'in-lbs', 'in·lb', 'in lbf', 'in-lbf', 'in·lbf',
    'inch pound', 'inch pounds', 'inch-pound', 'inch-pounds', 'pound inch', 'pound inches', 'pound-inch', 'pound-inches', 'pound-force inches',
  ],
  'ozf·in': ['oz in', 'oz-in', 'ozin', 'oz·in', 'ozf in', 'ozf-in', 'in oz', 'in-oz', 'inch ounce', 'inch ounces', 'ounce inch', 'ounce inches', 'ounce-inch', 'ounce-inches'],
  // Density
  'kg/m³': ['kg per m³', 'kilograms per cubic meter', 'kilograms per cubic metre', 'kilogram per cubic metre'],
  'g/cm³': ['g/cc', 'g per cm³', 'grams per cubic centimeter', 'grams per cubic centimetre', 'gram per cubic centimetre'],
  'g/mL': ['g per ml', 'grams per milliliter', 'grams per millilitre', 'gram per millilitre'],
  'kg/L': ['kg per l', 'kilograms per liter', 'kilograms per litre', 'kilogram per litre'],
  'g/L': ['g per l', 'grams per liter', 'grams per litre', 'gram per litre'],
  'lb/ft³': ['lb per ft³', 'lbs/ft³', 'lb/cu ft', 'pcf', 'pounds per cubic foot'],
  'lb/in³': ['lb per in³', 'lbs/in³', 'pounds per cubic inch'],
  'lb/gal': ['lb per gal', 'lbs/gal', 'pounds per gallon'],
  // Angle, acceleration, flow, ratio, typography
  arcmin: ['arcminutes', 'arc minute', 'arc minutes', 'minute of arc', 'minutes of arc'],
  arcsec: ['arcseconds', 'arc second', 'arc seconds', 'second of arc', 'seconds of arc'],
  turn: ['turns', 'revolution', 'revolutions'],
  // A bare "g" stays the gram; "5 g to m/s²" reads it as standard gravity by context.
  'g₀': ['g0', 'gn', 'g-force', 'g force', 'gee', 'gees', 'g'],
  // Gallons on SwapUnits are US gallons unless marked UK, so GPM and GPH are US here too.
  'gal/min': ['gpm'],
  'gal/h': ['gph'],
  fc: ['footcandle', 'footcandles', 'foot candle', 'foot candles'],
  '%': ['percentage', 'pct', 'per cent'],
  '‰': ['permille', 'per mil'],
  px: ['pixel', 'pixels'],
  // Pascal seconds without the middle dot, the way they're typed ("mpa" alone stays MPa).
  'Pa·s': notationKeyboardForms('pa·s'),
  'mPa·s': notationKeyboardForms('mpa·s'),
  // Electrical units by their everyday names ("amps", "megohm", "mho" for the siemens), and the nit.
  A: ['amp', 'amps'],
  mA: ['milliamp', 'milliamps'],
  µA: ['microamp', 'microamps'],
  kA: ['kiloamp', 'kiloamps'],
  kΩ: ['kilohm', 'kilohms'],
  MΩ: ['megohm', 'megohms'],
  S: ['mho', 'mhos'],
  Ah: ['amp-hour', 'amp-hours'],
  mAh: ['milliamp-hour', 'milliamp-hours'],
  'cd/m²': ['nit', 'nits'],
  fL: ['footlambert', 'footlamberts'],
  'lb-mol': ['lbmol', 'lbmole'],
  // Temperature differences ("delta C"), and R-values by name. A bare "R-value" means US units in
  // the US but m²·K/W in Australia, so only the marked names are aliases.
  'ΔK': ['delta k', 'delta kelvin'],
  'Δ°C': ['delta °c', 'delta c', 'delta celsius', 'Δc'],
  'Δ°F': ['delta °f', 'delta f', 'delta fahrenheit', 'Δf'],
  'Δ°R': ['delta °r', 'delta r', 'delta rankine', 'Δr'],
  'm²·K/W': ['rsi', 'r-value (si)', 'si r-value'],
  'ft²·°F·h/BTU': ['r-value (us)', 'us r-value'],
};

// Everyday names that aren't the start of the unit's own name, with the hint the finder shows
// when one is typed. On food labels "calories" are kilocalories, and that's what nearly everyone
// typing the word means, so it's kcal here; the small calorie answers to "cal" and "small
// calorie". Aliases, and also names the finder list matches by prefix ("5 calo").
const EVERYDAY_NAMES: Record<string, { names: string[]; hint: string }> = {
  kcal: {
    names: ['calorie', 'calories', 'food calorie', 'food calories'],
    hint: msg('(food); type cal for the small calorie'),
  },
};

/** The hints above, which the dropdown translates inside a row's note. */
export const EVERYDAY_NAME_HINTS = Object.values(EVERYDAY_NAMES).map((entry) => entry.hint);

/** The finder hint for a unit typed as one of its everyday names ("calories" for kcal), or null. */
export function getEverydayNameHint(symbol: string, typed: string): string | null {
  const entry = EVERYDAY_NAMES[symbol];
  return entry && entry.names.includes(typed.trim().toLowerCase()) ? entry.hint : null;
}

// The ways each word of an "X per Y" unit name is written, applied word by word, so "Liter per
// 100 km" also answers to "liters per 100 kilometres" and "l per 100 km", and "Mile per Gallon"
// to "miles per gallon" and "mi per gal". Only exact forms of the same word: plural and British
// spelling (words), and the unit's symbol (symbols). No "in" for inch: it's a connector word.
const PER_NAME_WORD_FORMS: Array<{ words: string[]; symbols: string[] }> = [
  { words: ['liter', 'liters', 'litre', 'litres'], symbols: ['l'] },
  { words: ['milliliter', 'milliliters', 'millilitre', 'millilitres'], symbols: ['ml'] },
  { words: ['kilometer', 'kilometers', 'kilometre', 'kilometres'], symbols: ['km'] },
  { words: ['meter', 'meters', 'metre', 'metres'], symbols: ['m'] },
  { words: ['centimeter', 'centimeters', 'centimetre', 'centimetres'], symbols: ['cm'] },
  { words: ['mile', 'miles'], symbols: ['mi'] },
  { words: ['foot', 'feet'], symbols: ['ft'] },
  { words: ['inch', 'inches'], symbols: [] },
  { words: ['gallon', 'gallons'], symbols: ['gal'] },
  { words: ['hour', 'hours'], symbols: ['hr', 'h'] },
  { words: ['second', 'seconds'], symbols: ['sec', 's'] },
  { words: ['kilogram', 'kilograms'], symbols: ['kg'] },
  { words: ['gram', 'grams'], symbols: ['g'] },
  { words: ['pound', 'pounds'], symbols: ['lb', 'lbs'] },
  { words: ['kilowatt hour', 'kilowatt hours', 'kilowatt-hour', 'kilowatt-hours'], symbols: ['kwh'] },
  { words: ['watt-hour', 'watt-hours', 'watt hour', 'watt hours'], symbols: ['wh'] },
  { words: ['minute', 'minutes'], symbols: ['min'] },
  { words: ['radian', 'radians'], symbols: ['rad'] },
  { words: ['revolution', 'revolutions'], symbols: ['rev'] },
  { words: ['degree', 'degrees'], symbols: ['deg'] },
];
const PER_WORD_FORMS = new Map<string, string[]>();
PER_NAME_WORD_FORMS.forEach(({ words, symbols }) => {
  const forms = [...words, ...symbols];
  forms.forEach((form) => PER_WORD_FORMS.set(form, forms));
});
// A name form starting with a symbol ("lb per square inch") is an alias, but not a name the
// finder list matches by prefix: "l" would otherwise find psi.
const PER_NAME_SYMBOLS = new Set(PER_NAME_WORD_FORMS.flatMap(({ symbols }) => symbols));

/**
 * The other ways of writing an "X per Y" name, lowercase: each word in its listed forms, and the
 * word before "per" (the thing counted) also as singular/plural when it isn't listed ("bits per
 * second" -> "bit per second"). Empty for a name without "per".
 */
function perNameForms(name: string): string[] {
  const words = name.toLowerCase().replace(/\s+/g, ' ').trim().split(' ');
  const perIndex = words.indexOf('per');
  if (perIndex <= 0 || perIndex === words.length - 1) return [];
  const choices = words.map((word, index) => {
    if (index === perIndex) return [word];
    const listed = PER_WORD_FORMS.get(word);
    if (listed) return listed;
    if (index !== perIndex - 1) return [word];
    return word.endsWith('s') ? [word, word.slice(0, -1)] : [word, `${word}s`];
  });
  return choices.reduce<string[]>(
    (forms, options) => forms.flatMap((start) => options.map((option) => (start ? `${start} ${option}` : option))),
    [''],
  );
}

/** A unit name without its bracketed part ("mile per gallon (us)" -> "mile per gallon"). */
export function withoutBrackets(name: string): string {
  return name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Every other way of writing a unit's (lowercase) name: the forms of an "X per Y" name, with and
 * without its bracket ("miles per gallon", "miles per gallon uk"), and its everyday names.
 */
function nameVariants(lowerName: string, symbol: string): string[] {
  const bare = withoutBrackets(lowerName);
  const sources = new Set([lowerName, bare]);
  const bracket = lowerName.match(/\(([^)]+)\)/);
  // Not "(us)" without brackets: a standalone "us" is read as microseconds.
  if (bracket && bracket[1].trim() !== 'us') sources.add(`${bare} ${bracket[1].trim()}`);
  const variants = new Set<string>();
  sources.forEach((source) => perNameForms(source).forEach((form) => variants.add(form)));
  (EVERYDAY_NAMES[symbol]?.names ?? []).forEach((name) => variants.add(name));
  return Array.from(variants);
}

const unitNameFormsCache = new Map<string, string[]>();

/**
 * The lowercase names the finder list matches a unit by prefix: its own name, the other forms
 * of an "X per Y" name that start with a word ("miles per gallon", not "mi per gal") and its
 * everyday names ("calorie" for kcal). The same array for every call with that unit.
 */
export function getUnitNameForms(unit: Pick<Unit, 'name' | 'symbol'>): string[] {
  const key = `${unit.symbol}\u0000${unit.name}`;
  const cached = unitNameFormsCache.get(key);
  if (cached) return cached;
  const lowerName = unit.name.toLowerCase();
  const ownFirstWord = lowerName.split(' ')[0];
  const forms = new Set<string>([lowerName]);
  nameVariants(lowerName, unit.symbol).forEach((form) => {
    const firstWord = form.split(' ')[0];
    if (firstWord === ownFirstWord || !PER_NAME_SYMBOLS.has(firstWord)) forms.add(form);
  });
  const list = Array.from(forms);
  unitNameFormsCache.set(key, list);
  return list;
}

// What a value with one unit converts to ("5 min" -> s), per category: the other system's counterpart
// (cm -> in, lb -> kg), the next unit up (min -> s) or the unit's popular pair. A unit without an entry
// takes its category's default pair. Keyed by category because symbols repeat across categories (h, d
// and a are also SI prefixes). The /units pages show these for units without a popular pair (allPresets).
const UNIT_SPECIFIC_TARGETS: Partial<Record<UnitCategory, Record<string, string[]>>> = {
  'Length': {
    'nm': ['µm'],
    'µm': ['mm'],
    'mm': ['in'],
    'cm': ['in'],
    'in': ['cm'],
    'yd': ['m'],
    'km': ['mi'],
    'mi': ['km'],
  },
  'Mass': {
    'g': ['oz'],
    'lb': ['kg'],
    'kg': ['lb'],
    'st': ['kg'],
    'ton (US)': ['t'],
    't': ['ton (US)'],
    'ton (UK)': ['t'],
  },
  'Temperature': {
    'K': ['°C'],
  },
  'Time': {
    'fs': ['ps'],
    'ps': ['ns'],
    'ns': ['µs'],
    'µs': ['ms'],
    'min': ['s'],
    'h': ['min'],
    'd': ['h'],
    'a': ['d'],
  },
  'Pressure': {
    'hPa': ['inHg'],
    'mbar': ['inHg'],
    'Torr': ['Pa'],
    'mmHg': ['kPa'],
    'kPa': ['psi'],
    'inHg': ['hPa'],
    'psi': ['kPa'],
    'bar': ['psi'],
    'atm': ['psi'],
    'MPa': ['psi'],
  },
  'Area': {
    'mm²': ['in²'],
    'cm²': ['in²'],
    'in²': ['cm²'],
    'yd²': ['m²'],
    'acre': ['m²'],
    'ha': ['acre'],
    'km²': ['mi²'],
    'mi²': ['km²'],
  },
  'Volume': {
    'tsp': ['mL'],
    'tbsp': ['mL'],
    'in³': ['cm³'],
    'fl oz (UK)': ['mL'],
    'fl oz': ['mL'],
    'cup': ['mL'],
    'pt': ['mL'],
    'pt (UK)': ['mL'],
    'qt': ['L'],
    'L': ['gal'],
    'gal': ['L'],
    'gal (UK)': ['L'],
    'ft³': ['m³'],
    'yd³': ['m³'],
    'm³': ['ft³'],
  },
  'Energy': {
    'eV': ['J'],
    'cal': ['J'],
    'kJ': ['kcal'],
    'Wh': ['J'],
    'MJ': ['kWh'],
    'thm': ['kWh'],
  },
  'Speed': {
    'km/h': ['mph'],
    'ft/s': ['m/s'],
  },
  'Power': {
    'mW': ['W'],
    'BTU/h': ['W'],
    'PS': ['kW', 'hp'],
    'hp': ['kW'],
    'MW': ['kW'],
    'GW': ['MW'],
  },
  'Force': {
    'dyn': ['N'],
    'N': ['lbf'],
    'lbf': ['N'],
    'kgf': ['N'],
    'kN': ['lbf'],
    'kip': ['kN'],
  },
  'Torque': {
    'ozf·in': ['N·cm'],
    'N·cm': ['lbf·in'],
    'kgf·cm': ['N·m'],
    'lbf·in': ['N·m'],
    'N·m': ['lbf·ft'],
    'lbf·ft': ['N·m'],
    'kgf·m': ['N·m'],
  },
  'Density': {
    'kg/m³': ['g/cm³'],
    'lb/ft³': ['kg/m³'],
    'lb/gal': ['kg/L'],
    'kg/L': ['lb/gal'],
    'lb/in³': ['g/cm³'],
  },
  'Fuel Economy': {
    'L/100km': ['L/100mi', 'MPG (US)', 'MPG (UK)', 'km/L'],
    'L/100mi': ['L/100km', 'MPG (US)', 'MPG (UK)', 'km/L'],
    'MPG (US)': ['L/100km', 'km/L'],
    'MPG (UK)': ['L/100km', 'km/L'],
    // MPGe equals MPG (US) numerically, so a bare "100 mpge" goes to EPA's companion EV metric.
    'MPGe': ['kWh/100mi', 'kWh/100km', 'mi/kWh'],
    'km/kWh': ['kWh/100km'],
    'mi/kWh': ['kWh/100km'],
    'kWh/100km': ['km/kWh', 'kWh/100mi'],
    'kWh/100mi': ['mi/kWh', 'kWh/100km'],
    'Wh/km': ['Wh/mi', 'mi/kWh'],
    'Wh/mi': ['Wh/km', 'km/kWh'],
  },
  'Data Storage': {
    'B': ['KB'],
    'KiB': ['KB'],
    'MiB': ['MB'],
    'GiB': ['GB'],
    'TB': ['GB'],
    'TiB': ['TB'],
  },
  'Data Transfer Rate': {
    'bps': ['B/s'],
    'B/s': ['bps'],
    'Kbps': ['KB/s'],
    'KB/s': ['Kbps'],
  },
  // BTC to the category's default pair (USD); a satoshi amount to BTC, as before the currencies.
  'Bitcoin': {
    'sat': ['BTC'],
  },
  'Angle': {
    'mrad': ['°'],
    'arcmin': ['°'],
    'arcsec': ['arcmin'],
    'gon': ['°'],
    'turn': ['°'],
    'mil (NATO)': ['°'],
  },
  'Angular Velocity': {
    '°/s': ['rpm'],
    'rev/s': ['rpm'],
  },
  'Frequency': {
    'kHz': ['Hz'],
    'MHz': ['kHz'],
    'GHz': ['MHz'],
    'THz': ['GHz'],
  },
  'Flow Rate': {
    'L/s': ['L/min'],
    'L/h': ['L/min'],
    'mL/min': ['L/min'],
    'm³/h': ['ft³/min'],
    'ft³/min': ['m³/h'],
    'm³/s': ['m³/h'],
    'ft³/s': ['m³/s'],
    'gal/h': ['L/h'],
    'gal (UK)/min': ['L/min'],
    'bbl/d': ['m³/h'],
  },
  'Mass Flow Rate': {
    'kg/s': ['lb/s'],
    'lb/s': ['kg/s'],
    'kg/min': ['lb/min'],
    'lb/min': ['kg/min'],
    'g/s': ['kg/h'],
    't/h': ['kg/h'],
  },
  'Illuminance': {
    'klx': ['lx'],
  },
  'Ratio': {
    '‰': ['%'],
    'bp': ['%'],
  },
  'Typography': {
    'Q': ['mm'],
  },
  'Dynamic Viscosity': {
    'mPa·s': ['Pa·s'],
  },
  'Kinematic Viscosity': {
    'St': ['cSt'],
    'mm²/s': ['cSt'],
    'cm²/s': ['cSt'],
    'in²/s': ['cSt'],
  },
  'Temperature Difference': {
    'Δ°R': ['ΔK'],
  },
  'Heat Flux': {
    'kcal/(h·m²)': ['W/m²'],
    'W/cm²': ['W/m²'],
  },
  'Thermal Conductivity': {
    'mW/(m·K)': ['BTU·in/(h·ft²·°F)'],
    'kcal/(h·m·°C)': ['W/(m·K)'],
    'cal/(s·cm·°C)': ['W/(m·K)'],
  },
  'Heat Transfer Coefficient': {
    'kcal/(h·m²·°C)': ['W/(m²·K)'],
    'cal/(s·cm²·°C)': ['W/(m²·K)'],
  },
  'Thermal Insulance': {
    'clo': ['tog'],
    'tog': ['clo'],
  },
  'Specific Heat Capacity': {
    'J/(kg·K)': ['kJ/(kg·K)'],
    'cal/(g·°C)': ['kJ/(kg·K)'],
  },
  'Specific Energy': {
    'kWh/kg': ['MJ/kg'],
    'Wh/kg': ['kJ/kg'],
    'J/kg': ['kJ/kg'],
    'kcal/kg': ['kJ/kg'],
  },
  'Energy Density': {
    'kWh/m³': ['MJ/m³'],
    'kWh/L': ['MJ/L'],
    'BTU/gal': ['MJ/L'],
    'J/m³': ['MJ/m³'],
  },
  'Linear Density': {
    'kg/m': ['lb/ft'],
    'lb/ft': ['kg/m'],
    'lb/in': ['kg/m'],
    'g/m': ['tex'],
    'tex': ['den'],
  },
  'Surface Density': {
    'kg/m²': ['lb/ft²'],
    'lb/ft²': ['kg/m²'],
    'oz/ft²': ['g/m²'],
  },
  'Electric Current': {
    'kA': ['A'],
    'nA': ['µA'],
  },
  'Voltage': {
    'V': ['mV'],
    'µV': ['mV'],
    'MV': ['kV'],
  },
  'Resistance': {
    'MΩ': ['kΩ'],
    'GΩ': ['MΩ'],
    'µΩ': ['mΩ'],
  },
  'Electric Charge': {
    'C': ['mAh'],
    'mC': ['C'],
    'µC': ['mC'],
    'nC': ['µC'],
    'pC': ['nC'],
  },
  'Capacitance': {
    'F': ['µF'],
    'mF': ['µF'],
  },
  'Inductance': {
    'H': ['mH'],
  },
  'Conductance': {
    'nS': ['µS'],
  },
  'Electrical Conductivity': {
    'mS/m': ['µS/cm'],
    'dS/m': ['µS/cm'],
  },
  'Magnetic Flux Density': {
    'µT': ['mG'],
    'mG': ['µT'],
    'nT': ['µT'],
    'kG': ['T'],
  },
  'Magnetic Field Strength': {
    'kA/m': ['Oe'],
  },
  'Magnetic Flux': {
    'mWb': ['Wb'],
  },
  'Luminance': {
    'sb': ['cd/m²'],
    'La': ['cd/m²'],
  },
  'Radioactivity': {
    'Ci': ['GBq'],
    'GBq': ['Ci'],
    'TBq': ['Ci'],
    'µCi': ['kBq'],
    'kBq': ['µCi'],
    'nCi': ['kBq'],
    'pCi': ['Bq'],
    'Bq': ['pCi'],
    'dpm': ['Bq'],
  },
  'Absorbed Dose': {
    'cGy': ['Gy'],
    'mGy': ['mrad'],
    'µGy': ['mGy'],
    'mrad': ['mGy'],
  },
  'Equivalent Dose': {
    'Sv': ['rem'],
    'rem': ['Sv'],
    'µSv': ['mSv'],
  },
  'Radiation Exposure': {
    'mR': ['R'],
    'µR': ['mR'],
    'mC/kg': ['R'],
  },
  'Dose Rate': {
    'mSv/h': ['µSv/h'],
    'Sv/h': ['mSv/h'],
  },
  'Amount of Substance': {
    'kmol': ['lb-mol'],
    'lb-mol': ['kmol'],
    'nmol': ['µmol'],
  },
  'Molar Concentration': {
    'nmol/L': ['µmol/L'],
    'mol/m³': ['mol/L'],
  },
  'Mass Concentration': {
    'g/dL': ['g/L'],
    'g/L': ['g/dL'],
  },
};

const TEMPERATURE_DEGREE_SYNONYMS: Record<string, string[]> = {
  '°C': [
    'degree celsius',
    'degrees celsius',
    'degree centigrade',
    'degrees centigrade',
    'degree °c',
    'degrees °c',
    'degree c',
    'degrees c',
    'deg c',
    'deg. c',
    'deg. °c',
    'deg °c',
  ],
  '°F': [
    'degree fahrenheit',
    'degrees fahrenheit',
    'degree °f',
    'degrees °f',
    'degree f',
    'degrees f',
    'deg f',
    'deg. f',
    'deg. °f',
    'deg °f',
  ],
};

type CompoundStep = { symbol: string; token: string };
type CompoundChainDef = { category: UnitCategory; steps: CompoundStep[]; requiredSteps: number };

const COMPOUND_NUMBER_TOKEN = '-?\\d+(?:\\.\\d+)?';

// Mixed-unit input, e.g. "5 ft 7 in" or "1 h 32 min 15 sec". Deliberately abbreviation-only
// (no "feet"/"inches"/"hours" word forms) to keep the grammar small and unambiguous - each
// chain must match a contiguous prefix starting from its largest unit, in order.
const COMPOUND_CHAINS: CompoundChainDef[] = [
  {
    category: 'Length' as UnitCategory,
    steps: [
      { symbol: 'ft', token: 'ft' },
      { symbol: 'in', token: 'in' },
    ],
    requiredSteps: 2,
  },
  {
    category: 'Mass' as UnitCategory,
    steps: [
      { symbol: 'lb', token: 'lb' },
      { symbol: 'oz', token: 'oz' },
    ],
    requiredSteps: 2,
  },
  {
    category: 'Time' as UnitCategory,
    steps: [
      { symbol: 'h', token: 'h' },
      { symbol: 'min', token: 'min' },
      { symbol: 's', token: 'sec' },
    ],
    requiredSteps: 2,
  },
];

let cachedAliasIndex: AliasIndex | null = null;
let cachedCategoryAliasMap: Map<string, UnitCategory> | null = null;

/** The English index: symbols, names, aliases and notations. Case-exact rules derive from it alone. */
function getBaseAliasIndex(): AliasIndex {
  if (!cachedAliasIndex) {
    cachedAliasIndex = buildAliasIndex();
  }
  return cachedAliasIndex;
}

// With a language chosen, its unit names come first (finder-locale.ts): a translated word that is
// also an English alias or symbol of another unit means the translated unit by default, and the
// English reading comes by context. A translated form that English already reads the same way
// changes nothing.
let cachedLocaleAliasIndex: { version: number; index: AliasIndex } | null = null;
function getAliasIndex(): AliasIndex {
  const locale = getFinderLocale();
  if (!locale) return getBaseAliasIndex();
  const version = getFinderLocaleVersion();
  if (cachedLocaleAliasIndex?.version !== version) {
    const base = getBaseAliasIndex();
    const index: AliasIndex = new Map(Array.from(base, ([key, entries]) => [key, [...entries]]));
    locale.aliases.forEach(({ alias, symbol, category }) => {
      const key = normalizeAlias(alias);
      const entries = index.get(key) ?? [];
      if (entries.some((entry) => entry.symbol === symbol && entry.category === category)) return;
      const entry = { symbol, category: category as UnitCategory };
      // Before the English readings, after earlier translated ones (unit-data order among themselves).
      const english = base.get(key) ?? [];
      const firstEnglish = entries.findIndex((other) => english.includes(other));
      index.set(key, firstEnglish < 0 ? [...entries, entry] : [...entries.slice(0, firstEnglish), entry, ...entries.slice(firstEnglish)]);
    });
    cachedLocaleAliasIndex = { version, index };
  }
  return cachedLocaleAliasIndex.index;
}

let cachedLocaleCategoryAliasMap: { version: number; map: Map<string, UnitCategory> } | null = null;
function getCategoryAliasMap(): Map<string, UnitCategory> {
  const locale = getFinderLocale();
  if (!locale) return getBaseCategoryAliasMap();
  const version = getFinderLocaleVersion();
  if (cachedLocaleCategoryAliasMap?.version !== version) {
    const map = new Map(getBaseCategoryAliasMap());
    locale.categoryAliases.forEach(({ alias, category }) => {
      if (!map.has(alias)) map.set(alias, category as UnitCategory);
    });
    cachedLocaleCategoryAliasMap = { version, map };
  }
  return cachedLocaleCategoryAliasMap.map;
}

function getBaseCategoryAliasMap(): Map<string, UnitCategory> {
  if (cachedCategoryAliasMap) {
    return cachedCategoryAliasMap;
  }

  const map = new Map<string, UnitCategory>();
  (Object.keys(unitData) as UnitCategory[]).forEach((category) => {
    const categoryName = unitData[category]?.name ?? category;
    const aliases = new Set<string>([
      category,
      categoryName,
      ...(CATEGORY_KEYWORDS[category] ?? []),
    ]);
    aliases.forEach((alias) => {
      const key = alias.trim().toLowerCase();
      if (!key) return;
      map.set(key, category);
    });
  });

  cachedCategoryAliasMap = map;
  return map;
}

// Used by the finder UI to let a compound-shaped query ("5 ft 7 in") win over an
// autocomplete suggestion that happens to match one of its tokens by prefix (e.g. "ft to cm").
// Deliberately shape-only (matchAnyCompoundShape, not tryParseCompoundQuantity) - a compound
// value with an invalid explicit target ("5 ft 7 in to m2") must still win here, so the caller
// gets a chance to show the real "bad target" error instead of silently falling back to an
// unrelated auto-highlighted suggestion.
export function isCompoundQuantityQuery(rawQuery: string): boolean {
  return matchAnyCompoundShape(normalizeLocaleQuery(rawQuery)) !== null;
}

/**
 * A compound amount written with its units' symbols, "5 ft 7 in", "1 h 32 min" (English number
 * format), for showing what was typed as "5ft7in" or "5' 7\"" without collapsing it to 5.583 ft.
 * Null when the text isn't a compound amount, so it also answers isCompoundQuantityQuery.
 */
export function describeCompoundAmount(rawQuery: string): string | null {
  const shape = matchAnyCompoundShape(normalizeLocaleQuery(rawQuery));
  return shape ? shape.parts.map(({ symbol, amount }) => `${amount} ${symbol}`).join(' ') : null;
}

export function parseConversionQuery(query: string): ParseResult {
  if (!query || !query.trim()) {
    return { ok: false, error: 'Empty query' };
  }
  // The chosen language's number format and exact-case words ("1,5" -> "1.5"); English unchanged.
  const rawQuery = normalizeLocaleQuery(query);

  const unlistedSymbol = findUnlistedExactSymbol(rawQuery);
  if (unlistedSymbol) {
    return { ok: false, error: unlistedSymbol };
  }

  // Compound detection runs on the raw string, before normalizeQuery's cubic/square-unit
  // shorthand pass ("ft3" -> "ft³") gets a chance to eat an unspaced inches/oz/sec value
  // that happens to be exactly 2 or 3 (e.g. "5ft3in" would otherwise become "5ft³in").
  const rawCompoundResult = tryParseCompoundQuantity(rawQuery);
  if (rawCompoundResult) {
    return rawCompoundResult;
  }

  let normalized = normalizeQuery(rawQuery);
  normalized = normalized
    .replace(/\/\s+([a-zA-Z°µμ])/g, '/$1')
    .replace(/([a-zA-Z°µμ])\s+\/\s+(\d)/g, '$1/$2');
  const siDirectiveMatch = normalized.match(/^si\b/i);
  const hasSiDirective = Boolean(siDirectiveMatch);
  if (hasSiDirective) {
    normalized = normalized.slice(siDirectiveMatch![0].length).trim();
  }

  const valueMatch = normalized.match(
    /^(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/i,
  );

  let value = 1;
  let hasExplicitValue = false;
  if (valueMatch) {
    value = normalizeNumberToken(valueMatch[1]);
    normalized = normalized.slice(valueMatch[0].length).trim();
    hasExplicitValue = true;
  }

  const defaultValueStrategy: ValueStrategy = hasExplicitValue ? 'explicit' : 'force-default';

  const fuelFallback = tryParseFuelEconomyQuery(normalized, value, defaultValueStrategy);
  if (fuelFallback) {
    return fuelFallback;
  }

  const connectorMatches = findConnectorMatches(normalized);

  const index = getAliasIndex();

  if (connectorMatches.length > 0) {
    for (const connectorMatch of connectorMatches) {
      const matchIndex = connectorMatch.index;

      const fromPart = normalized.slice(0, matchIndex).trim();
      const toPart = normalized
        .slice(matchIndex + connectorMatch.word.length)
        .trim();

      if (!fromPart || !toPart) {
        continue;
      }

      let fromAlias = resolveAlias(index, fromPart);
      if (!fromAlias) {
        fromAlias = resolveFuelEconomyShorthand(fromPart);
      }
      if (!fromAlias) {
        continue;
      }

      let toAlias = resolveAlias(index, toPart);
      if (!toAlias) {
        toAlias = resolveFuelEconomyShorthand(toPart);
      }
      if (!toAlias) {
        continue;
      }

      // With the "si" directive, a prefix pair ("si micro to milli") goes to tryParseSiPrefixes below
      // like "si kilo to milli" does, instead of returning as an ordinary unit pair.
      const isSiPrefixPair = hasSiDirective && fromAlias.category === 'SI Prefixes';
      if (fromAlias && toAlias && fromAlias.category === toAlias.category && !isSiPrefixPair) {
        return {
          ok: true,
          kind: 'unit',
          value,
          fromUnit: fromAlias.symbol,
          toUnit: toAlias.symbol,
          category: fromAlias.category,
          valueStrategy: defaultValueStrategy,
        };
      }

      if (hasSiDirective) {
        const prefixResult = tryParseSiPrefixes(fromPart, toPart, value, defaultValueStrategy);
        if (prefixResult) {
          return prefixResult;
        }
      }
    }

    // Second pass: a side whose text fits several units ("pounds" = GBP or lb, "kn" = knot or
    // kN, "nm" = nanometer or N·m) takes the reading that shares a category with the other side,
    // so "10 pounds to kg" and "100 kn to lbf" work. Only reached when no split worked with each
    // side's default reading, so anything the first pass parses is unchanged.
    if (!hasSiDirective) {
      for (const connectorMatch of connectorMatches) {
        const fromPart = normalized.slice(0, connectorMatch.index).trim();
        const toPart = normalized.slice(connectorMatch.index + connectorMatch.word.length).trim();
        if (!fromPart || !toPart) continue;

        const fromCandidates = resolveAliasCandidatesWithShorthand(index, fromPart);
        const toCandidates = resolveAliasCandidatesWithShorthand(index, toPart);
        // Of the pairs that share a category, the one with more sides typed exactly as their
        // symbol; on a tie the earlier category ("5 T to kg" is tonnes: kg is typed exactly, as T
        // is, and Mass comes before Magnetic Flux Density).
        let best: { from: AliasEntry; to: AliasEntry; score: number; order: number } | null = null;
        for (const fromCandidate of fromCandidates) {
          if (fromCandidate.category === 'SI Prefixes') continue;
          const toCandidate = toCandidates.find((candidate) => candidate.category === fromCandidate.category);
          if (!toCandidate) continue;
          const score = Number(fromPart === fromCandidate.symbol) + Number(toPart === toCandidate.symbol);
          const order = CATEGORY_KEY_ORDER.indexOf(fromCandidate.category);
          if (!best || score > best.score || (score === best.score && order < best.order)) {
            best = { from: fromCandidate, to: toCandidate, score, order };
          }
        }
        if (best) {
          return {
            ok: true,
            kind: 'unit',
            value,
            fromUnit: best.from.symbol,
            toUnit: best.to.symbol,
            category: best.from.category,
            valueStrategy: defaultValueStrategy,
          };
        }
      }
    }
  }

  if (hasSiDirective) {
    const loosePrefixResult = tryParseSiPrefixesWithoutConnector(normalized, value, defaultValueStrategy);
    if (loosePrefixResult) {
      return loosePrefixResult;
    }
  }

  const singleUnitResult = tryParseSingleUnitQuery(
    normalized,
    value,
    hasExplicitValue,
    index,
  );
  if (singleUnitResult) {
    return singleUnitResult;
  }

  const categoryResult = tryParseCategoryQuery(normalized);
  if (categoryResult) {
    return categoryResult;
  }

  return { ok: false, error: 'Missing unit information' };
}

// The keyboard u for µ before m, g, s, a or l at the end of a token ("100um", "50 us", "ua"), not
// in words ("usd", "user", the "uk" of "uk pint") and not before "dollar(s)" ("us dollar" is the
// currency). A capital U carries no case: "US" is µs, "uS" µS. (A negative lookahead is fine in
// old Safari; only lookbehind isn't.)
const toMicro = (match: string, before: string, u: string, letter: string) => `${before}µ${u === 'U' ? letter.toLowerCase() : letter}`;
const KEYBOARD_MICRO = [
  /(^|\s)(u)([mgsal])(?=\s|$)(?!\s+dollars?\b)/gi, // standalone "um", "us"
  /([0-9.,]+\s*)(u)([mgsal])(?=\s|$)(?!\s+dollars?\b)/gi, // "100um", "5 us"
];
// "sqm", "100 sqft", "sq km" -> m², ft², km²; "cuft", "cu m" -> ft³, m³.
const POWER_SHORTHAND: Array<[RegExp, string]> = [
  ...['m', 'km', 'cm', 'mm', 'ft', 'in', 'yd', 'mi'].map((unit): [RegExp, string] => [new RegExp(`(^|[\\s\\d])sq\\s*${unit}\\b`, 'gi'), `$1${unit}²`]),
  ...['m', 'cm', 'mm', 'ft', 'in', 'yd'].map((unit): [RegExp, string] => [new RegExp(`(^|[\\s\\d])cu\\s*${unit}\\b`, 'gi'), `$1${unit}³`]),
];

// "74 in", "74\"": a value and nothing but "in" or an inch mark is inches, not a connector with
// nothing after it.
const LONE_INCH = /^(\s*[-+]?\d[\d.,]*(?:e[+-]?\d+)?)\s*(?:in|["”″])\s*$/i;

/** Keyboard shorthand, the same for the parser and the finder's list: "um" -> µm, "sqft" -> ft², "74 in" -> 74 inch. */
export function rewriteTypedShorthand(text: string): string {
  const withMicro = KEYBOARD_MICRO.reduce((result, pattern) => result.replace(pattern, toMicro), text);
  const withPowers = POWER_SHORTHAND.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), withMicro);
  return withPowers.replace(LONE_INCH, '$1 inch');
}

// Letters a unit can start or end with, for spacing numbers from units (μ is folded to µ
// beforehand, by foldTypedCharacters).
const UNIT_LETTERS = 'a-zA-Z°µΔΩ';
const DIGIT_BEFORE_UNIT = new RegExp(`(\\d)(?=[${UNIT_LETTERS}])`, 'g');
const UNIT_BEFORE_DIGIT = new RegExp(`([${UNIT_LETTERS}])(?=\\d)`, 'g');

/** "5kg" -> "5 kg", "kg5" -> "kg 5", but not the "e3" of scientific notation. Shared with the finder's list. */
export function spaceNumbersFromUnits(text: string): string {
  return text
    .replace(DIGIT_BEFORE_UNIT, (match, digit: string, offset: number, original: string) =>
      /^[eE][+-]?\d/.test(original.slice(offset + 1)) ? digit : `${digit} `,
    )
    .replace(UNIT_BEFORE_DIGIT, (match, letter: string, offset: number, original: string) =>
      (letter === 'e' || letter === 'E') && /^[+-]?\d/.test(original.slice(offset + 1)) ? letter : `${letter} `,
    );
}

function normalizeQuery(query: string): string {
  let result = rewriteCaseExactNotations(
    foldTypedCharacters(query)
      .replace(/[,]/g, '') // remove thousand separators
      .replace(/[\u2192\u2794]/g, ' to ') // arrows
      .replace(/=>|->|=/g, ' to '),
  );

  // "um" -> µm, "sqft" -> ft², "cu m" -> m³ (shared with the finder's list)
  result = rewriteTypedShorthand(result);

  // Squared / cubed notation: "m2", "m^2", "100m2", "50 ft3", "cm^3" (not "1e3", see the helper)
  result = toSuperscriptPowers(result);

  result = spaceConnectorWords(result);

  result = spaceNumbersFromUnits(result);

  // Re-join "per 100 km/mi" units that the digit/letter spacing above splits apart
  // ("kwh/100mi" -> "kwh/100 mi"), so L/100km, L/100mi, kWh/100km and kWh/100mi stay single
  // tokens. Mirrors the combobox normalizer's rejoin step, narrowed to the only units of this shape.
  result = result.replace(/\/\s*(\d+)\s+(km|mi)\b/gi, '/$1$2');

  for (const stopWord of STOP_WORDS) {
    const stopRegex = new RegExp(`\\b${escapeRegex(stopWord)}\\b`, 'gi');
    result = result.replace(stopRegex, ' ');
  }
  result = removeLocaleStopWords(result);

  result = result.replace(/\s+/g, ' ').trim();
  return result;
}

// The chosen language's stop words ("ile to", "przelicz"), longest first, bounded by letters of any
// script (compiled in finder-locale-build.ts).
function removeLocaleStopWords(text: string): string {
  return (getFinderLocale()?.stopWordPatterns ?? []).reduce((result, regex) => result.replace(regex, '$1 '), text);
}

function normalizeNumberToken(token: string): number {
  const cleaned = token.replace(/,/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 1;
}

function resolveFuelEconomyShorthand(raw: string): AliasEntry | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return null;

  const mpgUsVariants = new Set(['mpg us', 'mpg (us)', 'mpg-us', 'mpgus']);
  const mpgUkVariants = new Set([
    'mpg uk',
    'mpg(uk)',
    'mpg-uk',
    'imperial mpg',
    'uk mpg',
    'mpg imperial',
  ]);

  if (mpgUsVariants.has(normalized)) {
    return { symbol: 'MPG (US)', category: 'Fuel Economy' as UnitCategory };
  }
  if (mpgUkVariants.has(normalized)) {
    return { symbol: 'MPG (UK)', category: 'Fuel Economy' as UnitCategory };
  }
  return null;
}

type CaseExactForm = AliasEntry & {
  /** True when the clash is with another unit, not only with an SI prefix (N vs the prefix n). */
  clashesWithUnit: boolean;
};

let cachedCaseExactForms: Map<string, CaseExactForm> | null = null;

// Symbols whose capitalized form stays with the everyday unit: "St" is the stokes, but a stone
// typed with a phone keyboard's capital ("10 St") is far more common, so it stays the stone and the
// stokes comes by context ("1 St to cSt") or by name. "100 F to C" is a temperature, so a bare F
// and C stay °F and °C; the farad and coulomb come by prefix (µF, mC) or context ("5 C to mAh").
const NOT_CASE_EXACT = new Set(['St', 'F', 'C']);

/** Whether `symbol` typed in exactly this case still means the everyday unit ("St" is the stone). */
export const keepsEverydayReading = (symbol: string): boolean => NOT_CASE_EXACT.has(symbol);

// A symbol whose lowercase form is the first word of another unit's symbol, but isn't that word
// itself, counts only typed exactly: "fL" is the foot-lambert, and a lowercase "fl" the start of
// "fl oz" (gal and pt, the first words of "gal (UK)" and "pt (UK)", are unaffected).
let cachedExactCaseOnly: Set<string> | null = null;
function getExactCaseOnlySymbols(): Set<string> {
  if (cachedExactCaseOnly) return cachedExactCaseOnly;
  const symbols = Object.values(unitData).flatMap(({ units }) => (units as Unit[]).map((unit) => unit.symbol));
  const firstWords = new Set(symbols.filter((symbol) => symbol.includes(' ')).map((symbol) => symbol.split(' ')[0]));
  cachedExactCaseOnly = new Set(symbols.filter((symbol) => !firstWords.has(symbol) && firstWords.has(symbol.toLowerCase())));
  return cachedExactCaseOnly;
}

// The alias index is lowercase, so a few symbols collide with another unit's alias: kN vs knot
// (kn), PS vs picosecond (ps), Nm (N·m without the dot) vs nanometer (nm), N vs the nano prefix
// (n), T vs the tonne (t). Typed with exactly the symbol's case, each of these means its own unit;
// so does a symbol read only in exact case (fL). Built from the data, so a future clash is
// covered without editing this list.
function getCaseExactForms(): Map<string, CaseExactForm> {
  if (cachedCaseExactForms) {
    return cachedCaseExactForms;
  }

  const index = getBaseAliasIndex();
  const map = new Map<string, CaseExactForm>();
  (Object.entries(unitData) as [UnitCategory, UnitData][]).forEach(([category, data]) => {
    if (category === 'SI Prefixes') return;
    ((data.units ?? []) as Unit[]).forEach((unit) => {
      new Set([unit.symbol, unit.symbol.replace(/·/g, '')]).forEach((form) => {
        // Only a different symbol is a case clash: case can't tell identical symbols apart (Typography's
        // pt is Volume's pt to the letter; context picks between them, not case).
        const exactOnly = getExactCaseOnlySymbols().has(form);
        const others = (index.get(form.toLowerCase()) ?? []).filter((entry) => entry.symbol !== unit.symbol);
        if ((others.length === 0 && !exactOnly) || map.has(form) || NOT_CASE_EXACT.has(form)) return;
        map.set(form, {
          symbol: unit.symbol,
          category,
          clashesWithUnit: exactOnly || others.some((entry) => entry.category !== 'SI Prefixes'),
        });
      });
    });
  });

  cachedCaseExactForms = map;
  return map;
}

/**
 * The unit whose symbol is exactly `token`, case included, when that symbol clashes with another
 * unit's alias once lowercased ("kN" -> kilonewton, "kn" -> knot, "PS", "Nm"). Null for anything
 * else. The finder list uses it to put the exact-case unit's pairs first.
 */
export function getCaseExactUnitMatch(token: string): AliasEntry | null {
  const form = getCaseExactForms().get(token.trim());
  return form && form.clashesWithUnit ? { symbol: form.symbol, category: form.category } : null;
}

/**
 * The unit the parser reads `text` as by default ("mpg" -> MPG (US), "fl oz" -> US fluid ounce),
 * or null. The finder list puts that unit first within its category, so the list and the parser
 * agree on what a bare unit name means.
 */
export function resolveUnitText(text: string): AliasEntry | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return resolveAlias(getAliasIndex(), trimmed) ?? resolveFuelEconomyShorthand(trimmed);
}

/**
 * Every unit `text` can mean as a whole, the default first: a symbol, name, alias or notation
 * ("pounds" -> GBP and lb, "N/mm²" -> MPa, "feet" -> ft). The finder list uses it so a unit typed
 * that way lists its pairs; partial text ("n/m") matches nothing here.
 */
export function resolveUnitCandidates(text: string): AliasEntry[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  return resolveAliasCandidatesWithShorthand(getAliasIndex(), trimmed);
}

/** Every unit `raw` can mean, the default first; an exact-case symbol ("kN") moves to the front. */
function resolveAliasCandidates(index: AliasIndex, raw: string): AliasEntry[] {
  const direct = index.get(normalizeAlias(raw)) ?? [];
  const candidates: AliasEntry[] = [];
  direct.forEach((entry) => {
    if (!candidates.some((c) => c.symbol === entry.symbol && c.category === entry.category)) {
      candidates.push(entry);
    }
  });

  const exact = getCaseExactForms().get(raw.trim().replace(/^(from|of)\s+/i, ''));
  if (exact) {
    const position = candidates.findIndex(
      (c) => c.symbol === exact.symbol && c.category === exact.category,
    );
    if (position > 0) {
      candidates.unshift(...candidates.splice(position, 1));
    } else if (position < 0) {
      // A symbol read only in its exact case ("fL") has no lowercase alias in the index.
      candidates.unshift({ symbol: exact.symbol, category: exact.category });
    }
  }
  return candidates;
}

// unitData's key order: the alias index's order, older categories first.
const CATEGORY_KEY_ORDER = Object.keys(unitData) as UnitCategory[];

function resolveAliasCandidatesWithShorthand(index: AliasIndex, raw: string): AliasEntry[] {
  const candidates = resolveAliasCandidates(index, raw);
  const shorthand = resolveFuelEconomyShorthand(raw);
  if (shorthand && !candidates.some((c) => c.symbol === shorthand.symbol && c.category === shorthand.category)) {
    candidates.push(shorthand);
  }
  return candidates;
}

function resolveAlias(index: AliasIndex, raw: string): AliasEntry | null {
  return resolveAliasCandidates(index, raw)[0] ?? null;
}

function normalizeAlias(raw: string): string {
  return stripLocaleFromWord(raw
    .trim()
    .replace(/^(from|of)\s+/, ''))
    .replace(/\s+per\s+/, ' per ')
    .replace(/deg\./gi, 'deg')
    .replace(/degrees?/gi, 'degree')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

// "z kg" -> "kg": the chosen language's word before the from-unit (Polish "z kg na lb").
function stripLocaleFromWord(text: string): string {
  const words = getFinderLocale()?.fromWords;
  if (!words || words.length === 0) return text;
  const match = text.match(/^(\S+)\s+(?=\S)/u);
  return match && words.includes(match[1].toLowerCase()) ? text.slice(match[0].length) : text;
}

function buildAliasIndex(includeNotations = true): AliasIndex {
  const map: AliasIndex = new Map();

  (Object.entries(unitData) as [UnitCategory, UnitData][]).forEach(
    ([category, data]) => {
      const units = (data.units ?? []) as Unit[];
      units.forEach((unit) => {
        const exactOnly = getExactCaseOnlySymbols().has(unit.symbol);
        const aliases = buildAliasesForUnit(unit).filter((alias) => !exactOnly || alias.toLowerCase() !== unit.symbol.toLowerCase());
        aliases.forEach((alias) => {
          addAlias(map, alias, unit.symbol, category);
        });
      });
    },
  );

  // Notations ("N/mm²", "cc", "kph") after every unit's own aliases. Exact-case ones aren't added:
  // their lowercase form means another unit, so they're rewritten to the symbol beforehand
  // (rewriteCaseExactNotations) instead.
  if (includeNotations) {
    getNotationAliases()
      .filter((notation) => !notation.exactCase)
      .forEach((notation) => {
        notationKeyboardForms(notation.text).forEach((form) => {
          expandAliasVariants(form.toLowerCase()).forEach((variant) => {
            addAlias(map, variant, notation.symbol, notation.category);
          });
        });
      });
  }

  return map;
}

type NotationAlias = { text: string; symbol: string; category: UnitCategory; exactCase: boolean };
let cachedNotationAliases: NotationAlias[] | null = null;

// The ways a notation is typed on a keyboard: "W·s" as "Ws", "W s", "W*s", "W.s", "W-s".
// Superscripts ("N/mm2", "N/mm^2") are handled by expandAliasVariants.
function notationKeyboardForms(text: string): string[] {
  if (!text.includes('·')) return [text];
  return ['·', '', ' ', '*', '.', '-'].map((joiner) => text.replace(/·/g, joiner));
}

/**
 * Every notation in unit-data.ts with its unit, and whether only its exact case means that unit:
 * set by hand (UnitNotation.exactCase), or because a lowercase keyboard form also means a
 * different unit, through its aliases ("Cal" vs cal, "Mb/s" vs MB/s, "Bps" vs bps) or another
 * notation that differs only in case ("Mohm" and "mohm").
 */
function getNotationAliases(): NotationAlias[] {
  if (cachedNotationAliases) {
    return cachedNotationAliases;
  }
  // Every unit each typed form can mean: the units' own aliases, then every notation's keyboard forms.
  const unitsByForm = new Map<string, Set<string>>();
  const record = (form: string, unit: string) => unitsByForm.set(form, (unitsByForm.get(form) ?? new Set()).add(unit));
  buildAliasIndex(false).forEach((entries, form) => entries.forEach((entry) => record(form, `${entry.category}|${entry.symbol}`)));
  const found: Array<{ notation: NotationAlias; forms: string[] }> = [];
  (Object.entries(unitData) as [UnitCategory, UnitData][]).forEach(([category, data]) => {
    if (category === 'SI Prefixes') return;
    ((data.units ?? []) as Unit[]).forEach((unit) => {
      (unit.alsoWrittenAs ?? []).forEach((notation) => {
        const forms = notationKeyboardForms(notation.text).map(normalizeAlias);
        forms.forEach((form) => record(form, `${category}|${unit.symbol}`));
        found.push({
          notation: { text: notation.text, symbol: unit.symbol, category, exactCase: Boolean(notation.exactCase) },
          forms,
        });
      });
    });
  });
  // A form that can mean another unit too (a unit's alias, or another notation in another case)
  // makes the notation exact-case only.
  const notations = found.map(({ notation, forms }) => ({
    ...notation,
    exactCase: notation.exactCase || forms.some((form) => (unitsByForm.get(form)?.size ?? 0) > 1),
  }));
  cachedNotationAliases = notations;
  return notations;
}

// Built once per unit: the finder asks for every pair's two units (about 4,350 calls) and the
// alias index is built twice.
const unitAliasesCache = new WeakMap<Unit, string[]>();

function buildAliasesForUnit(unit: Unit): string[] {
  const cached = unitAliasesCache.get(unit);
  if (cached) return cached;
  const aliases = new Set<string>();
  const lowerSymbol = unit.symbol.toLowerCase();
  aliases.add(lowerSymbol);
  aliases.add(unit.symbol);

  const baseName = unit.name.toLowerCase();
  aliases.add(baseName);

  if (!baseName.endsWith('s')) {
    aliases.add(`${baseName}s`);
  }

  const nameWithoutParentheses = withoutBrackets(baseName);
  if (nameWithoutParentheses && nameWithoutParentheses !== baseName) {
    aliases.add(nameWithoutParentheses);
    if (!nameWithoutParentheses.endsWith('s')) {
      aliases.add(`${nameWithoutParentheses}s`);
    }
  }

  const extra = EXTRA_UNIT_SYNONYMS[unit.symbol];
  if (extra) {
    extra.forEach((syn) => aliases.add(syn.toLowerCase()));
  }

  // "miles per gallon", "liters per 100 kilometres", "l per 100 km", and everyday names
  nameVariants(baseName, unit.symbol).forEach((variant) => aliases.add(variant));

  if (unit.symbol in TEMPERATURE_DEGREE_SYNONYMS) {
    TEMPERATURE_DEGREE_SYNONYMS[unit.symbol].forEach((syn) =>
      aliases.add(syn.toLowerCase()),
    );
  }

  // micro symbol fallbacks
  [...aliases].forEach((alias) => {
    if (/µ/.test(alias)) {
      aliases.add(alias.replace(/µ/g, 'u'));
      aliases.add(alias.replace(/µ/g, 'micro'));
    }
  });

  // allow aliases with hyphen / slash replacements
  [...aliases].forEach((alias) => {
    aliases.add(alias.replace(/-/g, ' '));
    aliases.add(alias.replace(/\s+/g, ' '));
  });

  const expanded = new Set<string>();
  Array.from(aliases.values())
    .map((alias) => alias.trim())
    .filter(Boolean)
    .forEach((alias) => {
      expandAliasVariants(alias).forEach((variant) => expanded.add(variant));
    });

  const list = Array.from(expanded.values());
  unitAliasesCache.set(unit, list);
  return list;
}

function addAlias(
  map: AliasIndex,
  alias: string,
  symbol: string,
  category: UnitCategory,
) {
  const key = alias.toLowerCase();
  if (!map.has(key)) {
    map.set(key, []);
  }
  map.get(key)!.push({ symbol, category });
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+\-?^${}()|[\]\\]/g, '\\$&');
}

// "square meter per second" is "meter squared per second", not "meter per second squared" (an
// acceleration): in an "X per Y" name only X takes the power.
const withPower = (rest: string, power: string) => {
  const per = rest.indexOf(' per ');
  return per < 0 ? `${rest}${power}` : `${rest.slice(0, per)}${power}${rest.slice(per)}`;
};
const POWER_PREFIXES: Array<[RegExp, string[]]> = [
  [/^(?:square|sq\.?)\s+(.+)/, [' squared', '^2', ' 2']],
  [/^(?:cubic|cu\.?)\s+(.+)/, [' cubed', '^3', ' 3']],
];

function expandAliasVariants(alias: string): string[] {
  const variants = new Set<string>();
  const queue: string[] = [alias];

  while (queue.length > 0) {
    const current = queue.pop();
    if (!current) continue;
    const normalized = current.replace(/\s+/g, ' ').trim();
    if (!normalized || variants.has(normalized)) continue;
    variants.add(normalized);

    if (/[µμ]/.test(normalized)) {
      queue.push(normalized.replace(/[µμ]/g, 'u'));
      queue.push(normalized.replace(/[µμ]/g, 'micro'));
    }

    if (/[¹²³⁴⁵⁶⁷⁸⁹⁰]/.test(normalized)) {
      queue.push(
        normalized.replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]/g, (sup) => SUPERSCRIPT_DIGIT_MAP[sup] ?? ''),
      );
      queue.push(
        normalized.replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]/g, (sup) => ` ${SUPERSCRIPT_DIGIT_MAP[sup] ?? ''}`),
      );
      queue.push(
        normalized.replace(/[¹²³⁴⁵⁶⁷⁸⁹⁰]/g, (sup) => `^${SUPERSCRIPT_DIGIT_MAP[sup] ?? ''}`),
      );
    }

    const superscriptMatch = normalized.match(/^(.*?)([²³])$/);
    if (superscriptMatch) {
      const base = superscriptMatch[1].trim();
      const suffix = superscriptMatch[2] === '²' ? 'squared' : 'cubed';
      queue.push(`${base} ${suffix}`);
    }

    // "square meter" -> "meter squared"; in an "X per Y" name only X takes the power.
    for (const [pattern, powers] of POWER_PREFIXES) {
      const prefixed = normalized.match(pattern);
      if (prefixed) powers.forEach((power) => queue.push(withPower(prefixed[1], power)));
    }

    const squaredWord = normalized.match(/^(.+)\s+squared$/);
    if (squaredWord) {
      const base = squaredWord[1];
      queue.push(`${base}^2`);
      queue.push(`${base} 2`);
    }

    const cubedWord = normalized.match(/^(.+)\s+cubed$/);
    if (cubedWord) {
      const base = cubedWord[1];
      queue.push(`${base}^3`);
      queue.push(`${base} 3`);
    }
  }

  return Array.from(variants.values());
}

export function getAliasesForUnit(unit: Unit): string[] {
  return buildAliasesForUnit(unit);
}

function tryParseSiPrefixes(
  fromToken: string,
  toToken: string,
  value: number,
  valueStrategy: ValueStrategy,
): SiPrefixParseSuccess | null {
  const fromPrefix = matchSiPrefixToken(fromToken);
  const toPrefix = matchSiPrefixToken(toToken);
  if (!fromPrefix || !toPrefix) {
    return null;
  }

  return {
    ok: true,
    kind: 'si-prefix',
    value,
    fromPrefixSymbol: fromPrefix.symbol,
    toPrefixSymbol: toPrefix.symbol,
    inputText: `${fromToken} to ${toToken}`,
    valueStrategy,
  };
}

function tryParseSiPrefixesWithoutConnector(
  normalized: string,
  value: number,
  valueStrategy: ValueStrategy,
): SiPrefixParseSuccess | null {
  const tokens = normalized
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token && !CONNECTOR_WORDS.has(token.toLowerCase()));
  if (tokens.length < 2) {
    return null;
  }

  for (let i = 1; i < tokens.length; i += 1) {
    const fromToken = tokens.slice(0, i).join(' ');
    const toToken = tokens.slice(i).join(' ');
    const result = tryParseSiPrefixes(fromToken, toToken, value || 1, valueStrategy);
    if (result) {
      return {
        ...result,
        inputText: normalized,
        value: Number.isFinite(value) ? value : 1,
        valueStrategy,
      };
    }
  }

  return null;
}

function tryParseFuelEconomyQuery(
  normalized: string,
  value: number,
  valueStrategy: ValueStrategy,
): UnitParseSuccess | null {
  const search = normalized.toLowerCase();
  if (!/l\/100\s*km/.test(search)) {
    return null;
  }
  if (!/\bmpg\b/.test(search)) {
    return null;
  }

  // "mpg uk", "mpg (uk)" and also "uk mpg" / "imperial mpg" (the last two used to give US MPG).
  const mpgUnit =
    /\bmpg\s*(uk|imperial|\(uk\))/i.test(search) || /\b(uk|imperial)\s+mpg\b/i.test(search)
      ? 'MPG (UK)'
      : 'MPG (US)';
  // Respect the order the user typed: "30 mpg to l/100km" converts MPG -> L/100km (this used to
  // always return L/100km -> MPG, i.e. reversed for MPG-first queries).
  const mpgFirst = search.search(/\bmpg\b/) < search.search(/l\/100\s*km/);

  return {
    ok: true,
    kind: 'unit',
    value: Number.isFinite(value) ? value : 1,
    fromUnit: mpgFirst ? mpgUnit : 'L/100km',
    toUnit: mpgFirst ? 'L/100km' : mpgUnit,
    category: 'Fuel Economy' as UnitCategory,
    valueStrategy,
  };
}

/**
 * The unit a lone unit converts to by default ("5 kg" -> lb, "30 mpg" -> L/100km): its own usual
 * target, else the category's default pair, else the first other unit. What the finder and its
 * answer card use, and the fallback for the unit pages' default conversion.
 */
export function getDefaultTargetUnit(category: UnitCategory, symbol: string): string {
  const units = ((unitData[category]?.units ?? []) as Unit[]).map((unit) => unit.symbol);
  const defaultPair = getCategoryDefaultPair(category);
  const candidates = [
    ...(UNIT_SPECIFIC_TARGETS[category]?.[symbol] ?? []),
    defaultPair?.toUnit,
    defaultPair?.fromUnit,
    ...units,
  ];
  return candidates.find((target): target is string => target !== undefined && target !== symbol && units.includes(target)) ?? symbol;
}

function tryParseSingleUnitQuery(
  normalized: string,
  value: number,
  hasExplicitValue: boolean,
  index: AliasIndex,
): UnitParseSuccess | null {
  if (!normalized) {
    return null;
  }

  let sanitized = stripConnectorWords(normalized).trim();
  // A unit that is also a connector word of the chosen language ("100 w" is watts, "5 na" nanoamperes
  // in Polish) is read as the unit when it's all there is. English connectors stay as they were.
  if (!sanitized && getFinderLocale()) sanitized = stripEnglishConnectorWords(normalized).trim();
  if (!sanitized) {
    return null;
  }

  // The unstripped text first, for aliases that contain a connector word ("in lb" = lbf·in).
  const alias =
    resolveAlias(index, normalized) ??
    resolveAlias(index, sanitized) ??
    resolveFuelEconomyShorthand(sanitized);
  if (!alias) {
    return null;
  }

  const toUnit = getDefaultTargetUnit(alias.category, alias.symbol);

  return {
    ok: true,
    kind: 'unit',
    value: hasExplicitValue ? value : 1,
    fromUnit: alias.symbol,
    toUnit,
    category: alias.category,
    valueStrategy: hasExplicitValue ? 'explicit' : 'preserve-existing',
  };
}

function getUnitFactor(category: UnitCategory, symbol: string): number | null {
  const unit = ((unitData[category]?.units ?? []) as Unit[]).find((u) => u.symbol === symbol);
  return unit ? unit.factor : null;
}

function getCategoryBaseUnitSymbol(category: UnitCategory): string | null {
  const units = (unitData[category]?.units ?? []) as Unit[];
  return units.find((u) => u.factor === 1)?.symbol ?? null;
}

// Resolves the target unit for a parsed compound quantity: an explicit trailing "to X" wins
// (must resolve to a unit in the same category, otherwise the whole compound parse is rejected
// rather than silently guessing a different target); with no explicit target, default to the
// category's base/SI unit - matches how someone reading "5 ft 7 in" or "2 lb 8 oz" expects a
// single authoritative conversion (meters, kilograms), not this parser's usual "interesting
// example pair" default used for plain single-unit browsing.
function resolveCompoundTarget(
  category: UnitCategory,
  collapseSymbol: string,
  remainder: string,
): string | null {
  const trailing = stripConnectorWords(remainder).trim();
  if (!trailing) {
    return getCategoryBaseUnitSymbol(category) ?? collapseSymbol;
  }

  const targetAlias = resolveAlias(getAliasIndex(), trailing);
  if (!targetAlias || targetAlias.category !== category) {
    return null;
  }
  return targetAlias.symbol;
}

function finalizeCompound(
  category: UnitCategory,
  collapseSymbol: string,
  collapsedValue: number,
  remainder: string,
): UnitParseSuccess | null {
  const toUnit = resolveCompoundTarget(category, collapseSymbol, remainder);
  if (!toUnit) return null;

  return {
    ok: true,
    kind: 'unit',
    value: collapsedValue,
    fromUnit: collapseSymbol,
    toUnit,
    category,
    valueStrategy: 'explicit',
  };
}

type CompoundShapeMatch = {
  category: UnitCategory;
  collapseSymbol: string;
  collapsedValue: number;
  remainder: string;
  // The amounts as typed, largest unit first: [{ ft, 5 }, { in, 7 }].
  parts: { symbol: string; amount: number }[];
};

// Matches the VALUE shape only (e.g. "5 ft 7 in") - deliberately does not care whether the
// trailing remainder resolves to a valid same-category target. Kept separate from the full
// resolve so callers can tell "this text is a compound quantity, with a target problem" apart
// from "this text was never a compound quantity at all" - the two need different handling
// upstream (an honest error vs. silently deferring to normal single-unit/suggestion parsing).
// The step's token, and the chosen language's words for that unit ("5 stóp 7 cali", "1 godz 32 min"),
// longest first.
function compoundStepTokens(step: CompoundStep): string {
  const extra = getFinderLocale()?.compoundTokens[step.symbol] ?? [];
  return [step.token, ...extra].sort((a, b) => b.length - a.length).map(escapeRegex).join('|');
}

function matchCompoundShape(normalized: string, chain: CompoundChainDef): CompoundShapeMatch | null {
  let rest = normalized;
  const parts: { symbol: string; amount: number }[] = [];

  for (const step of chain.steps) {
    // No \b here deliberately: a \b can't tell "unspaced adjacent digit" (5ft3in) from
    // "continuation of the same token" - it treats digits and letters as the same word
    // class. Matching the literal token directly and letting the *next* step's leading
    // number requirement do the real disambiguation is what makes "5ft3in" parse right.
    const stepRegex = new RegExp(`^(${COMPOUND_NUMBER_TOKEN})\\s*(?:${compoundStepTokens(step)})`, 'i');
    const match = rest.match(stepRegex);
    if (!match) break;
    const amount = Number(match[1]);
    if (!Number.isFinite(amount)) break;
    parts.push({ symbol: step.symbol, amount });
    rest = rest.slice(match[0].length).trim();
  }

  if (parts.length < chain.requiredSteps) {
    return null;
  }

  const collapseSymbol = chain.steps[0].symbol;
  const collapseFactor = getUnitFactor(chain.category, collapseSymbol);
  if (collapseFactor === null) return null;

  let totalBase = 0;
  for (const part of parts) {
    const factor = getUnitFactor(chain.category, part.symbol);
    if (factor === null) return null;
    totalBase += part.amount * factor;
  }

  return { category: chain.category, collapseSymbol, collapsedValue: totalBase / collapseFactor, remainder: rest, parts };
}

// Feet/inches prime notation, e.g. 6' 2" - a distinct grammar from the word-token chains above
// (no "ft"/"in" text at all), so it carries no risk of colliding with the "in" connector word.
// Accepts straight quotes plus the common curly/typographic variants (e.g. iOS "smart quotes",
// or text pasted from a word processor) and the proper prime/double-prime symbols.
const FEET_MARK = `'’′`;
const INCH_MARK = `"”″`;
const COMPOUND_PRIME_REGEX = new RegExp(
  `^(${COMPOUND_NUMBER_TOKEN})\\s*[${FEET_MARK}]\\s*(${COMPOUND_NUMBER_TOKEN})\\s*[${INCH_MARK}]\\s*(.*)$`,
);

function matchPrimeShape(normalized: string): CompoundShapeMatch | null {
  const primeMatch = normalized.match(COMPOUND_PRIME_REGEX);
  if (!primeMatch) return null;
  const feet = Number(primeMatch[1]);
  const inches = Number(primeMatch[2]);
  const ftFactor = getUnitFactor('Length' as UnitCategory, 'ft');
  const inFactor = getUnitFactor('Length' as UnitCategory, 'in');
  if (!Number.isFinite(feet) || !Number.isFinite(inches) || !ftFactor || !inFactor) return null;
  const totalBase = feet * ftFactor + inches * inFactor;
  return {
    category: 'Length' as UnitCategory,
    collapseSymbol: 'ft',
    collapsedValue: totalBase / ftFactor,
    remainder: primeMatch[3],
    parts: [
      { symbol: 'ft', amount: feet },
      { symbol: 'in', amount: inches },
    ],
  };
}

// Natural phrasing puts the compound quantity after a lead-in ("convert 5 ft 7 in to cm",
// "how much is 6' 2\" in meters") - strips only a leading STOP_WORDS phrase, nothing else, so
// this never touches the sq/cu/squared/cubed-notation hazard the rest of normalizeQuery has.
function stripLeadingStopWords(text: string): string {
  let result = text;
  let changed = true;
  while (changed) {
    changed = false;
    for (const stopWord of STOP_WORDS) {
      const stopRegex = new RegExp(`^\\s*${escapeRegex(stopWord)}\\b\\s*`, 'i');
      const match = result.match(stopRegex);
      if (match) {
        result = result.slice(match[0].length);
        changed = true;
        break;
      }
    }
    for (const pattern of changed ? [] : getFinderLocale()?.leadingStopWordPatterns ?? []) {
      const match = result.match(pattern);
      if (match) {
        result = result.slice(match[0].length);
        changed = true;
        break;
      }
    }
  }
  return result;
}

function matchAnyCompoundShape(rawQuery: string): CompoundShapeMatch | null {
  if (!rawQuery || !rawQuery.trim()) return null;
  const stripped = stripLeadingStopWords(rawQuery.trim());
  const primeShape = matchPrimeShape(stripped);
  if (primeShape) return primeShape;
  for (const chain of COMPOUND_CHAINS) {
    const shape = matchCompoundShape(stripped, chain);
    if (shape) return shape;
  }
  return null;
}

function tryParseCompoundQuantity(rawQuery: string): UnitParseSuccess | null {
  const shape = matchAnyCompoundShape(rawQuery);
  if (!shape) return null;
  return finalizeCompound(shape.category, shape.collapseSymbol, shape.collapsedValue, shape.remainder);
}

function tryParseCategoryQuery(normalized: string): CategoryParseSuccess | null {
  const aliasMap = getCategoryAliasMap();
  const stripped = stripConnectorWords(
    normalized.replace(/\b(conversions?|conversion|converter|unit|units)\b/gi, ' '),
  ).trim();
  if (!stripped) {
    return null;
  }
  const key = stripped.toLowerCase();
  const match = aliasMap.get(key);
  if (!match) {
    return null;
  }
  return {
    ok: true,
    kind: 'category',
    category: match,
  };
}
