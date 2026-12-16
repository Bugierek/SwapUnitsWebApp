import * as React from 'react';
import { Sigma } from 'lucide-react';

import { CompoundConverter } from '@/components/compound-converter';
import { useT } from '@/i18n/hooks';

/** The compound unit converter, where the finder hands off expressions such as kN/cm² (?q=). */
export function CompoundScreen() {
  const t = useT();
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 pt-5 sm:px-6">
      <section className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Sigma className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{t('Compound unit converter')}</h1>
      </section>
      <CompoundConverter />
    </div>
  );
}
