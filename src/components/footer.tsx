
'use client'; // Convert to client component for useEffect and useState

import * as React from 'react';
import Link, { useLocalizedPath } from '@/i18n/link';
import { Github, ArrowUpRight } from 'lucide-react';
import { CryptoTipDialog } from '@/components/crypto-tip-dialog';
import { FeatureRequestDialog } from '@/components/feature-request-dialog';
import { BrowserExtensionDialog } from '@/components/browser-extension-dialog';
import { PRIVACY_POLICY_PATH, openCookieSettings } from '@/components/analytics-consent';
import { categoryDisplayOrder } from '@/lib/unit-data';
import { CALCULATORS_PATH, HOLIDAYS_PATH } from '@/lib/calculators/registry';
import { useNumbers, useT } from '@/i18n/hooks';

const FOOTER_PILL_CLASS =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-border/60 bg-[hsl(var(--control-background))]/80 px-3.5 py-1.5 text-sm font-semibold text-foreground transition hover:border-primary/60 hover:bg-primary/10 hover:text-primary';

export function Footer() {
  const t = useT();
  const numbers = useNumbers();
  const localizedPath = useLocalizedPath();
  const currentYear = new Date().getFullYear();
  const [visitCount, setVisitCount] = React.useState<number | null>(null);

  React.useEffect(() => {
    // Ensure this code runs only on the client
    if (typeof window === 'undefined') {
      return;
    }

    let count = 0;
    try {
      const storedCount = window.localStorage.getItem('swapUnitsVisitCount'); // Changed localStorage key
      count = storedCount ? parseInt(storedCount, 10) : 0;
      if (Number.isNaN(count)) {
        count = 0; // Reset if parsing fails
      }
    } catch (error) {
      console.error('Error reading localStorage:', error);
      count = 0; // Fallback if localStorage is restricted or fails
    }

    // Increment count for the new visit
    const newCount = count + 1;

    React.startTransition(() => {
      setVisitCount(newCount);
    });

    try {
      window.localStorage.setItem('swapUnitsVisitCount', String(newCount)); // Changed localStorage key
    } catch (error) {
      console.error('Error writing to localStorage:', error);
      // Continue without storing if localStorage fails
    }
  }, []); // Empty dependency array ensures this runs once on mount

  return (
    <footer className="mt-auto w-full border-t border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-3 text-sm text-muted-foreground">
            <p className="text-base font-semibold text-foreground">
              {t('© {year} SwapUnits.com · Built for precise, everyday conversions. Open source.', { year: currentYear })}
            </p>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <CryptoTipDialog />
              <FeatureRequestDialog />
              <BrowserExtensionDialog />
              <a
                href={localizedPath('/widget-builder')}
                className={FOOTER_PILL_CLASS}
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                {t('Build widget')}
              </a>
              <Link
                href="/units"
                prefetch={false}
                className={FOOTER_PILL_CLASS}
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                {t('All units')}
              </Link>
              <a
                href={localizedPath('/unit-notations')}
                className={FOOTER_PILL_CLASS}
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                {t('Unit notations')}
              </a>
              <a
                href={localizedPath('/compound-unit-converter')}
                className={FOOTER_PILL_CLASS}
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                {t('Compound units')}
              </a>
              <Link
                href={CALCULATORS_PATH}
                prefetch={false}
                className={FOOTER_PILL_CLASS}
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                {t('Calculators')}
              </Link>
              <Link
                href={HOLIDAYS_PATH}
                prefetch={false}
                className={FOOTER_PILL_CLASS}
              >
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                {t('Public holidays')}
              </Link>
              <a
                href="https://github.com/Bugierek/SwapUnitsWebApp"
                target="_blank"
                rel="noreferrer"
                className={FOOTER_PILL_CLASS}
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                GitHub
              </a>
            </div>
            <p>
              {t('Your history, favorites, and formatting preferences stay local to your device so you can focus on results—not settings.')}
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-1">
              <a href={PRIVACY_POLICY_PATH} className="underline-offset-2 hover:text-foreground hover:underline">
                {t('Privacy policy')}
              </a>
              <button type="button" onClick={openCookieSettings} className="underline-offset-2 hover:text-foreground hover:underline">
                {t('Cookie settings')}
              </button>
            </p>
            <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
              <span className="rounded-full bg-[hsl(var(--control-background))]/70 px-3 py-1 text-foreground">{t('No sign-up')}</span>
              <span className="rounded-full bg-[hsl(var(--control-background))]/70 px-3 py-1 text-foreground">
                {t.plural(categoryDisplayOrder.length, '{count} category', '{count} categories')}
              </span>
              <span className="rounded-full bg-[hsl(var(--control-background))]/70 px-3 py-1 text-foreground">{t('Offline ready')}</span>
            </div>
          </div>

          <div className="flex w-full max-w-full md:max-w-[280px] lg:max-w-xs flex-col items-center gap-2 rounded-3xl border border-border/70 bg-[hsl(var(--control-background))] px-6 py-5 text-center text-sm font-medium text-foreground shadow-[0_14px_45px_-35px_rgba(79,70,229,0.55)]">
            <span className="text-xs uppercase tracking-[0.4em] text-muted-foreground">{t('Sessions tracked')}</span>
            <span className="text-2xl font-semibold text-foreground">
              {visitCount !== null ? numbers.count(visitCount) : '—'}
            </span>
            <span className="text-xs text-muted-foreground">{t('Stored locally on this browser')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
