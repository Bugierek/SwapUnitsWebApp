import * as React from 'react';
import Link from '@/i18n/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

import { CategoryName, N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { Badge } from '@/components/ui/badge';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';
import { SiteBreadcrumb, type Crumb } from '@/components/site-breadcrumb';
import { CALCULATOR_ICONS } from '@/components/calculators/calculator-icons';
import { Formula } from '@/components/calculators/formula';
import { getCategoryPath } from '@/lib/category-slugs';
import type { ConversionSource } from '@/lib/conversion-sources';
import { CALCULATORS_PATH, getCalculator, getCalculatorsInGroup, type CalculatorSlug } from '@/lib/calculators/registry';
import { translatedMetadata } from '@/i18n/metadata';
import { unitData } from '@/lib/unit-data';

// The frame the calculator pages share: breadcrumb, heading, the calculator, the explanation
// sections, FAQ, sources and links to the other calculators. Server-rendered and static; only the
// calculator itself is a client component.

export const LINK_CLASS = 'font-semibold text-primary-text transition hover:text-primary-text/80';
/** Table cells narrower than the default, so three or four columns fit a phone. */
export const TABLE_CELL_CLASS = 'px-2 py-3 first:pl-0';

// Breadcrumb names are messages, shown and put into the structured data in the page's language.
export const HOME_CRUMB = { name: msg('Home'), url: '/' };
const CALCULATORS_CRUMB = { name: msg('Calculators'), url: CALCULATORS_PATH };

/** A calculator page's generateMetadata; `text` holds msg('…') literals. */
export const calculatorMetadata = (slug: CalculatorSlug, text: { title: string; description: string }) =>
  translatedMetadata(getCalculator(slug).path, text);

/** A figure picked out in a worked example; text is written in the page's number format. */
export const Strong = ({ children }: { children: React.ReactNode }) => (
  <span className="font-semibold text-foreground">{typeof children === 'string' ? <N>{children}</N> : children}</span>
);

// `title` is a message (msg('…') where it's a literal) shown translated, with `titleVars` filled in.
type SectionProps = { id: string; title: string; titleVars?: Record<string, string>; children: React.ReactNode };

export function PageSection({ id, title, titleVars, children }: SectionProps) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-xl font-semibold text-foreground">
        <T text={title} vars={titleVars} />
      </h2>
      {children}
    </section>
  );
}

// Formulas, each after its label ("Rectangle: A = L × W"); an item without a label is the formula alone.
// Numbers in them are written in the page's language (2,54 in French).
export function FormulaList({ items }: { items: ReadonlyArray<{ label?: string; formula: string }> }) {
  return (
    <ul className="space-y-2">
      {items.map(({ label, formula }) => (
        <li key={formula}>
          {label && (
            <span className="font-medium text-foreground">
              <T text={label} />:{' '}
            </span>
          )}
          <Formula>
            <N>{formula}</N>
          </Formula>
        </li>
      ))}
    </ul>
  );
}

// A section whose content sits on a card.
export function CalculatorSection({ id, title, titleVars, children }: SectionProps) {
  return (
    <PageSection id={id} title={title} titleVars={titleVars}>
      <div className="space-y-3 rounded-2xl border border-border/60 bg-card px-4 py-4 text-sm text-muted-foreground sm:px-5">
        {children}
      </div>
    </PageSection>
  );
}

