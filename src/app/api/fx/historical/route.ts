import { NextResponse } from 'next/server';

import { fetchBtcEurCloseLookup, shiftDay, withBtcRate } from '@/lib/btc-price';
import { BTC_FIRST_PRICE_DAY, fetchHistoricalFxRates, type CurrencyCode } from '@/lib/fx';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date');
  const base = (searchParams.get('base') || 'EUR').toUpperCase() as CurrencyCode;
  const symbolsParam = searchParams.get('symbols');
  const symbols = symbolsParam
    ? (symbolsParam.split(',').map((s) => s.toUpperCase()) as CurrencyCode[])
    : undefined;

  if (!date) {
    return NextResponse.json(
      { error: 'Date parameter is required (YYYY-MM-DD format)' },
      { status: 400 }
    );
  }

  // Validate date format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: 'Invalid date format. Use YYYY-MM-DD' },
      { status: 400 }
    );
  }

  try {
    // btc=1 adds BTC's closing price on the day the ECB rates are from (the last working day up to
    // `date`), so both are from the day the converter shows. The closes of the week up to `date` are
    // fetched alongside the ECB rates, which then name the day.
    const wantsBtc = searchParams.get('btc') === '1' && date >= BTC_FIRST_PRICE_DAY;
    const [rates, closeOn] = await Promise.all([
      fetchHistoricalFxRates(date, base, symbols),
      wantsBtc ? fetchBtcEurCloseLookup(shiftDay(date, -7), date) : null,
    ]);
    const data = closeOn ? withBtcRate(rates, closeOn(rates.date)) : rates;

    // Cache historical rates aggressively (they never change), unless the BTC price asked for is
    // missing (a day before bitcoin's first price has none to miss).
    const complete = !wantsBtc || Boolean(data.btc);
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': complete
          ? 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800'
          : 'public, max-age=60, s-maxage=60',
      },
    });
  } catch (error: unknown) {
    console.error('Historical FX API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Historical FX API error' },
      { status: 500 },
    );
  }
}
