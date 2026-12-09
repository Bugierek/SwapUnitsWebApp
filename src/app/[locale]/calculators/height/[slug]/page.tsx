import * as React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { N, T } from '@/i18n/components';
import { pageMetadata } from '@/i18n/metadata';
import { getI18n, localeParam } from '@/i18n/server';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, PageSection } from '@/components/calculators/calculator-page';
import { HeightCalculator } from '@/components/calculators/height-calculator';
import {
  AverageHeights,
  CM_TO_FEET_FAQ,
  CmWorking,
  FEET_TO_CM_FAQ,
  FeetWorking,
  HeightComparison,
  HeightTable,
  Strong,
  cmRow,
  feetRow,
} from '@/components/calculators/height-sections';
import { formatPlain } from '@/lib/calculators/format';
import {
  CM_PER_IN,
  HEIGHT_PAGES,
  IN_PER_FT,
  cmFromFeetInches,
  feetInchesFromCm,
  formatFeetInches,
  getHeightPage,
  spokenHeight,
  typedHeight,
  type HeightPage,
} from '@/lib/calculators/height';
import { CDC_ANTHROPOMETRIC_2021_2023, NIST_HB44_APPENDIX_C } from '@/lib/calculators/sources';

// One page per height: 4′ 6″ to 7′ in cm and 140 to 215 cm in feet and inches, in every language.
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  return HEIGHT_PAGES.map(({ slug }) => ({ locale: params.locale, slug }));
}

type PageProps = { params: Promise<{ locale: string; slug: string }> };

// The numbers a page shows, worked out once for its title, description and body.
const describe = (page: HeightPage) => {
  const cm = page.kind === 'feet' ? cmFromFeetInches(page.feet, page.inches) : page.cm;
  const { feet, inches, rounded } = feetInchesFromCm(cm);
  return {
    cm,
    cmText: formatPlain(cm, 6),
    mText: formatPlain(cm / 100, 6),
    inchesText: formatPlain(cm / CM_PER_IN, 4),
    feetText: formatPlain(cm / CM_PER_IN / IN_PER_FT, 4),
    height: formatFeetInches(feet, inches),
    typed: typedHeight(feet, inches),
    rounded: formatFeetInches(rounded.feet, rounded.inches),
    typedRounded: typedHeight(rounded.feet, rounded.inches),
    spoken: spokenHeight(feet, inches),
  };
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await localeParam(params);
  const page = getHeightPage(slug);
  if (!page) return {};
  const { t, numbers } = await getI18n(locale);
  const facts = describe(page);
  const spoken = t(facts.spoken.template, facts.spoken.vars);
  const vars = { spoken, height: facts.typed, rounded: facts.typedRounded, cm: facts.cmText, m: facts.mText, inches: facts.inchesText };
  const text =
    page.kind === 'feet'
      ? {
          title: t('{height} in cm: {spoken} is {cm} cm', vars),
          description: t('{spoken} ({height}) is {cm} centimeters, or {m} m. See the working, nearby heights and how {height} compares with US adults.', vars),
        }
      : {
          title: t('{cm} cm in feet: {height} (about {rounded})', vars),
          description: t('{cm} cm is {height} ({spoken}), about {rounded} to the nearest inch, or {inches} inches. See the working, nearby heights and how it compares with US adults.', vars),
        };
  return pageMetadata(locale, page.path, { title: numbers(text.title), description: numbers(text.description) });
}

export default async function HeightValuePage({ params }: PageProps) {
  const { slug } = await params;
  const page = getHeightPage(slug);
  if (!page) notFound();
  const facts = describe(page);
  const spoken = <T text={facts.spoken.template} vars={{ feet: facts.spoken.vars.feet, inches: <N>{facts.spoken.vars.inches}</N> }} />;

  // The nearby heights: three inches either side, or five centimetres.
  const rows =
    page.kind === 'feet'
      ? Array.from({ length: 7 }, (_, index) => feetRow(page.feet * IN_PER_FT + page.inches - 3 + index, index === 3))
      : Array.from({ length: 11 }, (_, index) => cmRow(page.cm - 5 + index, index === 5));

  return (
    <CalculatorPage
      slug="height"
      subpage={
        page.kind === 'feet'
          ? { title: msg('{height} in cm'), vars: { height: facts.height }, path: page.path }
          : { title: msg('{cm} cm in feet and inches'), vars: { cm: String(page.cm) }, path: page.path }
      }
      intro={
        <p>
          {page.kind === 'feet' ? (
            <T vars={{ spoken, height: <N>{facts.height}</N>, cm: <Strong>{`${facts.cmText} cm`}</Strong>, m: <N>{facts.mText}</N> }}>
              {'{spoken} ({height}) is {cm}, or {m} m.'}
            </T>
          ) : (
            <T vars={{ cm: page.cm, height: <Strong>{facts.height}</Strong>, spoken, rounded: <N>{facts.rounded}</N>, inches: <N>{facts.inchesText}</N> }}>
              {'{cm} cm is {height} ({spoken}): about {rounded} to the nearest inch, or {inches} inches.'}
            </T>
          )}
        </p>
      }
      calculator={<HeightCalculator initial={page.kind === 'feet' ? { feet: page.feet, inches: page.inches } : { cm: page.cm }} />}
      faq={
        page.kind === 'feet'
          ? [
              {
                question: <T vars={{ height: <N>{facts.height}</N> }}>{'How tall is {height} in meters?'}</T>,
                answer: (
                  <p>
                    <T vars={{ height: <N>{facts.height}</N>, m: <N>{facts.mText}</N>, cm: <N>{facts.cmText}</N> }}>
                      {'{height} is {m} m: {cm} cm divided by 100.'}
                    </T>
                  </p>
                ),
              },
              FEET_TO_CM_FAQ,
            ]
          : [
              {
                question: <T vars={{ cm: page.cm }}>{'How many feet is {cm} cm?'}</T>,
                answer: (
                  <p>
                    <T vars={{ cm: page.cm, feet: <N>{facts.feetText}</N>, height: <N>{facts.height}</N> }}>
                      {'{cm} cm is {feet} feet as a decimal, which is {height} in feet and inches.'}
                    </T>
                  </p>
                ),
              },
              CM_TO_FEET_FAQ,
            ]
      }
      sources={[NIST_HB44_APPENDIX_C, CDC_ANTHROPOMETRIC_2021_2023]}
    >
      <CalculatorSection id="height-working" title={msg('How it is worked out')}>
        {page.kind === 'feet' ? <FeetWorking feet={page.feet} inches={page.inches} /> : <CmWorking cm={page.cm} />}
      </CalculatorSection>

      <CalculatorSection id="height-comparison" title={msg('Compared with US adults')}>
        <HeightComparison cm={facts.cm} />
        <AverageHeights />
      </CalculatorSection>

      <PageSection id="height-nearby" title={msg('Nearby heights')}>
        <HeightTable rows={rows} first={page.kind === 'feet' ? 'height' : 'cm'} />
      </PageSection>
    </CalculatorPage>
  );
}
