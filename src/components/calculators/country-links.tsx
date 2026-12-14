import * as React from 'react';

import Link from '@/i18n/link';
import { T } from '@/i18n/components';
import { CountryFlag } from '@/components/country-flag';
import { COUNTRIES, COUNTRY_CODES, type CountryCode } from '@/lib/calculators/holidays';

/** Every holiday country's page, with its flag: its business days or its public holidays page. */
export function CountryLinks({ href, except }: { href: (country: CountryCode) => string; except?: CountryCode }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {COUNTRY_CODES.filter((country) => country !== except).map((country) => (
        <li key={country}>
          <Link
            href={href(country)}
            prefetch={false}
            className="flex items-center gap-2 rounded-xl border border-border/60 bg-card px-3 py-2 text-sm font-medium text-foreground transition hover:border-primary/60 hover:bg-primary/5"
          >
            <CountryFlag country={country} />
            <T text={COUNTRIES[country].label} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
