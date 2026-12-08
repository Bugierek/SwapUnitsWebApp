'use client';

import * as React from 'react';
import Link from '@/i18n/link';
import { ArrowRight } from 'lucide-react';

import { CALCULATOR_ICONS } from '@/components/calculators/calculator-icons';
import { UnitIcon } from '@/components/unit-icon';
import { CALCULATOR_GROUPS, CALCULATORS, getCalculatorsInGroup } from '@/lib/calculators/registry';
import { getCategoryPath } from '@/lib/category-slugs';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import { HOME_POPULAR_PAIRS } from '@/lib/popular-pairs';
import { CATEGORY_SECTIONS, categoryDisplayOrder, unitData } from '@/lib/unit-data';
import type { UnitCategory } from '@/types';
import { useT, useNames } from '@/i18n/hooks';

// Plain links with no hooks or state, so they are part of the server-rendered HTML and
// crawlers can reach every category page and the most-searched pair pages from the homepage.

type CategoryLink = {
  category: UnitCategory;
  label: string;
  count: number;
  href: string;
};

type PairLink = {
  category: UnitCategory;
  label: string;
  symbols: string;
  href: string;
};

const toCategoryLink = (category: UnitCategory): CategoryLink => ({
  category,
  label: unitData[category].name,
  // Everything the category's converter offers: Bitcoin's 32 are BTC, sat and the 30 currencies.
  count: unitData[category].units.length,
  href: getCategoryPath(category),
});

// The category tiles under the same section headings as the converter's menus.
const categorySections = CATEGORY_SECTIONS.map((section) => ({
  name: section.name,
  links: section.categories.map(toCategoryLink),
}));

// The most-searched pairs (lib/popular-pairs), in section order.
const pairLinks: PairLink[] = HOME_POPULAR_PAIRS.map(({ category, from, to, label }) => ({
  category,
  label,
  symbols: `${from} → ${to}`,
  href: buildConversionPairUrl(category, from, to),
}));

const cardClassName =
  'rounded-2xl border border-border/60 bg-card/90 px-4 py-5 shadow-md backdrop-blur-sm sm:px-6 sm:py-6';
const tileClassName =
  'group flex h-full items-center gap-3 rounded-xl border border-border/60 bg-background/80 px-3 py-2.5 text-left shadow-sm transition hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

function SectionHeader({ id, title, description, count }: { id: string; title: string; description: string; count: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
      <div className="space-y-1">
        <h2 id={id} className="text-xl font-semibold text-foreground">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <span className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">{count}</span>
    </div>
  );
}

export function HomeBrowseLinks() {
  const t = useT();
  const names = useNames();
  const countDetail = (category: UnitCategory, count: number): string => {
    if (category === 'Currency') return t.plural(count, '{count} currency', '{count} currencies');
    if (category === 'SI Prefixes') return t.plural(count, '{count} prefix', '{count} prefixes');
    return t.plural(count, '{count} unit', '{count} units');
  };
  return (
    // Horizontal padding lines the cards up with the converter card (px-2 md:px-6 wrapper) and,
    // from xl, with the right edge of the history/favorites sidebar, which has no padding.
    <div className="flex w-full flex-col gap-5 px-2 md:px-6 xl:pr-0">
      <section aria-labelledby="home-calculators" className={cardClassName}>
        <SectionHeader
          id="home-calculators"
          title={t('Calculators')}
          description={t('Home, building and electrical calculators with the formula, a worked example and sources.')}
          count={t.plural(CALCULATORS.length, '{count} calculator', '{count} calculators')}
        />
        <div className="mt-4 space-y-4">
          {CALCULATOR_GROUPS.map((group) => (
            <div key={group.key}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{t(group.name)}</h3>
              <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {getCalculatorsInGroup(group.key).map((calculator) => {
                  const Icon = CALCULATOR_ICONS[calculator.slug];
                  return (
                    <li key={calculator.slug}>
                      <Link href={calculator.path} className={tileClassName}>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="text-sm font-semibold leading-tight text-foreground transition group-hover:text-primary">
                          {t(calculator.title)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="home-browse-categories" className={cardClassName}>
        <SectionHeader
          id="home-browse-categories"
          title={t('Browse by category')}
          description={t('Reference tables, popular pairs and FAQs for each type of measurement.')}
          count={t.plural(categoryDisplayOrder.length, '{count} category', '{count} categories')}
        />
        <div className="mt-4 space-y-4">
          {categorySections.map((section) => (
            <div key={section.name}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{names.section(section.name)}</h3>
              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {section.links.map((link) => (
                  <li key={link.category}>
                    <Link href={link.href} className={tileClassName}>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <UnitIcon category={link.category} className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-semibold leading-tight text-foreground transition group-hover:text-primary">
                          {names.category(link.category, link.label)}
                        </span>
                        <span className="text-xs text-muted-foreground">{countDetail(link.category, link.count)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="home-popular-conversions" className={cardClassName}>
        <SectionHeader
          id="home-popular-conversions"
          title={t('Popular conversions')}
          description={t('Jump straight to a dedicated page with a calculator, reference table and worked examples.')}
          count={t.plural(pairLinks.length, '{count} pair', '{count} pairs')}
        />
        <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {pairLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={tileClassName}>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-semibold leading-tight text-foreground transition group-hover:text-primary">
                    {t(link.label)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <UnitIcon category={link.category} className="h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                    <span className="truncate">{link.symbols}</span>
                  </span>
                </span>
                <ArrowRight
                  className="hidden h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary sm:block"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
