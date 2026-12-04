import { NextResponse } from 'next/server';
import { daysAgo, fetchBtcEurDailyCloses, shiftDay } from '@/lib/btc-price';
import { BTC_FIRST_PRICE_DAY, ECB_FIRST_RATE_DAY } from '@/lib/fx';
import { buildBtcHistory } from '@/lib/btc-history';
import { isBitcoinUnit, isRateHistoryPair } from '@/lib/unit-data';

type FrankfurterResponse = {
  base: string;
  start_date: string;
  end_date: string;
  rates: Record<string, Record<string, number>>;
};

// Ensure each query is handled dynamically (don’t freeze the first render)
export const dynamic = 'force-dynamic';

// The allowlist is unit-data's currency list (isRateHistoryPair: two currencies, or BTC or sat
// against one), not a hand-copied one, so it can't drift from the supported currencies, as it once
// did. The client checks the same rule.

// ECB series are cached for an hour, as fetchFxRates caches the latest rates (the start day, part
// of the URL, only moves once a day).
const ECB_REVALIDATE_SECONDS = 3600;

/** A code as typed in the URL, in its listed case ("sat" is the only lowercase one). */
const normalizeCode = (code: string) => code.toUpperCase().replace(/^SAT$/, 'sat');

/** ECB rates from `startStr` on, as date -> rate of `to` per 1 `from`. */
async function fetchEcbSeries(startStr: string, from: string, to: string): Promise<FrankfurterResponse | null> {
  const apiUrl = new URL(`https://api.frankfurter.dev/v1/${startStr}..`);
  apiUrl.searchParams.set('base', from);
  apiUrl.searchParams.set('symbols', to);
  const res = await fetch(apiUrl.toString(), { next: { revalidate: ECB_REVALIDATE_SECONDS } });
  if (!res.ok) return null;
  return (await res.json()) as FrankfurterResponse;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = normalizeCode(searchParams.get('from') ?? 'EUR');
  const to = normalizeCode(searchParams.get('to') ?? 'USD');
  const rawDays = Number(searchParams.get('days') ?? '7');
  const isAllRange = Number.isFinite(rawDays) && rawDays > 365 * 5; // "All" button sends 8y sentinel
  const days = isAllRange
    ? 365 * 8
    : Number.isFinite(rawDays) && rawDays > 0
      ? Math.min(rawDays, 365 * 5)
      : 7;

  if (!isRateHistoryPair(from, to)) {
    return NextResponse.json({ error: 'Unsupported currency' }, { status: 400 });
  }

  // BTC or sat against a currency: Coinbase's daily BTC-EUR closes times the ECB rate of the
  // currency (the last one published on or before each day), as the converter computes them.
  if (isBitcoinUnit(from) || isBitcoinUnit(to)) {
    const currency = isBitcoinUnit(from) ? to : from;
    const startStr = isAllRange ? BTC_FIRST_PRICE_DAY : daysAgo(days + 1);
    try {
      const [closes, ecb] = await Promise.all([
        fetchBtcEurDailyCloses(startStr, daysAgo(0)),
        // A week earlier, so the first days have the ECB rate published before them.
        currency === 'EUR' ? Promise.resolve(null) : fetchEcbSeries(shiftDay(startStr, -7), 'EUR', currency),
      ]);
      if (currency !== 'EUR' && !ecb) throw new Error('ECB series unavailable');
      const ecbRates = new Map(Object.entries(ecb?.rates ?? {}).flatMap(([date, obj]) => (typeof obj[currency] === 'number' ? [[date, obj[currency]]] : [])));
      const points = buildBtcHistory({ from, to, closes, ecbRates: currency === 'EUR' ? null : ecbRates });
      const kept = isAllRange ? points : points.slice(-days);
      return NextResponse.json({
        base: from,
        quote: to,
        start_date: kept[0]?.date ?? startStr,
        end_date: kept[kept.length - 1]?.date ?? daysAgo(0),
        points: kept,
      });
    } catch (error) {
      console.error('BTC history error:', error);
      return NextResponse.json({ error: 'Failed to fetch FX history' }, { status: 502 });
    }
  }

  // For "All" we fetch everything Frankfurter has. Otherwise, fetch a window with buffer.
  const startStr = isAllRange ? ECB_FIRST_RATE_DAY : daysAgo(days + 10); // buffer for weekends/holidays

  const data = await fetchEcbSeries(startStr, from, to);
  if (!data) {
    return NextResponse.json({ error: 'Failed to fetch FX history' }, { status: 502 });
  }

  const points = Object.entries(data.rates)
    .map(([date, obj]) => ({ date, value: obj[to] }))
    .filter((p) => typeof p.value === 'number')
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(isAllRange ? undefined : -days);

  return NextResponse.json({
    base: from,
    quote: to,
    start_date: data.start_date,
    end_date: data.end_date,
    points,
  });
}
