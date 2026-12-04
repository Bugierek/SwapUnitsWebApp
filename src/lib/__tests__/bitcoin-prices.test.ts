import { afterEach, describe, expect, it } from 'vitest';

import pl from '@/i18n/locales/pl';
import { setFinderLocale } from '@/lib/finder-locale';
import { buildFinderLocale } from '@/lib/finder-locale-build';

import { buildBtcHistory } from '@/lib/btc-history';
import { withBtcRate } from '@/lib/btc-price';
import { describeBtcRates, getConversionRelation } from '@/lib/conversion-formula';
import { convertNumericValue } from '@/lib/conversion-math';
import { buildConversionPairUrl, listAllConversionPairs } from '@/lib/conversion-pairs';
import { getConversionSources } from '@/lib/conversion-sources';
import { parseConversionQuery } from '@/lib/conversion-query-parser';
import type { FxRatesResponse } from '@/lib/fx';
import { getOwnUnitsForCategory, isRateCode, pairUsesLiveRates, unitData, usesLiveRates } from '@/lib/unit-data';

// Bitcoin's currencies: BTC-EUR price × ECB rates (conversion-math.ts, btc-price.ts, btc-history.ts).

const BTC_EUR = 50_000;
const ecb: FxRatesResponse = {
  base: 'EUR',
  date: '2026-12-04',
  rates: { USD: 1.08, PLN: 4.25, JPY: 160 } as FxRatesResponse['rates'],
};
const withBtc = withBtcRate(ecb, { price: BTC_EUR, source: 'Coinbase', at: '2026-12-04T17:04:00.000Z', daily: false });
const fx = { base: withBtc.base, rates: withBtc.rates };
const close = (actual: number | null, expected: number) => {
  expect(actual).not.toBeNull();
  expect(Math.abs((actual as number) - expected) / expected).toBeLessThan(1e-12);
};

describe('Bitcoin with currencies', () => {
  it('lists every currency after BTC and sat, as units at live rates', () => {
    const currencies = unitData.Currency.units.map((unit) => unit.symbol);
    expect(unitData.Bitcoin.units.map((unit) => unit.symbol)).toEqual(['sat', 'BTC', ...currencies]);
    expect(getOwnUnitsForCategory('Bitcoin').map((unit) => unit.symbol)).toEqual(['sat', 'BTC']);
    expect(usesLiveRates('Bitcoin')).toBe(true);
    expect(usesLiveRates('Length')).toBe(false);
    expect(pairUsesLiveRates('Bitcoin', 'BTC', 'USD')).toBe(true);
    expect(pairUsesLiveRates('Bitcoin', 'PLN', 'sat')).toBe(true);
    expect(pairUsesLiveRates('Bitcoin', 'BTC', 'sat')).toBe(false);
    expect(pairUsesLiveRates('Currency', 'EUR', 'USD')).toBe(true);
    expect(['BTC', 'sat', 'USD'].every(isRateCode)).toBe(true);
    expect(isRateCode('kg')).toBe(false);
  });

  it('adds BTC (bitcoin per euro) to the ECB rates, and nothing without a price', () => {
    expect(withBtc.rates.BTC).toBe(1 / BTC_EUR);
    expect(withBtc.btc).toEqual({ source: 'Coinbase', at: '2026-12-04T17:04:00.000Z', daily: false });
    expect(withBtcRate(ecb, null)).toBe(ecb);
  });

  it('converts BTC and sat to and from currencies through the euro', () => {
    close(convertNumericValue('Bitcoin', 'BTC', 'EUR', 1, fx), 50_000);
    close(convertNumericValue('Bitcoin', 'BTC', 'USD', 2, fx), 2 * 50_000 * 1.08);
    close(convertNumericValue('Bitcoin', 'sat', 'PLN', 100_000, fx), 0.001 * 50_000 * 4.25);
    close(convertNumericValue('Bitcoin', 'JPY', 'sat', 8_000, fx), (8_000 / 160 / 50_000) * 1e8);
    close(convertNumericValue('Bitcoin', 'USD', 'BTC', 54_000, fx), 1);
    // The same as converting through Currency first.
    const usdToPln = convertNumericValue('Currency', 'USD', 'PLN', 1, fx) as number;
    close(convertNumericValue('Bitcoin', 'BTC', 'PLN', 1, fx), (convertNumericValue('Bitcoin', 'BTC', 'USD', 1, fx) as number) * usdToPln);
  });

  it('needs the rates only for currencies: BTC to sat is a fixed factor', () => {
    expect(convertNumericValue('Bitcoin', 'BTC', 'sat', 1)).toBe(1e8);
    expect(convertNumericValue('Bitcoin', 'sat', 'BTC', 2.5e8)).toBe(2.5);
    expect(convertNumericValue('Bitcoin', 'BTC', 'USD', 1)).toBeNull();
    // ECB rates without the BTC price: no value rather than a wrong one.
    expect(convertNumericValue('Bitcoin', 'BTC', 'USD', 1, { base: 'EUR', rates: ecb.rates })).toBeNull();
    expect(getConversionRelation('Bitcoin', 'BTC', 'sat')).toEqual({ kind: 'proportional', factor: 1e8 });
    const relation = getConversionRelation('Bitcoin', 'BTC', 'USD', fx);
    expect(relation?.kind).toBe('currency');
    close(relation?.kind === 'currency' ? relation.rate : null, 54_000);
  });

  it('says where the rates are from', () => {
    expect(describeBtcRates(withBtc)).toEqual({
      text: 'Bitcoin price from {source} at {time} UTC, ECB rates from {date}',
      vars: { source: 'Coinbase', time: '17:04' },
    });
    expect(describeBtcRates({ ...withBtc, btc: { source: 'Coinbase', at: '2026-11-02', daily: true } }).text).toBe(
      'Bitcoin closing price ({source}) and ECB rates from {date}',
    );
    expect(describeBtcRates(ecb).text).toBe('The bitcoin price could not be loaded');
    expect(describeBtcRates(null).text).toBe('The bitcoin price could not be loaded');
  });

  it('has a pair page for BTC and sat with each currency, and leaves pairs of two currencies to Currency', () => {
    const bitcoinPairs = listAllConversionPairs().filter((pair) => pair.category === 'Bitcoin');
    const currencies = unitData.Currency.units.length;
    expect(bitcoinPairs).toHaveLength(2 + 2 * 2 * currencies);
    expect(bitcoinPairs.some((pair) => pair.pairSlug === 'BTC-to-USD')).toBe(true);
    expect(bitcoinPairs.some((pair) => pair.pairSlug === 'EUR-to-USD')).toBe(false);
    expect(buildConversionPairUrl('Bitcoin', 'EUR', 'USD')).toBe('/conversions/currency-conversion/EUR-to-USD');
    expect(buildConversionPairUrl('Bitcoin', 'BTC', 'PLN')).toBe('/conversions/bitcoin-conversion/BTC-to-PLN');
  });

  it('cites the denomination for sat and the price and ECB rates for currencies', () => {
    const ids = (from: string, to: string) => getConversionSources('Bitcoin', from, to).map((source) => source.id);
    expect(ids('BTC', 'sat')).toEqual(['bitcoin-core-denomination']);
    expect(ids('BTC', 'USD')).toEqual(['coinbase-spot-price', 'frankfurter-ecb']);
    expect(ids('BTC', 'EUR')).toEqual(['coinbase-spot-price']);
    expect(ids('sat', 'PLN')).toEqual(['bitcoin-core-denomination', 'coinbase-spot-price', 'frankfurter-ecb']);
  });
});

