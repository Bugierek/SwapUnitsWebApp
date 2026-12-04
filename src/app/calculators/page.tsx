import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { DocumentTitle, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CALCULATOR_ICONS } from '@/components/calculators/calculator-icons';
import { CalculatorsIndexShell } from '@/components/calculators/calculator-page';
import { CALCULATORS, CALCULATORS_PATH } from '@/lib/calculators/registry';
import { pageMetadata } from '@/lib/page-metadata';

const title = msg('Electrical Calculators');

export const metadata = pageMetadata(CALCULATORS_PATH, {
  title,
  description:
    "Free electrical calculators: watts to amps, voltage drop, resistor color code, Ohm's law and AWG wire gauge, with the formulas, worked examples and sources.",
});

export default function CalculatorsPage() {
  return (
    <CalculatorsIndexShell
      title={title}
      intro={
        <p>
          <DocumentTitle title={msg('Electrical Calculators')} />
          <T>
            Calculators for the questions that come up with wiring and electronics. Each one shows its formula and a worked
            example, and cites where its numbers come from.
          </T>
        </p>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {CALCULATORS.map((calculator) => {
          const Icon = CALCULATOR_ICONS[calculator.slug];
          return (
            <li key={calculator.slug}>
              <Link
                href={calculator.path}
                className="group flex h-full gap-4 rounded-2xl border border-border/60 bg-card px-5 py-5 shadow-sm transition hover:border-primary/60 hover:bg-primary/5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-center justify-between gap-2 font-semibold text-foreground">
                    <T text={calculator.title} />
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                  </span>
                  <span className="text-sm text-muted-foreground">
                    <T text={calculator.summary} />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </CalculatorsIndexShell>
  );
}
