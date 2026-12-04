// BTC or sat against a currency, day by day, as the converter computes it: BTC's daily close in EUR
// times the ECB rate of the currency, the last one published on or before that day (the ECB
// publishes on working days, bitcoin trades every day). Plain function: /api/fx-history and tests.

import { bitcoinPerUnit, isBitcoinUnit } from '@/lib/unit-data';

export type RatePoint = { date: string; value: number };

/**
 * Points of `to` per 1 `from`, one per day with a close. One of `from`/`to` is BTC or sat, the other
 * a currency; `ecbRates` maps days to that currency per 1 EUR (null when the currency is EUR).
 */
export function buildBtcHistory({
  from,
  to,
  closes,
  ecbRates,
}: {
  from: string;
  to: string;
  closes: Map<string, number>;
  ecbRates: Map<string, number> | null;
}): RatePoint[] {
  const ecbDays = ecbRates ? [...ecbRates.keys()].sort() : [];
  let ecbIndex = -1;
  const points: RatePoint[] = [];
  for (const day of [...closes.keys()].sort()) {
    let rate = 1;
    if (ecbRates) {
      while (ecbIndex + 1 < ecbDays.length && ecbDays[ecbIndex + 1] <= day) ecbIndex += 1;
      if (ecbIndex < 0) continue;
      rate = ecbRates.get(ecbDays[ecbIndex]) as number;
    }
    const currencyPerBtc = (closes.get(day) as number) * rate;
    const value = isBitcoinUnit(from) ? currencyPerBtc * bitcoinPerUnit(from) : 1 / (currencyPerBtc * bitcoinPerUnit(to));
    points.push({ date: day, value });
  }
  return points;
}
