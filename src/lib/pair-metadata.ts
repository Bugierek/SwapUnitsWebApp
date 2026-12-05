import type { UnitCategory } from '@/types';
import { interpolate, msg, type Vars } from '@/i18n/translate';
import { convertNumericValue } from '@/lib/conversion-math';
import type { FxRatesResponse } from '@/lib/fx';
import { pairUsesBtcPrice } from '@/lib/unit-data';
import {
  buildConversionFormula,
  formatFxDateLabel,
  formatSignificant,
  type ConversionRelation,
  type FxContext,
} from '@/lib/conversion-formula';

// Copy for conversion pair pages (title, meta description, table hints, formula notes), all derived from
// the shared ConversionRelation so it matches the formula PairConverter shows.

type PairUnit = { symbol: string; name: string };

export type PairCopyInput = {
  category: UnitCategory;
  from: PairUnit;
  to: PairUnit;
  /** from -> to */
  relation: ConversionRelation | null;
  /** to -> from */
  reverseRelation: ConversionRelation | null;
  /** FX rates used for currency pages (null when unavailable). */
  fxContext?: FxContext | null;
  /** 'YYYY-MM-DD' date of the FX rates, when available. */
  fxDate?: string | null;
  /** Where the BTC price of a Bitcoin pair with a currency is from (FxRatesResponse.btc). */
  fxBtc?: FxRatesResponse['btc'] | null;
};

/** A Bitcoin pair with a currency: priced at the BTC price, not only ECB rates. */
const isBtcPricePair = (input: PairCopyInput) => pairUsesBtcPrice(input.category, input.from.symbol, input.to.symbol);

// Titles longer than this (before the "| SwapUnits" template) drop the "(kg to lb)" part.
const MAX_TITLE_LENGTH = 65;

// Water's freezing and boiling points, used as worked examples for temperature pages.
const TEMPERATURE_EXAMPLES: Record<string, [number, number]> = {
  '°C': [0, 100],
  '°F': [32, 212],
  K: [273.15, 373.15],
};
const RECIPROCAL_EXAMPLES: [number, number] = [10, 20];

const sig = (value: number): string => formatSignificant(value, 6);

export const formatPairFormula = (
  relation: ConversionRelation | null,
  fromSymbol: string,
  toSymbol: string,
  category?: UnitCategory,
): string | null => buildConversionFormula(relation, fromSymbol, toSymbol, sig, category);

const convertExample = (input: PairCopyInput, value: number): string | null => {
  const converted = convertNumericValue(
    input.category,
    input.from.symbol,
    input.to.symbol,
    value,
    input.fxContext ?? undefined,
  );
  return converted === null ? null : `${sig(value)} ${input.from.symbol} = ${sig(converted)} ${input.to.symbol}`;
};

const proportionalFactor = (relation: ConversionRelation | null): number | null => {
  if (!relation) return null;
  if (relation.kind === 'proportional') return relation.factor;
  if (relation.kind === 'currency') return relation.rate;
  return null;
};

/** "1 USD = 0.924898 EUR · 1 EUR = 1.0812 USD" (null unless both directions are known). */
export const buildRatePairText = (input: PairCopyInput, separator = ' · '): string | null => {
  const forward = proportionalFactor(input.relation);
  const reverse = proportionalFactor(input.reverseRelation);
  if (forward === null || reverse === null) return null;
  return `1 ${input.from.symbol} = ${sig(forward)} ${input.to.symbol}${separator}1 ${input.to.symbol} = ${sig(reverse)} ${input.from.symbol}`;
};

/**
 * A sentence of a pair page as a message template plus its values, so the page can show it in the
 * chosen language. `fromName`/`toName` are the units' names (the page swaps in translated ones) and
 * `dateKey` is the FX date behind the `date` value (the page writes it in the chosen language).
 * Several segments read as one text, joined by a space.
 */
export type PairMessage = { message: string; vars?: Vars; dateKey?: string };

/** The English text of message segments. */
export const renderPairMessages = (segments: PairMessage[]): string =>
  segments.map((segment) => interpolate(segment.message, segment.vars)).join(' ');

