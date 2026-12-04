// Server only: the BTC-EUR price behind the Bitcoin category's currencies. Only the price in EUR is
// fetched; every other currency is that price times the ECB rate the Currency category uses
// (fx.ts), so a BTC amount converts the same through any currency. Coinbase's public endpoints need
// no key: the spot price for the latest value (Bitstamp's ticker if Coinbase fails), and daily
// candles for history (the date picker and the chart).

import { BTC_FIRST_PRICE_DAY, type FxRatesResponse } from '@/lib/fx';

const COINBASE_SPOT_URL = 'https://api.coinbase.com/v2/prices/BTC-EUR/spot';
const BITSTAMP_TICKER_URL = 'https://www.bitstamp.net/api/v2/ticker/btceur/';
const COINBASE_CANDLES_URL = 'https://api.exchange.coinbase.com/products/BTC-EUR/candles';

const DAY_MS = 86_400_000;
const FIRST_DAY_MS = Date.parse(`${BTC_FIRST_PRICE_DAY}T00:00:00Z`);
// Coinbase returns at most 300 candles a request. Windows are counted from the first day, so each
// window's URL stays the same and a finished window is cached for a week.
const WINDOW_DAYS = 300;
const PARALLEL_WINDOWS = 4;
const TIMEOUT_MS = 4000;
const LATEST_REVALIDATE_S = 60;

export type BtcEurPrice = NonNullable<FxRatesResponse['btc']> & { price: number };

const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const dayStart = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** The UTC day `delta` days from `day` (YYYY-MM-DD). */
export const shiftDay = (day: string, delta: number): string => dayKey(dayStart(day) + delta * DAY_MS);

/** The UTC day `days` days before today (YYYY-MM-DD). */
export const daysAgo = (days: number): string => shiftDay(dayKey(Date.now()), -days);
const isPrice = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

async function getJson(url: string, revalidate: number): Promise<{ json: unknown; date: string | null }> {
  const res = await fetch(url, {
    next: { revalidate },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`${new URL(url).host}: ${res.status}`);
  return { json: await res.json(), date: res.headers.get('date') };
}

/** The latest BTC price in EUR (cached for a minute), or null when no source answers. */
export async function fetchLatestBtcEur(): Promise<BtcEurPrice | null> {
  try {
    const { json, date } = await getJson(COINBASE_SPOT_URL, LATEST_REVALIDATE_S);
    const price = Number((json as { data?: { amount?: string } })?.data?.amount);
    // The response has no time of its own: the Date header is when Coinbase answered (kept with
    // the cached response, so a cached price shows its own time).
    const at = date && !Number.isNaN(Date.parse(date)) ? new Date(date).toISOString() : new Date().toISOString();
    if (isPrice(price)) return { price, source: 'Coinbase', at, daily: false };
  } catch (error) {
    console.error('Coinbase BTC-EUR price failed:', error);
  }
  try {
    const { json } = await getJson(BITSTAMP_TICKER_URL, LATEST_REVALIDATE_S);
    const ticker = json as { last?: string; timestamp?: string };
    const price = Number(ticker?.last);
    const seconds = Number(ticker?.timestamp);
    if (isPrice(price) && Number.isFinite(seconds)) {
      return { price, source: 'Bitstamp', at: new Date(seconds * 1000).toISOString(), daily: false };
    }
  } catch (error) {
    console.error('Bitstamp BTC-EUR price failed:', error);
  }
  return null;
}

/** One window's daily closes as [day, close], from Coinbase's daily candles [time, low, high, open, close, volume]. */
async function fetchWindow(index: number, todayMs: number): Promise<Array<[string, number]>> {
  const start = FIRST_DAY_MS + index * WINDOW_DAYS * DAY_MS;
  const end = start + (WINDOW_DAYS - 1) * DAY_MS;
  const finished = end < todayMs;
  const params = new URLSearchParams({
    granularity: '86400',
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
  });
  // The current window holds today's candle, whose close moves: an hour's cache.
  const { json } = await getJson(`${COINBASE_CANDLES_URL}?${params}`, finished ? 7 * 24 * 3600 : 3600);
  if (!Array.isArray(json)) return [];
  return json.flatMap((candle): Array<[string, number]> => {
    if (!Array.isArray(candle)) return [];
    const [time, , , , close, volume] = candle as number[];
    // Coinbase fills days after today with zero-volume placeholder candles.
    if (!Number.isFinite(time) || time * 1000 > todayMs || !isPrice(close) || !(volume > 0)) return [];
    return [[dayKey(time * 1000), close]];
  });
}

/** BTC's daily closing price in EUR for each UTC day from `startDay` to `endDay` (YYYY-MM-DD) that has one. */
export async function fetchBtcEurDailyCloses(startDay: string, endDay: string): Promise<Map<string, number>> {
  const todayMs = dayStart(dayKey(Date.now()));
  const from = Math.max(dayStart(startDay), FIRST_DAY_MS);
  const to = Math.min(dayStart(endDay), todayMs);
  const closes = new Map<string, number>();
  if (!(from <= to)) return closes;
  const firstWindow = Math.floor((from - FIRST_DAY_MS) / (WINDOW_DAYS * DAY_MS));
  const lastWindow = Math.floor((to - FIRST_DAY_MS) / (WINDOW_DAYS * DAY_MS));
  const windows = Array.from({ length: lastWindow - firstWindow + 1 }, (_, offset) => firstWindow + offset);
  // A few at a time: Coinbase limits public requests per second.
  for (let index = 0; index < windows.length; index += PARALLEL_WINDOWS) {
    const batch = await Promise.all(windows.slice(index, index + PARALLEL_WINDOWS).map((window) => fetchWindow(window, todayMs)));
    batch.flat().forEach(([day, close]) => {
      const ms = dayStart(day);
      if (ms >= from && ms <= to) closes.set(day, close);
    });
  }
  return closes;
}

/**
 * BTC's closing prices in EUR from `startDay` to `endDay`, as a lookup by day that gives null for a
 * day without one (before 2015-04-23, a future day, or no answer). Fetching a range lets the caller
 * start before it knows the exact day (the ECB rates' day, the last working day up to a date).
 */
export async function fetchBtcEurCloseLookup(startDay: string, endDay: string): Promise<(day: string) => BtcEurPrice | null> {
  try {
    const closes = await fetchBtcEurDailyCloses(startDay, endDay);
    return (day) => {
      const price = closes.get(day);
      return isPrice(price) ? { price, source: 'Coinbase', at: day, daily: true } : null;
    };
  } catch (error) {
    console.error('Coinbase BTC-EUR daily close failed:', error);
    return () => null;
  }
}

/** `rates` with BTC added (bitcoin per 1 EUR), when the ECB rates are EUR-based and a price is known. */
export function withBtcRate(rates: FxRatesResponse, btc: BtcEurPrice | null): FxRatesResponse {
  if (!btc || rates.base !== 'EUR') return rates;
  const { price, ...about } = btc;
  return { ...rates, rates: { ...rates.rates, BTC: 1 / price }, btc: about };
}
