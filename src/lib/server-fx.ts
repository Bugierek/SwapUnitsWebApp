import * as React from 'react';

import { fetchFxRates, type CurrencyCode, type FxRatesResponse } from '@/lib/fx';
import { getUnitsForCategory } from '@/lib/unit-data';

// Server-side ECB rates for pages that show currency values (currency pair pages, unit pages).
// Same symbol list (and order) PairConverter sends to /api/fx, so the server render and the
// API route share one cached Frankfurter response.
const FX_SYMBOLS = getUnitsForCategory('Currency')
  .map((unit) => unit.symbol as CurrencyCode)
  .filter((code) => code !== 'EUR');
const FX_TIMEOUT_MS = 3000;

// Latest ECB rates for currency pages. fetchFxRates caches for 1 hour (next.revalidate), so pages
// pick up new rates hourly. Any failure or a slow response falls back to client-side loading.
// cache() shares one request between generateMetadata and the page.
export const getServerFxRates = React.cache(async (): Promise<FxRatesResponse | null> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), FX_TIMEOUT_MS);
    });
    const data = await Promise.race([fetchFxRates('EUR', FX_SYMBOLS), timeout]);
    if (!data || typeof data.date !== 'string' || !data.rates || typeof data.rates !== 'object') {
      return null;
    }
    return data;
  } catch (error) {
    console.error('Server FX fetch failed:', error);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
});
