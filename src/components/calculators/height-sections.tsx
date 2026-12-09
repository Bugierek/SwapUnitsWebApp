import * as React from 'react';
import Link from '@/i18n/link';

import { N, T } from '@/i18n/components';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LINK_CLASS } from '@/components/calculators/calculator-page';
import { msg } from '@/i18n/translate';
import { formatPlain } from '@/lib/calculators/format';
import {
  CM_PER_IN,
  IN_PER_FT,
  US_ADULT_HEIGHTS,
  cmFromFeetInches,
  cmHeightPage,
  compareHeight,
  feetHeightPage,
  feetInchesFromCm,
  formatFeetInches,
  type HeightGroup,
} from '@/lib/calculators/height';

// Pieces the height converter's pages share: the working, how a height compares with US adults,
// tables of heights that link to their pages and the FAQ answers.

export const Strong = ({ children }: { children: string }) => (
  <span className="font-semibold text-foreground">
    <N>{children}</N>
  </span>
);

// Feet and inches to centimetres, step by step.
export function FeetWorking({ feet, inches }: { feet: number; inches: number }) {
  const total = feet * IN_PER_FT + inches;
  const cm = cmFromFeetInches(feet, inches);
  return (
    <ul className="list-disc space-y-1 pl-5">
      <li>
        <T vars={{ feet, inches: <N>{formatPlain(inches, 3)}</N>, total: <N>{formatPlain(total, 4)}</N> }}>{'{feet} ft × 12 + {inches} in = {total} in'}</T>
      </li>
      <li>
        <T vars={{ total: <N>{formatPlain(total, 4)}</N>, cm: <Strong>{`${formatPlain(cm, 6)} cm`}</Strong> }}>{'{total} in × 2.54 = {cm}'}</T>
      </li>
      <li>
        <T vars={{ cm: <N>{formatPlain(cm, 6)}</N>, m: <N>{formatPlain(cm / 100, 6)}</N> }}>{'{cm} cm ÷ 100 = {m} m'}</T>
      </li>
    </ul>
  );
}

// Centimetres to feet and inches, step by step.
export function CmWorking({ cm }: { cm: number }) {
  const { feet, inches, rounded } = feetInchesFromCm(cm);
  const totalText = <N>{formatPlain(cm / CM_PER_IN, 4)}</N>;
  return (
    <ul className="list-disc space-y-1 pl-5">
      <li>
        <T vars={{ cm: <N>{formatPlain(cm, 6)}</N>, total: totalText }}>{'{cm} cm ÷ 2.54 = {total} in'}</T>
      </li>
      <li>
        <T vars={{ total: totalText, feet, rest: <N>{formatPlain(inches, 4)}</N>, height: <Strong>{formatFeetInches(feet, inches)}</Strong> }}>
          {'{total} in − {feet} × 12 in = {rest} in, so {height}'}
        </T>
      </li>
      <li>
        <T vars={{ height: <Strong>{formatFeetInches(rounded.feet, rounded.inches)}</Strong> }}>{'To the nearest inch: {height}'}</T>
      </li>
    </ul>
  );
}

const GROUPS: Array<{ key: HeightGroup; taller: string; shorter: string }> = [
  { key: 'men', taller: msg('Taller than about {percent} % of US men'), shorter: msg('Shorter than about {percent} % of US men') },
  { key: 'women', taller: msg('Taller than about {percent} % of US women'), shorter: msg('Shorter than about {percent} % of US women') },
];

export function HeightComparison({ cm }: { cm: number }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {GROUPS.map(({ key, taller, shorter }) => {
        const { taller: isTaller, percent } = compareHeight(cm, key);
        return (
          <li key={key}>
            <T text={isTaller ? taller : shorter} vars={{ percent: String(percent) }} />
          </li>
        );
      })}
    </ul>
  );
}

// The CDC's averages, as a sentence under the comparison.
export function AverageHeights() {
  const men = US_ADULT_HEIGHTS.men.mean;
  const women = US_ADULT_HEIGHTS.women.mean;
  const feet = (cm: number) => {
    const { feet: ft, inches } = feetInchesFromCm(cm);
    return formatFeetInches(ft, inches);
  };
  return (
    <p>
      <T
        vars={{
          men: <N>{`${formatPlain(men, 4)} cm (${feet(men)})`}</N>,
          women: <N>{`${formatPlain(women, 4)} cm (${feet(women)})`}</N>,
        }}
      >
        {'The average US man age 20 and older is {men} tall and the average woman {women}, as measured by the CDC in 2021–2023. The percentages are worked out from the percentiles the CDC publishes.'}
      </T>
    </p>
  );
}

export type HeightLink = { key: string; height: string; cm: string; path?: string; current?: boolean };

// A row for a whole number of inches or of centimetres, linked to its page when there is one.
export const feetRow = (totalInches: number, current = false): HeightLink => {
  const feet = Math.floor(totalInches / IN_PER_FT);
  return {
    key: `${totalInches}in`,
    height: formatFeetInches(feet, totalInches % IN_PER_FT),
    cm: formatPlain(totalInches * CM_PER_IN, 6),
    path: feetHeightPage(totalInches)?.path,
    current,
  };
};
export const cmRow = (cm: number, current = false): HeightLink => {
  const { feet, inches } = feetInchesFromCm(cm);
  return { key: `${cm}cm`, height: formatFeetInches(feet, inches), cm: formatPlain(cm, 6), path: cmHeightPage(cm)?.path, current };
};

const COLUMNS = {
  height: { title: msg('Feet and inches'), text: (row: HeightLink) => row.height },
  cm: { title: msg('Centimeters'), text: (row: HeightLink) => `${row.cm} cm` },
};

// Two columns, `first` (feet and inches, or centimetres) then the other. The first column links
// to the row's page when it has one; the current page's row is highlighted instead.
export function HeightTable({ rows, first }: { rows: HeightLink[]; first: keyof typeof COLUMNS }) {
  const order = first === 'height' ? (['height', 'cm'] as const) : (['cm', 'height'] as const);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {order.map((column) => (
            <TableHead key={column}>
              <T text={COLUMNS[column].title} />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key} className={row.current ? 'bg-primary/10 font-semibold text-foreground' : undefined}>
            {order.map((column, index) => {
              const text = <N>{COLUMNS[column].text(row)}</N>;
              return (
                <TableCell key={column} className="tabular-nums">
                  {index === 0 && row.path && !row.current ? (
                    <Link href={row.path} prefetch={false} className={LINK_CLASS}>
                      {text}
                    </Link>
                  ) : (
                    text
                  )}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// FAQ entries the hub and the height pages share.
export const FEET_TO_CM_FAQ = {
  question: <T>How do I convert feet and inches to centimeters?</T>,
  answer: (
    <p>
      <T vars={{ cm: <N>{formatPlain(cmFromFeetInches(5, 9), 6)}</N> }}>
        {'Multiply the feet by 12 and add the inches to get the height in inches, then multiply by 2.54, since an inch is exactly 2.54 cm. 5 feet 9 inches is 69 inches, which is {cm} cm.'}
      </T>
    </p>
  ),
};

export const CM_TO_FEET_FAQ = {
  question: <T>How do I convert centimeters to feet and inches?</T>,
  answer: (
    <p>
      <T vars={{ total: <N>{formatPlain(170 / CM_PER_IN, 4)}</N>, rest: <N>{formatPlain(feetInchesFromCm(170).inches, 4)}</N> }}>
        {'Divide by 2.54 to get inches, then take out the whole feet (12 inches each); what is left over is the inches. 170 cm is {total} inches: 5 feet and {rest} inches.'}
      </T>
    </p>
  ),
};
