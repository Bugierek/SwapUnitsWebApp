import { NextResponse } from 'next/server';

import { fetchLatestBtcEur, withBtcRate } from '@/lib/btc-price';
import { fetchFxRates, type CurrencyCode } from '@/lib/fx';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const base = (searchParams.get('base') || 'EUR').toUpperCase() as CurrencyCode;
  const symbolsParam = searchParams.get('symbols');
  const symbols = symbolsParam
    ? (symbolsParam.split(',').map((s) => s.toUpperCase()) as CurrencyCode[])
    : undefined;

  // btc=1 adds BTC (the Bitcoin category's rates). Without a BTC price the ECB rates still come back.
  const withBtc = searchParams.get('btc') === '1';

  try {
    const [rates, btc] = await Promise.all([
      fetchFxRates(base, symbols),
      withBtc ? fetchLatestBtcEur() : Promise.resolve(null),
    ]);
    const data = withBtcRate(rates, btc);

    return NextResponse.json(data, {
      headers: {
        // Shorter cache for latest rates to get fresh data more often
        'Cache-Control': 'public, max-age=60, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (error: unknown) {
    console.error('FX API error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'FX API error' },
      { status: 500 },
    );
  }
}
