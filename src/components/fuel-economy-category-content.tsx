'use client';

import { Zap } from 'lucide-react';

import type { VehiclePreset } from '@/types';
import { EvEfficiencyTable } from '@/components/ev-efficiency-table';
import { formatFxDateLabel } from '@/lib/conversion-formula';
import { useT, useLocale } from '@/i18n/hooks';
import { EV_DATA_PULLED_ON, EV_DATA_SOURCE_LABEL } from '@/lib/ev-models';

interface FuelEconomyCategoryContentProps {
  models: VehiclePreset[];
}

export function FuelEconomyCategoryContent({ models }: FuelEconomyCategoryContentProps) {
  const t = useT();
  const { intlLocale } = useLocale();
  return (
    <section className="space-y-4 rounded-3xl border border-border/60 bg-card px-6 py-6 shadow-sm">
      <div className="flex items-center gap-2">
        <Zap className="h-5 w-5 text-primary" aria-hidden="true" />
        <h2 className="text-xl font-semibold text-foreground">{t('EV efficiency by model')}</h2>
      </div>
      <p className="text-sm text-muted-foreground">
        {t('EPA combined efficiency and range for popular EVs. Select a model to open it in the converter.')}
      </p>
      <EvEfficiencyTable models={models} />
      <p className="text-xs text-muted-foreground">
        {t(
          'Source: {source} vehicle data, retrieved {date}. EPA measures kWh/100mi at the wall, so it includes charging losses; MPGe uses EPA’s 33.7 kWh per gallon of gasoline.',
          { source: EV_DATA_SOURCE_LABEL, date: formatFxDateLabel(EV_DATA_PULLED_ON, intlLocale) },
        )}
      </p>
    </section>
  );
}
