import * as React from 'react';
import { ChevronRight } from 'lucide-react';

import Link from '@/i18n/link';
import { CALCULATOR_ICONS } from '@/components/calculators/calculator-icons';
import { useT } from '@/i18n/hooks';
import { CALCULATOR_GROUPS, getCalculatorsInGroup } from '@/lib/calculators/registry';

import { useAppStrings } from '../strings';
import { CARD_CLASS } from './styles';

/** Every calculator, in the website's four groups. */
export function CalculatorsScreen() {
  const t = useT();
  const s = useAppStrings();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-2 pt-4 sm:px-3">
      <h1 className="px-2 text-2xl font-semibold tracking-tight text-foreground">{s('Calculators')}</h1>
      {CALCULATOR_GROUPS.map((group) => (
        <section key={group.key} className={CARD_CLASS} aria-label={t(group.name)}>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{t(group.name)}</h2>
          <ul className="divide-y divide-border/50">
            {getCalculatorsInGroup(group.key).map((calculator) => {
              const Icon = CALCULATOR_ICONS[calculator.slug];
              return (
                <li key={calculator.slug}>
                  <Link href={calculator.path} className="group flex items-center gap-3 py-3 active:opacity-70">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-tight text-foreground">{t(calculator.title)}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{t(calculator.summary)}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
