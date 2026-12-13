import * as React from 'react';

import Link from '@/i18n/link';
import { T } from '@/i18n/components';
import { LINK_CLASS } from '@/components/calculators/calculator-page';
import { COUNTRIES, COUNTRY_CODES, type CountryCode } from '@/lib/calculators/holidays';
import { workingDaysPath } from '@/lib/calculators/working-days';

/** Links to every country's working days page for a year: on the business days page and each country's page. */
export function WorkingDaysCountryLinks({ year, except }: { year: number; except?: CountryCode }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3">
      {COUNTRY_CODES.filter((country) => country !== except).map((country) => (
        <li key={country}>
          <Link href={workingDaysPath(year, country)} prefetch={false} className={LINK_CLASS}>
            <T text={COUNTRIES[country].label} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
