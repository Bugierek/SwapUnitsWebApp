"use client";

import * as React from 'react';
import Link from 'next/link';

import type { UnitCategory } from '@/types';
import { Input } from '@/components/ui/input';
import { convertNumericValue } from '@/lib/conversion-math';
import type { FxContext } from '@/lib/conversion-formula';
import { formatResultNumber, getDecimalPrecisionFromInput } from '@/lib/number-format';
import { unitNameInSentence } from '@/lib/unit-label';
import { useLocale, useNames, useNumbers, useT } from '@/i18n/hooks';
import { DocumentTitle } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { toDisplayInput, toInputValue } from '@/i18n/numbers';

/** A category's name mid-sentence in the chosen language (English: as unit-pages writes it). */
export function CategoryInSentence({ category, name }: { category: string; name: string }) {
  const names = useNames();
  const { locale } = useLocale();
  return <>{locale === 'en' ? unitNameInSentence(name) : names.categoryInSentence(category, name)}</>;
}

/** The unit page's tab title in the chosen language (the server's <title> is English). */
export function UnitDocumentTitle({ category, symbol, name }: { category: string; symbol: string; name: string }) {
  const names = useNames();
  const vars = React.useMemo(() => ({ unit: names.unit(category, symbol, name), symbol }), [names, category, symbol, name]);
  return <DocumentTitle title={msg('{unit} ({symbol}): Definition and Conversions')} vars={vars} />;
}

type UnitValueTableUnit = {
  symbol: string;
  name: string;
  /** The unit's own page. */
  href: string;
  /** The pair page from this unit to it (the amount is added as ?value=). */
  pairHref: string;
};

type UnitValueTableProps = {
  category: UnitCategory;
  symbol: string;
  units: UnitValueTableUnit[];
  initialValue: number;
  /** ECB rates for a currency (rendered on the server; the page revalidates hourly). */
  fxContext?: FxContext | null;
};

/** The typed amount without thousands separators ("1,000" -> 1000), or null if it isn't a number. */
const parseAmount = (cleaned: string): number | null => {
  if (cleaned === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
};

// The amount in every other unit of the category, formatted like the converter's result box, so
// "1 ft" reads the same here as on the homepage. Each value opens its pair page with the amount.
// Its links don't prefetch: a table of 10–30 pair pages would download them all as it scrolls.
export function UnitValueTable({ category, symbol, units, initialValue, fxContext }: UnitValueTableProps) {
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const { locale } = useLocale();
  const [amountText, setAmountText] = React.useState(String(initialValue));
  const cleanedAmount = amountText.replace(/,/g, '').trim();
  const amount = parseAmount(cleanedAmount);
  const precisionHint = getDecimalPrecisionFromInput(cleanedAmount);
  const inputId = React.useId();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={inputId} className="text-sm font-medium text-foreground">
          {t('Amount in {symbol}', { symbol })}
        </label>
        <Input
          id={inputId}
          inputMode="decimal"
          value={toDisplayInput(amountText, locale)}
          onChange={(event) => setAmountText(toInputValue(event.target.value, locale))}
          className="w-40 font-mono"
          autoComplete="off"
          aria-describedby={amount === null ? `${inputId}-error` : undefined}
        />
        {amount === null && (
          <p id={`${inputId}-error`} className="text-sm text-muted-foreground">
            {t('Type a number, such as 2.5')}
          </p>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">
            {t('{amount} in every other unit', { amount: amount === null ? symbol : `${toDisplayInput(amountText, locale)} ${symbol}` })}
          </caption>
          <thead>
            <tr className="border-b border-border/60 text-left text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-medium">{t('Unit')}</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">{t('Value')}</th>
            </tr>
          </thead>
          <tbody>
            {units.map((unit) => {
              const converted =
                amount === null ? null : convertNumericValue(category, symbol, unit.symbol, amount, fxContext ?? undefined);
              const formatted = converted === null ? '—' : formatResultNumber(converted, 'normal', precisionHint).formattedString;
              const pairHref = amount === null ? unit.pairHref : `${unit.pairHref}?value=${encodeURIComponent(String(amount))}`;
              return (
                <tr key={unit.symbol} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-2.5">
                    <Link href={unit.href} prefetch={false} className="text-foreground transition hover:text-primary-text">
                      {names.unit(category, unit.symbol, unit.name)}
                    </Link>{' '}
                    <span className="font-mono text-muted-foreground">{unit.symbol}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link
                      href={pairHref}
                      prefetch={false}
                      className="whitespace-nowrap font-mono font-semibold text-primary-text transition hover:text-primary-text/80"
                      title={t('{from} to {to}', { from: symbol, to: unit.symbol })}
                    >
                      {numbers.text(formatted)} {unit.symbol}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