describe('the finder with bitcoin prices', () => {
  afterEach(() => setFinderLocale(null));
  const reading = (query: string) => {
    const parsed = parseConversionQuery(query);
    return parsed.ok && parsed.kind === 'unit' ? `${parsed.category}: ${parsed.value} ${parsed.fromUnit} -> ${parsed.toUnit}` : null;
  };

  it('reads BTC and sat with a currency as Bitcoin, two currencies as Currency', () => {
    expect(reading('1 btc to usd')).toBe('Bitcoin: 1 BTC -> USD');
    expect(reading('100 usd to btc')).toBe('Bitcoin: 100 USD -> BTC');
    expect(reading('50000 sat to pln')).toBe('Bitcoin: 50000 sat -> PLN');
    expect(reading('1 bitcoin in euro')).toBe('Bitcoin: 1 BTC -> EUR');
    expect(reading('5 eur to usd')).toBe('Currency: 5 EUR -> USD');
    expect(reading('100 usd')).toBe('Currency: 100 USD -> EUR');
  });

  it('reads the currencies by their translated names too (Polish)', () => {
    setFinderLocale(buildFinderLocale(pl));
    expect(reading('1 btc na złote')).toBe('Bitcoin: 1 BTC -> PLN');
    expect(reading('100 złotych na btc')).toBe('Bitcoin: 100 PLN -> BTC');
    expect(reading('5 euro na dolary')).toBe('Currency: 5 EUR -> USD');
  });

  it('converts a bitcoin amount to US dollars and satoshis to bitcoin', () => {
    expect(reading('1 btc')).toBe('Bitcoin: 1 BTC -> USD');
    expect(reading('1000 sat')).toBe('Bitcoin: 1000 sat -> BTC');
    expect(reading('1 btc to sat')).toBe('Bitcoin: 1 BTC -> sat');
  });
});

describe('BTC history', () => {
  const closes = new Map([
    ['2026-11-27', 40_000], // Friday
    ['2026-11-28', 41_000], // Saturday: Friday's ECB rate
    ['2026-11-29', 42_000],
    ['2026-11-30', 43_000], // Monday
  ]);
  const ecbRates = new Map([
    ['2026-11-26', 1.0],
    ['2026-11-27', 1.1],
    ['2026-11-30', 1.2],
  ]);

  it('multiplies each close by the last ECB rate published on or before its day', () => {
    expect(buildBtcHistory({ from: 'BTC', to: 'USD', closes, ecbRates })).toEqual([
      { date: '2026-11-27', value: 40_000 * 1.1 },
      { date: '2026-11-28', value: 41_000 * 1.1 },
      { date: '2026-11-29', value: 42_000 * 1.1 },
      { date: '2026-11-30', value: 43_000 * 1.2 },
    ]);
  });

  it('inverts for a currency to BTC, scales sat, and skips days before the first ECB rate', () => {
    const toBtc = buildBtcHistory({ from: 'USD', to: 'BTC', closes, ecbRates });
    expect(toBtc[0].value).toBeCloseTo(1 / 44_000, 15);
    const satToEur = buildBtcHistory({ from: 'sat', to: 'EUR', closes, ecbRates: null });
    expect(satToEur.map((point) => point.value)).toEqual([40_000e-8, 41_000e-8, 42_000e-8, 43_000e-8]);
    const eurToSat = buildBtcHistory({ from: 'EUR', to: 'sat', closes, ecbRates: null });
    expect(eurToSat[0].value).toBeCloseTo(1e8 / 40_000, 6);
    const late = buildBtcHistory({ from: 'BTC', to: 'USD', closes, ecbRates: new Map([['2026-11-29', 2]]) });
    expect(late.map((point) => point.date)).toEqual(['2026-11-29', '2026-11-30']);
  });
});
