export type CurrencyCode =
  | 'EUR'
  | 'USD'
  | 'GBP'
  | 'CHF'
  | 'JPY'
  | 'PLN'
  | 'CAD'
  | 'AUD'
  | 'NZD'
  | 'SEK'
  | 'NOK'
  | 'DKK'
  | 'BRL'
  | 'CNY'
  | 'CZK'
  | 'HKD'
  | 'HUF'
  | 'IDR'
  | 'ILS'
  | 'INR'
  | 'ISK'
  | 'KRW'
  | 'MXN'
  | 'MYR'
  | 'PHP'
  | 'RON'
  | 'SGD'
  | 'THB'
  | 'TRY'
  | 'ZAR';

/** The first day of the ECB reference rates (Frankfurter's oldest): the date pickers' minimum for currencies. */
export const ECB_FIRST_RATE_DAY = '1999-01-04';

/** The first day with a daily BTC-EUR price (Coinbase's market opened then): the date pickers' minimum for bitcoin. */
export const BTC_FIRST_PRICE_DAY = '2015-04-23';

/** The date pickers' minimum: the first day with a price for bitcoin pairs, else the first ECB day. */
export const firstRateDate = (btc: boolean): Date =>
  new Date(`${btc ? BTC_FIRST_PRICE_DAY : ECB_FIRST_RATE_DAY}T00:00:00Z`);

/** A currency code or BTC: what convertCurrency converts between. */
export type RateCode = CurrencyCode | 'BTC';

export type FxRatesResponse = {
  base: CurrencyCode;
  date: string; // YYYY-MM-DD in UTC
  /**
   * Units of each currency per 1 `base`. With `btc=1` (/api/fx, /api/fx/historical) also BTC: bitcoin
   * per 1 EUR, from the BTC-EUR price (btc-price.ts), absent when that price couldn't be loaded.
   */
  rates: Record<CurrencyCode, number> & { BTC?: number };
  /** Where and when the BTC price is from: the live price's time, or the day of a daily close. */
  btc?: { source: string; at: string; daily: boolean };
};

const FRANKFURTER_BASE_URL = process.env.FRANKFURTER_BASE_URL?.trim()
  || 'https://api.frankfurter.dev/v1';

export async function fetchFxRates(
  base: CurrencyCode = 'EUR',
  symbols?: CurrencyCode[],
): Promise<FxRatesResponse> {
  // Frankfurter latest automatically returns the most recent business-day rate (e.g., Friday on weekends/holidays)
  // Frankfurter uses `base` in docs; keep it predictable.
  const params = new URLSearchParams({ base });
  if (symbols && symbols.length > 0) {
    params.set('symbols', symbols.join(','));
  }

  const res = await fetch(`${FRANKFURTER_BASE_URL}/latest?${params.toString()}`, {
    // Short cache to get fresh data multiple times per day
    next: { revalidate: 60 * 60 }, // 1 hour
  });

  if (!res.ok) {
    throw new Error(`FX API error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  return json as FxRatesResponse;
}

export async function fetchHistoricalFxRates(
  date: Date | string,
  base: CurrencyCode = 'EUR',
  symbols?: CurrencyCode[],
): Promise<FxRatesResponse> {
  // Format date as YYYY-MM-DD in UTC
  const dateStr = typeof date === 'string' 
    ? date 
    : date.toISOString().split('T')[0];
  
  // Validate date range (Frankfurter has data from ECB_FIRST_RATE_DAY)
  const minDate = firstRateDate(false);
  const maxDate = new Date();
  maxDate.setHours(0, 0, 0, 0); // Today at midnight UTC
  
  const requestDate = new Date(dateStr + 'T00:00:00Z');
  if (requestDate < minDate || requestDate > maxDate) {
    throw new Error(`Date must be between ${ECB_FIRST_RATE_DAY} and today`);
  }

  const params = new URLSearchParams({ base });
  if (symbols && symbols.length > 0) {
    params.set('symbols', symbols.join(','));
  }

  const res = await fetch(
    `${FRANKFURTER_BASE_URL}/${dateStr}?${params.toString()}`, 
    {
      // Cache historical rates more aggressively (they don't change)
      next: { revalidate: 60 * 60 * 24 * 7 }, // 7 days
    }
  );

  if (!res.ok) {
    throw new Error(`Historical FX API error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  return json as FxRatesResponse;
}

export function convertCurrency(
  amount: number,
  from: RateCode,
  to: RateCode,
  base: CurrencyCode,
  rates: FxRatesResponse['rates'],
): number {
  if (from === to) return amount;

  if (from === base) {
    const rTo = rates[to];
    if (!rTo) throw new Error(`Missing FX rate for ${to}`);
    return amount * rTo;
  }

  if (to === base) {
    const rFrom = rates[from];
    if (!rFrom) throw new Error(`Missing FX rate for ${from}`);
    return amount / rFrom;
  }

  const rFrom = rates[from];
  const rTo = rates[to];
  if (!rFrom || !rTo) throw new Error(`Missing FX rate(s) for ${from} or ${to}`);

  const amountInBase = amount / rFrom;
  return amountInBase * rTo;
}