/** Rate line for currency pages as message segments; null when no rate is available. */
export const buildCurrencyRateMessages = (input: PairCopyInput): PairMessage[] | null => {
  const rates = buildRatePairText(input);
  if (!rates) return null;
  if (isBtcPricePair(input)) {
    return input.fxBtc && input.fxDate
      ? [{ message: msg('{rates} (bitcoin price from {source}, ECB rates from {date})'), vars: { rates, source: input.fxBtc.source, date: formatFxDateLabel(input.fxDate, 'en-US') }, dateKey: input.fxDate }]
      : null;
  }
  return input.fxDate
    ? [{ message: msg('{rates} (ECB reference rate, {date})'), vars: { rates, date: formatFxDateLabel(input.fxDate, 'en-US') }, dateKey: input.fxDate }]
    : [{ message: msg('{rates} (ECB reference rate)'), vars: { rates } }];
};

/** Server-rendered answer line for currency pages; null when no rate is available. */
export const buildCurrencyRateSentence = (input: PairCopyInput): string | null => {
  const messages = buildCurrencyRateMessages(input);
  return messages ? renderPairMessages(messages) : null;
};

const titleAnswer = (input: PairCopyInput): string | null => {
  const { relation, from, to, category } = input;
  if (!relation) return null;
  switch (relation.kind) {
    case 'currency':
      return isBtcPricePair(input) ? 'Live Price' : 'Exchange Rate';
    case 'proportional':
      return `1 ${from.symbol} = ${sig(relation.factor)} ${to.symbol}`;
    case 'temperature':
    case 'reciprocal':
      return formatPairFormula(relation, from.symbol, to.symbol, category);
    default:
      return null;
  }
};

export const buildPairTitle = (input: PairCopyInput): string => {
  const { from, to } = input;
  const names = `${from.name} to ${to.name}`;
  const withSymbols = `${names} (${from.symbol} to ${to.symbol})`;
  const answer = titleAnswer(input);
  if (!answer) {
    return withSymbols;
  }
  const full = `${withSymbols} – ${answer}`;
  return full.length > MAX_TITLE_LENGTH ? `${names} – ${answer}` : full;
};

/** "1 kg = 2.20462 lb" and "1 lb = 0.453592 kg" (null unless both directions are known). */
const ratePair = (input: PairCopyInput): { rate: string; reverseRate: string } | null => {
  const forward = proportionalFactor(input.relation);
  const reverse = proportionalFactor(input.reverseRelation);
  if (forward === null || reverse === null) return null;
  return {
    rate: `1 ${input.from.symbol} = ${sig(forward)} ${input.to.symbol}`,
    reverseRate: `1 ${input.to.symbol} = ${sig(reverse)} ${input.from.symbol}`,
  };
};

/** Two worked examples ("0 °C = 32 °F", "100 °C = 212 °F"), or null. */
const exampleVars = (input: PairCopyInput, values: [number, number]): { example1: string; example2: string } | null => {
  const example1 = convertExample(input, values[0]);
  const example2 = convertExample(input, values[1]);
  return example1 && example2 ? { example1, example2 } : null;
};

/**
 * The meta description as a message: `names` is the pair's English name ("Kilograms to Pounds"),
 * swapped for the translated one by the page; numbers are in `rate`, `reverseRate`, `formula`,
 * `example1` and `example2`; `date` comes from `dateKey`.
 */
