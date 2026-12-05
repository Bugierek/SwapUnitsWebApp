'use client';

import * as React from 'react';
import Link from '@/i18n/link';
import { UnitConverter, type UnitConverterHandle } from '@/components/unit-converter';
import { FxHistoryChart } from '@/components/fx-history-chart';
import type { UnitCategory } from '@/types';
import { pairUsesLiveRates } from '@/lib/unit-data';
import { useT } from '@/i18n/hooks';

type CurrencyCategoryContentProps = {
  category: UnitCategory;
  initialFromUnit: string;
  initialToUnit: string;
};

// The category page of a category with live rates (Currency, Bitcoin): the converter and, below it,
// the rate history of the selected pair, linked both ways (a point on the chart sets the date). In
// Bitcoin the chart shows for pairs with a currency only (BTC to sat is a fixed ratio).
export function CurrencyCategoryContent({
  category,
  initialFromUnit,
  initialToUnit,
}: CurrencyCategoryContentProps) {
  const t = useT();
  const [selectedFrom, setSelectedFrom] = React.useState(initialFromUnit);
  const [selectedTo, setSelectedTo] = React.useState(initialToUnit);
  const [highlightDate, setHighlightDate] = React.useState<Date | null>(null);
  const converterRef = React.useRef<UnitConverterHandle>(null);
  const isCurrency = category === 'Currency';
  const showChart = pairUsesLiveRates(category, selectedFrom, selectedTo);

  const handleUnitsChange = React.useCallback(
    (from: string, to: string) => {
      setSelectedFrom(from);
      setSelectedTo(to);
    },
    []
  );

  const handleDateChange = React.useCallback((date: Date | undefined) => {
    setHighlightDate(date ?? null);
  }, []);

  const handleDateSelect = React.useCallback((date: Date) => {
    setHighlightDate(date);
    converterRef.current?.setHistoricalDate(date);
  }, []);

  return (
    <>
      <section
        id="category-locked-converter"
        className="space-y-4 rounded-3xl border border-border/60 bg-card px-4 py-5 shadow-sm sm:px-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold text-foreground">
              {isCurrency ? t('Convert currencies instantly') : t('Convert bitcoin instantly')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isCurrency
                ? t('This converter shows currencies only. Pick any two and get results immediately.')
                : t('This converter shows bitcoin, satoshis and every currency, at the live bitcoin price. Pick any two and get results immediately.')}
            </p>
          </div>
          <Link href="/#converter" className="text-sm font-semibold text-primary-text transition hover:text-primary-text/80">
            {t('Open full converter')}
          </Link>
        </div>
        <UnitConverter
          ref={converterRef}
          lockedCategory={category}
          initialCategory={category}
          initialFromUnit={initialFromUnit}
          initialToUnit={initialToUnit}
          initialValue={1}
          hideFinder
          enableQuickstartTour={false}
          onUnitsChange={handleUnitsChange}
          onDateChange={handleDateChange}
        />
      </section>

      {showChart && (
        <section className="-mx-6 scroll-mt-20 lg:mx-0">
          <div className="space-y-4 rounded-3xl border border-border/60 bg-card px-4 py-5 shadow-sm sm:px-6">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold text-foreground">
                {isCurrency ? t('Historical exchange rates') : t('Historical bitcoin prices')}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isCurrency
                  ? t('Track how {from} to {to} rates have changed over time. Click on any point to select a historical date.', { from: selectedFrom, to: selectedTo })
                  : t('Track how the {from} to {to} price has changed over time. Click on any point to select a historical date.', { from: selectedFrom, to: selectedTo })}
              </p>
            </div>
            <FxHistoryChart
              from={selectedFrom}
              to={selectedTo}
              className="mt-4"
              highlightDate={highlightDate}
              onDateSelect={handleDateSelect}
            />
          </div>
        </section>
      )}
    </>
  );
}