// Breadcrumb, badge, heading and intro, then the page's content and the footer: the index page,
// every calculator page and the public holidays pages.
export function CalculatorShell({
  badge,
  title,
  titleVars,
  intro,
  trail,
  children,
}: {
  badge: string;
  title: string;
  titleVars?: Record<string, string>;
  intro: React.ReactNode;
  trail: Crumb[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <CategoryTopbarBridge />
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <SiteBreadcrumb trail={trail} />
        <section className="space-y-3">
          <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
            <T text={badge} />
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            <T text={title} vars={titleVars} />
          </h1>
          <div className="space-y-2 text-base text-muted-foreground sm:text-lg">{intro}</div>
        </section>
        {children}
      </div>
      <Footer />
    </div>
  );
}

export function CalculatorsIndexShell({ title, intro, children }: { title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <CalculatorShell badge={msg('Tools')} title={title} intro={intro} trail={[HOME_CRUMB, CALCULATORS_CRUMB]}>
      {children}
    </CalculatorShell>
  );
}

export type FaqItem = { question: React.ReactNode; answer: React.ReactNode };

/** The questions, each opening to its answer (shown on the page, without FAQ structured data). */
export function FaqSection({ faq }: { faq: FaqItem[] }) {
  return (
    <PageSection id="calculator-faq" title={msg('Frequently asked questions')}>
      <div className="space-y-3">
        {faq.map((item, index) => (
          <details key={index} className="group rounded-2xl border border-border/60 bg-card px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground">
              <span>{item.question}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-open:rotate-90" aria-hidden="true" />
            </summary>
            <div className="mt-3 space-y-2 text-sm text-muted-foreground">{item.answer}</div>
          </details>
        ))}
      </div>
    </PageSection>
  );
}

/** The citations, in English as their sources are. */
export function SourcesSection({ sources }: { sources: ConversionSource[] }) {
  return (
    <CalculatorSection id="calculator-sources" title={msg('Sources')}>
      <ul className="space-y-3">
        {sources.map((source) => (
          <li key={source.id} className="leading-relaxed">
            <p lang="en" className="font-semibold text-foreground">{source.title}</p>
            <p className="mt-1">
              <span lang="en">
                <span className="font-medium text-foreground">{source.organization}</span>. {source.summary}
              </span>{' '}
              <a href={source.url} target="_blank" rel="noreferrer noopener" className={LINK_CLASS}>
                <T>View source</T>
              </a>
            </p>
          </li>
        ))}
      </ul>
    </CalculatorSection>
  );
}

export function CalculatorPage({
  slug,
  intro,
  calculator,
  faq,
  sources,
  subpage,
  children,
}: {
  slug: CalculatorSlug;
  // A page below the calculator's (a height page): its heading, a message with its placeholders'
  // values, which is also its breadcrumb.
  subpage?: { title: string; vars: Record<string, string>; path: string };
  intro: React.ReactNode;
  calculator: React.ReactNode;
  faq: FaqItem[];
  sources: ConversionSource[];
  // The explanation sections between the calculator and the FAQ.
  children?: React.ReactNode;
}) {
  const entry = getCalculator(slug);
  // The other calculators of its group: concrete links to gravel and paint, not to resistors. A
  // subpage also links its own calculator.
  const others = getCalculatorsInGroup(entry.group).filter((item) => subpage || item.slug !== slug);

  return (
    <CalculatorShell
      badge={msg('Calculator')}
      title={subpage?.title ?? entry.title}
      titleVars={subpage?.vars}
      intro={intro}
      trail={[
        HOME_CRUMB,
        CALCULATORS_CRUMB,
        { name: entry.title, url: entry.path },
        ...(subpage ? [{ name: subpage.title, vars: subpage.vars, url: subpage.path }] : []),
      ]}
    >
      {calculator}

      {children}

      <FaqSection faq={faq} />

      <SourcesSection sources={sources} />

      <PageSection id="calculator-related" title={msg('Related')}>
        {others.length > 0 && (
          <ul className="grid gap-2 sm:grid-cols-2">
            {others.map((item) => {
              const Icon = CALCULATOR_ICONS[item.slug];
              return (
                <li key={item.slug}>
                  <Link
                    href={item.path}
                    className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm transition hover:border-primary/60 hover:bg-primary/5"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="font-medium text-foreground">
                      <T text={item.title} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {/* No prefetch: a category page brings the full converter's JavaScript with it. */}
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {entry.categories.map((category) => (
            <Link key={category} href={getCategoryPath(category)} prefetch={false} className={`inline-flex items-center gap-1 ${LINK_CLASS}`}>
              <T vars={{ category: <CategoryName category={category} name={unitData[category].name} /> }}>{'{category} converter'}</T>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ))}
        </p>
      </PageSection>
    </CalculatorShell>
  );
}
