import * as React from 'react';
import { ArrowUpRight } from 'lucide-react';

import { CALCULATOR_ICONS } from '@/components/calculators/calculator-icons';
import { useLocale, useT } from '@/i18n/hooks';
import { getCalculator, type CalculatorSlug } from '@/lib/calculators/registry';
import type { CountryCode } from '@/lib/calculators/holidays';
import { WORKING_DAYS_YEAR } from '@/lib/calculators/working-days';

import { SITE_URL, useAppRouter } from '../router';
import { useAppStrings } from '../strings';
import { Loading } from './loading';

// Each calculator is the website's own client component, loaded when it's opened (the chunks are
// in the app, so this works offline). The explanations, worked examples, FAQ and sources stay on
// the website's page, one tap away.

type CalculatorProps = { locale: string; country?: CountryCode };

const lazy = <T,>(load: () => Promise<T>, pick: (module: T) => React.ComponentType<CalculatorProps>) =>
  React.lazy(() => load().then((module) => ({ default: pick(module) })));

const CALCULATOR_COMPONENTS: Record<CalculatorSlug, React.LazyExoticComponent<React.ComponentType<CalculatorProps>>> = {
  height: lazy(
    () => import('@/components/calculators/height-calculator'),
    // As on the website: feet and inches in English, centimetres in the other languages.
    (m) => ({ locale }) => <m.HeightCalculator initial={locale === 'en' ? { feet: 5, inches: 9 } : { cm: 175 }} />,
  ),
  time: lazy(() => import('@/components/calculators/time-calculator'), (m) => () => <m.TimeCalculator />),
  hours: lazy(() => import('@/components/calculators/hours-calculator'), (m) => () => <m.HoursCalculator />),
  date: lazy(() => import('@/components/calculators/date-calculators'), (m) => () => <m.DateCalculator />),
  'days-between-dates': lazy(() => import('@/components/calculators/date-calculators'), (m) => () => <m.DaysBetweenCalculator />),
  age: lazy(() => import('@/components/calculators/date-calculators'), (m) => () => <m.AgeCalculator />),
  'business-days': lazy(
    () => import('@/components/calculators/business-days-calculator'),
    // A country picked in the calculator opens its page (/calculators/business-days/<country>):
    // here, the calculator preset to that country's year, as on the website.
    (m) => ({ country }) => (
      <m.BusinessDaysCalculator
        key={country ?? 'default'}
        preset={country ? { start: `${WORKING_DAYS_YEAR}-01-01`, end: `${WORKING_DAYS_YEAR}-12-31`, country } : undefined}
      />
    ),
  ),
  'vacation-planner': lazy(
    () => import('@/components/calculators/vacation-planner'),
    (m) => () => <m.VacationPlanner years={[WORKING_DAYS_YEAR, WORKING_DAYS_YEAR + 1]} />,
  ),
  concrete: lazy(() => import('@/components/calculators/concrete-calculator'), (m) => () => <m.ConcreteCalculator />),
  'square-footage': lazy(() => import('@/components/calculators/square-footage-calculator'), (m) => () => <m.SquareFootageCalculator />),
  'cubic-feet': lazy(() => import('@/components/calculators/cubic-feet-calculator'), (m) => () => <m.CubicFeetCalculator />),
  gravel: lazy(() => import('@/components/calculators/gravel-calculator'), (m) => () => <m.GravelCalculator />),
  paint: lazy(() => import('@/components/calculators/paint-calculator'), (m) => () => <m.PaintCalculator />),
  'pool-volume': lazy(() => import('@/components/calculators/pool-volume-calculator'), (m) => () => <m.PoolVolumeCalculator />),
  'watts-to-amps': lazy(() => import('@/components/calculators/watts-amps-calculator'), (m) => () => <m.WattsAmpsCalculator />),
  'voltage-drop': lazy(() => import('@/components/calculators/voltage-drop-calculator'), (m) => () => <m.VoltageDropCalculator />),
  'resistor-color-code': lazy(() => import('@/components/calculators/resistor-color-calculator'), (m) => () => <m.ResistorColorCalculator />),
  'ohms-law': lazy(() => import('@/components/calculators/ohms-law-calculator'), (m) => () => <m.OhmsLawCalculator />),
  'wire-gauge': lazy(() => import('@/components/calculators/wire-gauge-calculator'), (m) => () => <m.WireGaugeCalculator />),
};

export function CalculatorScreen({ slug, country }: { slug: CalculatorSlug; country?: CountryCode }) {
  const t = useT();
  const s = useAppStrings();
  const { locale } = useLocale();
  const { location, openWebsite } = useAppRouter();
  const entry = getCalculator(slug);
  const Icon = CALCULATOR_ICONS[slug];
  const Calculator = CALCULATOR_COMPONENTS[slug];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 pt-5 sm:px-6">
      <section className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{t(entry.title)}</h1>
          <p className="text-sm text-muted-foreground">{t(entry.summary)}</p>
        </div>
      </section>

      <React.Suspense
        fallback={<Loading />}
      >
        <Calculator locale={locale} country={country} />
      </React.Suspense>

      <a
        href={`${SITE_URL}${location.pathname}`}
        onClick={(event) => {
          event.preventDefault();
          openWebsite(location.pathname);
        }}
        className="flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm font-medium text-foreground transition active:border-primary/60 active:bg-primary/5"
      >
        {s('Formula, worked examples and sources on swapunits.com')}
        <ArrowUpRight className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      </a>
    </div>
  );
}
