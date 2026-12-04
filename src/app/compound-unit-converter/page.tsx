import * as React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { getCategoryPath } from '@/lib/category-slugs';
import { msg } from '@/i18n/translate';
import { DocumentTitle, N, T } from '@/i18n/components';
import {
  COMPOUND_CATEGORIES,
  COMPOUND_CONVERTER_PATH,
  compoundConverterHref,
  convertCompoundQuery,
  describeAnswerParts,
} from '@/lib/compound-units';
import { Badge } from '@/components/ui/badge';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';
import { BaseQuantities, BaseUnitNames, CategoryLinkList, CompoundConverter, PrefixableUnits } from '@/components/compound-converter';

// The compound unit converter: expressions like kN/cm² or BTU/(h·ft²), worked out by
// lib/compound-units.ts. Static: ?q= is applied in the browser by CompoundConverter, and the
// examples are worked out here when the page is pre-rendered, so they match the converter.

const path = COMPOUND_CONVERTER_PATH;
const title = 'Compound Unit Converter';
const description =
  'Convert units built from other units: kN/cm² to MPa, kg·m/s² to N, BTU/(h·ft²) to W/m², L/min to gal/h. See the working, and why two units don\'t convert when they measure different things.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title: `${title} | SwapUnits`,
    description,
    url: path,
    siteName: 'SwapUnits',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | SwapUnits`,
    description,
  },
};


// [from, to]: shown with the language's connector ("3 kN/cm² en MPa"); the link and the result use the English query.
const EXAMPLES: Array<[string, string]> = [
  ['3 kN/cm²', 'MPa'],
  ['250 N/mm²', 'psi'],
  ['1 kgf/cm²', 'bar'],
  ['50 ft·lbf', 'N·m'],
  ['10 L/min', 'gal/h'],
  ['1 BTU/(h·ft²)', 'W/m²'],
  ['9.81 m/s²', 'ft/s²'],
  ['1 t/m³', 'lb/ft³'],
  ['0.2 kWh/km', 'Wh/mi'],
  ['1 mPa·s', 'lb/(ft·s)'],
  ['5 V/mA', 'kΩ'],
  ['1 Wb/m²', 'G'],
];

const SYNTAX: Array<{ what: string; examples: string[]; text: string; vars?: Record<string, React.ReactNode> }> = [
  { what: msg('Multiply'), examples: ['kN·m', 'kN*m', 'kN m'], text: msg('A dot, an asterisk or a space.') },
  { what: msg('Divide'), examples: ['N/mm²', 'N per mm²'], text: msg('Everything after / is divided, so W/m·K means W/(m·K).') },
  { what: msg('Powers'), examples: ['m²', 'm2', 'm^2', 's^-1', 'square metre'], text: msg('Whole numbers, negative ones included.') },
  { what: msg('Brackets'), examples: ['BTU/(h·ft²)', 'lb/(ft·s)'], text: msg('Round or square brackets.') },
  {
    what: msg('Prefixes'),
    examples: ['mN', 'GPa', 'daN·m', 'µg', 'ug'],
    text: msg('SI prefixes on {units}.'),
    vars: { units: <PrefixableUnits /> },
  },
  {
    what: msg('Case'),
    examples: ['mW', 'MW', 'mPa', 'MPa'],
    text: msg('Read as typed. An all-lowercase symbol that could be either (mw) gets both answers.'),
  },
  {
    what: msg('Names'),
    examples: ['newtons per square millimetre', 'cubic feet per minute'],
    text: msg('Unit names and the other spellings the finder knows.'),
  },
];

export default function CompoundUnitConverterPage() {
  return (
    <div className="min-h-screen bg-background">
      <DocumentTitle title={msg('Compound Unit Converter')} />
      <CategoryTopbarBridge />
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
                <T>Compound unit converter</T>
              </span>
            </li>
          </ol>
        </nav>

        <section className="space-y-3">
          <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
            <T>Tool</T>
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"><T>Compound unit converter</T></h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            <T>
              Convert units built from other units, such as kN/cm² to MPa, kg·m/s² to N or L/min to gal/h, including
              combinations the regular converter doesn&apos;t list. Type an expression and SwapUnits works out the result
              from each unit&apos;s definition, shows the working, and explains when the two sides measure different things.
            </T>
          </p>
        </section>

        <CompoundConverter />

        <section aria-labelledby="compound-examples" className="space-y-3">
          <h2 id="compound-examples" className="text-xl font-semibold text-foreground">
            <T>Examples</T>
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {EXAMPLES.map(([from, to]) => {
              const example = `${from} to ${to}`;
              const result = convertCompoundQuery(example);
              const right = result.ok ? describeAnswerParts(result.answers[0]).right : null;
              return (
                <li key={example}>
                  <Link
                    href={compoundConverterHref(example)}
                    scroll={false}
                    className="flex flex-col rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm transition hover:border-primary/60 hover:bg-primary/5"
                  >
                    <span className="font-medium text-foreground">
                      <T vars={{ from: <N>{from}</N>, to }}>{'{from} to {to}'}</T>
                    </span>
                    {right && <span className="text-muted-foreground">
                      = <N>{right}</N>
                    </span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="space-y-4" aria-labelledby="compound-syntax">
          <h2 id="compound-syntax" className="text-xl font-semibold text-foreground">
            <T>How to type an expression</T>
          </h2>
          <ul className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-card">
            {SYNTAX.map((row) => (
              <li key={row.what} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[7rem_1fr]">
                <span className="font-medium text-foreground">
                  <T text={row.what} />
                </span>
                <span className="text-muted-foreground">
                  {row.examples.map((example, index) => (
                    <React.Fragment key={example}>
                      {index > 0 && ', '}
                      <span className="font-semibold text-foreground">{example}</span>
                    </React.Fragment>
                  ))}
                  . <T text={row.text} vars={row.vars} />
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4" aria-labelledby="compound-coverage">
          <h2 id="compound-coverage" className="text-xl font-semibold text-foreground">
            <T>What it covers</T>
          </h2>
          <div className="space-y-3 rounded-2xl border border-border/60 bg-card px-4 py-4 text-sm text-muted-foreground">
            <p>
              <T vars={{ quantities: <BaseQuantities />, categories: <CategoryLinkList categories={COMPOUND_CATEGORIES} /> }}>
                {'Units built from {quantities}: every unit in the {categories} converters, plus SI-prefixed units such as mN, GPa or mJ.'}
              </T>
            </p>
            <p>
              <T>Not covered, each for a reason:</T>
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <T
                  vars={{
                    link: (
                      <Link href={getCategoryPath('Temperature')} className="font-semibold text-primary-text transition hover:text-primary-text/80">
                        <T>temperature converter</T>
                      </Link>
                    ),
                  }}
                >
                  {'°C and °F on their own, because their scales start at an offset (0 °C is 273.15 K), so they can\'t be multiplied or divided. For a temperature difference write Δ°C or Δ°F (a 1 °C step is 1 K, a 1 °F step is 5/9 K), or K; an expression such as W/(cm·°C) gets that rewrite as a suggestion, and the heat units SwapUnits lists, such as BTU/(h·ft·°F), read as they are. The {link} handles temperatures.'}
                </T>
              </li>
              <li>
                <T
                  vars={{
                    link: (
                      <Link href={getCategoryPath('Fuel Economy')} className="font-semibold text-primary-text transition hover:text-primary-text/80">
                        <T>fuel economy converter</T>
                      </Link>
                    ),
                  }}
                >
                  {'Fuel economy. Distance per volume works here (mi/gal to km/L), but L/100 km and the EPA\'s energy equivalents belong to the {link}.'}
                </T>
              </li>
              <li>
                <T>Currencies and data units, which have their own converters.</T>
              </li>
              <li>
                <T>
                  Hertz and rpm (a cycle per second isn&apos;t a radian per second), lux and lumens (lx, lm), which have the
                  dimensions of luminance and the candela once the steradian cancels but measure light arriving rather than
                  light given off, and radioactivity and radiation dose (Bq, Gy, Sv), which have the dimensions of a frequency
                  and a specific energy but are different quantities.
                </T>
              </li>
            </ul>
          </div>
        </section>

        <section className="space-y-4" aria-labelledby="compound-how">
          <h2 id="compound-how" className="text-xl font-semibold text-foreground">
            <T>How it works</T>
          </h2>
          <div className="space-y-3 rounded-2xl border border-border/60 bg-card px-4 py-4 text-sm text-muted-foreground">
            <p>
              <T vars={{ units: <BaseUnitNames /> }}>
                {'Each unit is replaced by its size in SI base units ({units}), so 1 kN/cm² becomes 1,000 N ÷ (0.01 m)² = 10,000,000 Pa. The factors are the same exact definitions the rest of SwapUnits uses (1 lb = 0.45359237 kg, standard gravity 9.80665 m/s², 1 in = 2.54 cm), as listed in NIST SP 811.'}
              </T>
            </p>
            <p>
              <T>
                Two sides convert only when they have the same dimensions. kg/cm² is a mass per area, not a pressure: for
                pressure the unit is kgf/cm² (kilogram-force), and the converter suggests it. kWh is energy and kW is power,
                so they don&apos;t convert either.
              </T>
            </p>
            <p>
              <T
                vars={{
                  link: (
                    <Link href="/unit-notations" className="font-semibold text-primary-text transition hover:text-primary-text/80">
                      <T>unit notations</T>
                    </Link>
                  ),
                }}
              >
                {'Energy and torque share their dimensions, so their numbers convert, but they are different quantities. SwapUnits writes torque in N·m and energy in J; see {link} for this and other look-alikes.'}
              </T>
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
          >
            <T>Back to the unit converter</T>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </div>
      <Footer />
    </div>
  );
}