export const buildPairDescriptionMessage = (input: PairCopyInput): PairMessage => {
  const { relation, from, to, category } = input;
  const base = { names: `${from.name} to ${to.name}`, fromSymbol: from.symbol, toSymbol: to.symbol };

  if (isBtcPricePair(input)) {
    const rates = ratePair(input);
    if (rates && input.fxBtc) {
      return {
        message: msg('Convert {names}: {rate} and {reverseRate} (bitcoin price from {source}). Live and historical prices, a quick conversion table and a free converter.'),
        vars: { ...base, ...rates, source: input.fxBtc.source },
      };
    }
    return { message: msg('Convert {names} ({fromSymbol} to {toSymbol}) at the live bitcoin price, with historical prices and a free converter.'), vars: base };
  }

  if (relation?.kind === 'currency') {
    const rates = ratePair(input);
    if (rates) {
      return input.fxDate
        ? {
            message: msg('Convert {names}: {rate} and {reverseRate} (ECB reference rate, {date}). Live and historical exchange rates, a quick conversion table and a free converter.'),
            vars: { ...base, ...rates, date: formatFxDateLabel(input.fxDate, 'en-US') },
            dateKey: input.fxDate,
          }
        : {
            message: msg('Convert {names}: {rate} and {reverseRate} (ECB reference rate). Live and historical exchange rates, a quick conversion table and a free converter.'),
            vars: { ...base, ...rates },
          };
    }
    // No rates: the quick table isn't rendered either, so don't promise one.
    return { message: msg('Convert {names} ({fromSymbol} to {toSymbol}) with daily ECB reference exchange rates, historical rates and a free live converter.'), vars: base };
  }

  if (relation?.kind === 'temperature') {
    const formula = String(formatPairFormula(relation, from.symbol, to.symbol, category));
    const examples = exampleVars(input, TEMPERATURE_EXAMPLES[from.symbol] ?? [0, 100]);
    return examples
      ? { message: msg('{names} formula: {formula}, so {example1} and {example2}. Quick conversion table and a free live converter.'), vars: { ...base, formula, ...examples } }
      : { message: msg('{names} formula: {formula}. Quick conversion table and a free live converter.'), vars: { ...base, formula } };
  }

  if (relation?.kind === 'reciprocal') {
    const formula = String(formatPairFormula(relation, from.symbol, to.symbol, category));
    const examples = exampleVars(input, RECIPROCAL_EXAMPLES);
    return examples
      ? {
          message: msg('{names} formula: {formula}. Inverse relationship, so doubling one halves the other: {example1} and {example2}. Quick table and a free live converter.'),
          vars: { ...base, formula, ...examples },
        }
      : { message: msg('{names} formula: {formula}. Inverse relationship, so doubling one halves the other. Quick table and a free live converter.'), vars: { ...base, formula } };
  }

  const rates = ratePair(input);
  if (rates) {
    return { message: msg('Convert {names}: {rate} and {reverseRate}. Exact formula, quick conversion table and a free live converter.'), vars: { ...base, ...rates } };
  }
  return { message: msg('Convert {names} ({fromSymbol} to {toSymbol}) with the exact formula, a quick conversion table and a free live converter.'), vars: base };
};

export const buildPairDescription = (input: PairCopyInput): string => renderPairMessages([buildPairDescriptionMessage(input)]);

export const buildQuickTableHintMessages = (input: PairCopyInput): PairMessage[] => {
  const { relation, from, to, category } = input;
  const formula = String(formatPairFormula(relation, from.symbol, to.symbol, category));
  const names = { fromName: from.name, toName: to.name, fromSymbol: from.symbol, toSymbol: to.symbol, formula };

  if (relation?.kind === 'temperature') {
    return [
      {
        message: msg(
          "{fromName} and {toName} have different zero points, so rows don't scale by a single factor (doubling {fromSymbol} doesn't double {toSymbol}). Use the formula {formula}, or the converter above for exact values.",
        ),
        vars: names,
      },
    ];
  }

  if (relation?.kind === 'reciprocal') {
    return [
      {
        message: msg(
          '{fromSymbol} and {toSymbol} are inversely related ({formula}), so doubling one halves the other instead of doubling it. Use the converter above for exact values.',
        ),
        vars: names,
      },
    ];
  }

  return [
    {
      message: msg(
        'Multiply any row by the same factor to scale results. Use the converter above to enter exact values with your own units.',
      ),
    },
  ];
};

export const buildQuickTableHint = (input: PairCopyInput): string =>
  renderPairMessages(buildQuickTableHintMessages(input));

