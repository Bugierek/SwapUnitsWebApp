import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { unitData } from '@/lib/unit-data';
import { getCategoryPath, getCategorySlug } from '@/lib/category-slugs';
import { COMPOUND_CONVERTER_PATH } from '@/lib/compound-units';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import { getNotationWhyMessage, listNotationSections } from '@/lib/unit-notations';
import { UNITS_PATH, getUnitPagePath } from '@/lib/unit-pages';
import { msg } from '@/i18n/translate';
import { CategoryName, DocumentTitle, T, UnitName } from '@/i18n/components';
import { Badge } from '@/components/ui/badge';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';

// Reference page for unit notations: the same unit written another way (N/mm² = MPa, cc = cm³),
// built from the notations in unit-data.ts, plus a hand-written list of look-alike units that are
// not the same. Static: no search params, nothing per request.

const path = '/unit-notations';
const title = 'Unit Notations: Same Unit, Different Names';
const description =
  'N/mm² is the same as MPa, cc is a cubic centimetre, kph is km/h and J/s is a watt. A reference of alternative unit notations, and of look-alike units that are not the same.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title: `${title} | SwapUnits`,
    description,
    url: path,
    siteName: 'SwapUnits',
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | SwapUnits`,
    description,
  },
};


type LookAlike = {
  title: string;
  text: string;
  link?: { label: string; href: string };
};

// Units that look or sound alike but are not the same. Values from the definitions in unit-data.ts.
const LOOK_ALIKES: LookAlike[] = [
  {
    title: msg('N·m (torque) and J (energy)'),
    text: msg('Both are a newton times a metre, but torque is a turning force and energy is work done. The SI Brochure writes torque in N·m and never in joules, so SwapUnits keeps them in separate categories.'),
    link: { label: msg('Torque units'), href: getCategoryPath('Torque') },
  },
  {
    title: msg('kW (power) and kWh (energy)'),
    text: msg('A kilowatt is a rate. A kilowatt-hour is the energy used at 1 kW for one hour: a 2 kW heater running for 3 hours uses 6 kWh.'),
    link: { label: msg('Power units'), href: getCategoryPath('Power') },
  },
  {
    title: msg('mW and MW'),
    text: msg('A milliwatt is a thousandth of a watt and a megawatt a million watts, 10⁹ times more. Typed all in lowercase, "mw" means milliwatts on SwapUnits.'),
    link: { label: msg('mW to W'), href: buildConversionPairUrl('Power', 'mW', 'W') },
  },
  {
    title: msg('MB, Mb and Mbps'),
    text: msg('A capital B is the byte and a lowercase b the bit, 8 times smaller: 100 Mb/s (Mbps) moves 12.5 MB per second. Typed all in lowercase, "mb/s" means megabytes on SwapUnits.'),
    link: { label: msg('Mbps to MB/s'), href: buildConversionPairUrl('Data Transfer Rate', 'Mbps', 'MB/s') },
  },
  {
    title: msg('KB and KiB'),
    text: msg('1 KB is 1,000 bytes and 1 KiB is 1,024 bytes. Drive makers use the first, Windows shows the second, which is why a 2 TB drive appears as about 1.82 TB.'),
    link: { label: msg('TB to GiB'), href: buildConversionPairUrl('Data Storage', 'TB', 'GiB') },
  },
  {
    title: msg('Cal, kcal and cal'),
    text: msg('The food Calorie (Cal, capital C) is a kilocalorie, 4,184 J. The small calorie (cal) is 1,000 times smaller.'),
    link: { label: msg('kcal to kJ'), href: buildConversionPairUrl('Energy', 'kcal', 'kJ') },
  },
  {
    title: msg('Tonne, short ton and long ton'),
    text: msg('A tonne (t) is 1,000 kg, a US short ton 907.18 kg and a UK long ton 1,016.05 kg.'),
    link: { label: msg('ton (US) to t'), href: buildConversionPairUrl('Mass', 'ton (US)', 't') },
  },
  {
    title: msg('US and imperial gallons, pints and fluid ounces'),
    text: msg('A US gallon is 3.785 L and an imperial gallon 4.546 L. A US fluid ounce is 29.57 mL and an imperial one 28.41 mL, so a US pint (16 fl oz) is 473 mL and an imperial pint (20 fl oz) 568 mL.'),
    link: { label: msg('gal (UK) to gal'), href: buildConversionPairUrl('Volume', 'gal (UK)', 'gal') },
  },
  {
    title: msg('MPG (US) and MPG (UK)'),
    text: msg('UK miles per gallon use the larger imperial gallon, so the same car scores about 20% higher: 30 MPG (US) is about 36 MPG (UK).'),
    link: { label: msg('MPG (US) to MPG (UK)'), href: buildConversionPairUrl('Fuel Economy', 'MPG (US)', 'MPG (UK)') },
  },
  {
    title: msg('mmHg and Torr'),
    text: msg('Nearly equal but not the same: 1 Torr is 1/760 of a standard atmosphere (133.322368 Pa) and 1 mmHg is 133.322387 Pa, about 0.14 parts per million more.'),
    link: { label: msg('mmHg to Torr'), href: buildConversionPairUrl('Pressure', 'mmHg', 'Torr') },
  },
  {
    title: msg('hp and PS'),
    text: msg('Mechanical horsepower (hp) is about 745.7 W and metric horsepower (PS, CV) 735.5 W, so 100 PS is about 98.6 hp.'),
    link: { label: msg('PS to hp'), href: buildConversionPairUrl('Power', 'PS', 'hp') },
  },
];

export default function UnitNotationsPage() {
  const sections = listNotationSections();

  return (
    <div className="min-h-screen bg-background">
      <CategoryTopbarBridge />
      <DocumentTitle title={msg('Unit Notations: Same Unit, Different Names')} />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="transition hover:text-primary-text">
                <T>Home</T>
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="text-foreground">
                <T>Unit notations</T>
              </span>
            </li>
          </ol>
        </nav>

        <section className="space-y-3 rounded-3xl border border-border/60 bg-card px-6 py-8 shadow-lg">
          <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
            <T>Reference</T>
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            <T>Unit notations: same unit, different names</T>
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            <T
              vars={{
                link: (
                  <Link href={UNITS_PATH} className="font-semibold text-primary-text transition hover:text-primary-text/80">
                    <T>all units A–Z</T>
                  </Link>
                ),
              }}
            >
              {
                'Many units are written more than one way. N/mm² is exactly a megapascal, cc is a cubic centimetre and kph is km/h. These are the same units, not conversions, and the SwapUnits finder understands every notation below. Further down are units that look alike but are not the same. Every unit, with its definition, is in {link}.'
              }
            </T>
          </p>
        </section>

        {sections.map(({ category, rows }) => {
          const categoryName = unitData[category].name;
          const categoryLabel = <CategoryName category={category} name={categoryName} />;
          return (
            <section key={category} className="space-y-4" aria-labelledby={`notations-${getCategorySlug(category)}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id={`notations-${getCategorySlug(category)}`} className="text-xl font-semibold text-foreground">
                  {categoryLabel}
                </h2>
                <Link
                  href={getCategoryPath(category)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
                >
                  <T vars={{ category: categoryLabel }}>{'{category} converter'}</T>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <ul className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-card">
                {rows.map(({ unit, notations, sameAs }) => {
                  return (
                    <li key={unit.symbol} className="space-y-2 px-4 py-3">
                      <p className="font-medium text-foreground">
                        <Link href={getUnitPagePath(category, unit.symbol)} prefetch={false} className="transition hover:text-primary-text">
                          <UnitName category={category} symbol={unit.symbol} name={unit.name} /> ({unit.symbol})
                        </Link>
                      </p>
                      <ul className="space-y-1 text-sm text-muted-foreground">
                        {notations.map((notation) => (
                          <li key={notation.text}>
                            <span className="font-mono font-semibold text-foreground">{notation.text}</span>{' '}
                            <T text={getNotationWhyMessage(notation.why).text} vars={getNotationWhyMessage(notation.why).vars} />
                          </li>
                        ))}
                        {sameAs.map((other) => (
                          <li key={other.symbol}>
                            <T
                              vars={{
                                link: (
                                  <Link href={getUnitPagePath(category, other.symbol)} prefetch={false} className="font-mono font-semibold text-foreground transition hover:text-primary-text">
                                    {other.symbol}
                                  </Link>
                                ),
                                name: <UnitName category={category} symbol={other.symbol} name={other.name} />,
                                from: unit.symbol,
                                to: other.symbol,
                              }}
                            >
                              {'Same unit as {link} ({name}): 1 {from} = 1 {to} exactly.'}
                            </T>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <section className="space-y-4" aria-labelledby="look-alikes">
          <div className="space-y-1">
            <h2 id="look-alikes" className="text-xl font-semibold text-foreground">
              <T>Look alike, but not the same</T>
            </h2>
            <p className="text-sm text-muted-foreground">
              <T>Units that are easy to mix up, and by how much they differ.</T>
            </p>
          </div>
          <ul className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-card">
            {LOOK_ALIKES.map((item) => (
              <li key={item.title} className="space-y-1 px-4 py-3">
                <p className="font-medium text-foreground">
                  <T text={item.title} />
                </p>
                <p className="text-sm text-muted-foreground">
                  <T text={item.text} />
                  {item.link && (
                    <>
                      {' '}
                      <Link href={item.link.href} className="font-semibold text-primary-text transition hover:text-primary-text/80">
                        <T text={item.link.label} />
                      </Link>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-2 rounded-2xl border border-border/60 bg-card px-4 py-4 text-sm text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground"><T>How the finder reads them</T></h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <T>
                Type a notation the way you would write it: &quot;5 N/mm2 to psi&quot;, &quot;250 cc to ml&quot;,
                &quot;100 kph to mph&quot;. Powers can be typed as 2 or ^2, and the dot in W·s as nothing, a space or *.
              </T>
            </li>
            <li>
              <T>
                Case matters where it changes the unit: Mb/s is megabits and MB/s megabytes, Cal is a kilocalorie and
                cal the small calorie, mW is a milliwatt and MW a megawatt.
              </T>
            </li>
            <li>
              <T>
                Typed all in lowercase, an ambiguous symbol keeps one meaning: mb/s is megabytes, mw is milliwatts, mg
                is milligrams.
              </T>
            </li>
            <li>
              <T
                vars={{
                  link: (
                    <Link href={COMPOUND_CONVERTER_PATH} className="font-semibold text-primary-text transition hover:text-primary-text/80">
                      <T>compound unit converter</T>
                    </Link>
                  ),
                }}
              >
                {"For a unit built from others that isn't listed (kN/cm², BTU/(h·ft²), L/min), use the {link}."}
              </T>
            </li>
          </ul>
        </section>
      </div>
      <Footer />
    </div>
  );
}
