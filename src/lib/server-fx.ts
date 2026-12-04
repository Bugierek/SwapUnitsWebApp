import * as React from 'react';

import { fetchLatestBtcEur, withBtcRate } from '@/lib/btc-price';
import { fetchFxRates, type CurrencyCode, type FxRatesResponse } from '@/lib/fx';
import { getUnitsForCategory, usesBtcPrice, usesLiveRates } from '@/lib/unit-data';
import type { UnitCategory } from '@/types';

// Server-side ECB rates for pages that show currency values (currency pair pages, unit pages).
// Same symbol list (and order) PairConverter sends to /api/fx, so the server render and the
// API route share one cached Frankfurter response.
const FX_SYMBOLS = getUnitsForCategory('Currency')
  .map((unit) => unit.symbol as CurrencyCode)
  .filter((code) => code !== 'EUR');
const FX_TIMEOUT_MS = 3000;

/** `promise`'s value, or null when it takes longer than FX_TIMEOUT_MS. */
async function withTimeout<T>(promise: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), FX_TIMEOUT_MS);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// Latest ECB rates for currency pages. fetchFxRates caches for 1 hour (next.revalidate), so pages
// pick up new rates hourly. Any failure or a slow response falls back to client-side loading.
// cache() shares one request between generateMetadata and the page.
export const getServerFxRates = React.cache(async (): Promise<FxRatesResponse | null> => {
  try {
    const data = await withTimeout(fetchFxRates('EUR', FX_SYMBOLS));
    if (!data || typeof data.date !== 'string' || !data.rates || typeof data.rates !== 'object') {
      return null;
    }
    return data;
  } catch (error) {
    console.error('Server FX fetch failed:', error);
    return null;
  }
});

// The ECB rates with BTC added, for Bitcoin's pages (pair pages with a currency, BTC and sat's unit
// pages). The BTC price is cached for a minute, so these pages regenerate at most once a minute;
// without a price in time the ECB rates come back alone (the currency values then show "—", and the
// pair pages load the price client-side).
export const getServerFxRatesWithBtc = React.cache(async (): Promise<FxRatesResponse | null> => {
  const [rates, btc] = await Promise.all([getServerFxRates(), withTimeout(fetchLatestBtcEur())]);
  return rates ? withBtcRate(rates, btc) : null;
});

/** The rates a category's server pages need: ECB for Currency, ECB and BTC for Bitcoin, none otherwise. */
export function getServerRatesForCategory(category: UnitCategory): Promise<FxRatesResponse | null> {
  if (usesBtcPrice(category)) return getServerFxRatesWithBtc();
  return usesLiveRates(category) ? getServerFxRates() : Promise.resolve(null);
}