export const buildFormulaInsightMessages = (input: PairCopyInput): PairMessage[] => {
  const { relation, from, to, category } = input;
  const formulaText = formatPairFormula(relation, from.symbol, to.symbol, category);
  const formula = String(formulaText);
  const vars = { formula };
  const formulaSentence = (): PairMessage[] =>
    formulaText ? [{ message: msg('Formula: {formula}.'), vars }] : [];

  if (relation?.kind === 'temperature') {
    return [
      {
        message: msg(
          'Use the formula: {formula}. The two scales have different zero points, so the conversion needs an offset as well as a multiplication.',
        ),
        vars,
      },
    ];
  }

  if (relation?.kind === 'reciprocal') {
    return [
      {
        message: msg(
          'One unit measures consumption (energy or fuel per distance) and the other efficiency (distance per unit of energy or fuel), so they are inversely related: {formula}.',
        ),
        vars,
      },
    ];
  }

  if (isBtcPricePair(input)) {
    return [
      {
        message: msg(
          "The bitcoin price is Coinbase's BTC to EUR spot price (Bitstamp's when Coinbase doesn't answer), and other currencies use the European Central Bank's daily reference rates against the euro. A past date uses that day's closing price.",
        ),
      },
    ];
  }

  if (relation?.kind === 'currency') {
    return [
      {
        message: msg(
          "Rates are the European Central Bank's daily reference rates (via Frankfurter), published every working day. Cross rates between two non-euro currencies are calculated through the euro.",
        ),
      },
    ];
  }

  if (category === 'Data Storage') {
    const isBinary = (symbol: string) => /^[KMGT]iB$/.test(symbol);
    const kinds = [from.symbol, to.symbol].filter((symbol) => symbol !== 'B').map(isBinary);
    const note =
      kinds.length === 2 && kinds[0] !== kinds[1]
        ? msg(
            'One unit is decimal (KB, MB, GB, TB step by 1,000, as drive makers and the SI define them) and the other binary (KiB, MiB, GiB, TiB step by 1,024), which is why the factor is not a round number.',
          )
        : kinds.some(Boolean)
          ? msg('KiB, MiB, GiB and TiB are binary units: each step is 1,024 of the one below (1 KiB = 1,024 bytes).')
          : msg(
              'KB, MB, GB and TB are decimal units: each step is 1,000 of the one below (1 KB = 1,000 bytes), as drive makers and the SI define them. The binary KiB, MiB and GiB step by 1,024.',
            );
    return [{ message: note }, ...formulaSentence()];
  }

  if (
    category === 'Data Transfer Rate' &&
    ((from.symbol.includes('bps') && to.symbol.includes('/s')) ||
      (from.symbol.includes('/s') && to.symbol.includes('bps')))
  ) {
    return [
      { message: msg('When converting between bits (b) and bytes (B), remember that 1 byte = 8 bits.') },
      ...formulaSentence(),
    ];
  }

  if (
    category === 'Fuel Economy' &&
    formulaText &&
    relation?.kind === 'proportional' &&
    relation.factor === 1 &&
    [from.symbol, to.symbol].includes('MPGe') &&
    [from.symbol, to.symbol].includes('MPG (US)')
  ) {
    return [
      {
        message: msg(
          "MPGe is the EPA's miles per 33.705 kWh, the energy in one US gallon of gasoline, so it equals MPG (US) one to one: {formula}.",
        ),
        vars,
      },
    ];
  }

  if (category === 'Fuel Economy' && formulaText) {
    return [
      {
        message: msg('Both units measure fuel economy the same way round, so the conversion is a plain multiplication: {formula}.'),
        vars,
      },
    ];
  }

  return formulaText
    ? [
        {
          message: msg('This conversion uses a single multiplication or division by a conversion factor: {formula}.'),
          vars,
        },
      ]
    : [
        {
          message: msg(
            'Most unit conversions use a simple multiplication or division by a conversion factor. The calculator shows the exact formula used.',
          ),
        },
      ];
};

export const buildFormulaInsight = (input: PairCopyInput): string =>
  renderPairMessages(buildFormulaInsightMessages(input));

/** The answer part of the page title ("1 kg = 2.20462 lb"), or null; the page writes the rest in the chosen language. */
export const buildPairTitleAnswer = (input: PairCopyInput): string | null => titleAnswer(input);
