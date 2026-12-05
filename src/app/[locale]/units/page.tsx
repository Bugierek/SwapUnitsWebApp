import type { Metadata } from 'next';
import Link from '@/i18n/link';

import { CATEGORY_SECTIONS, unitData, usesBtcPrice } from '@/lib/unit-data';
import type { UnitCategory } from '@/types';
import { getCategoryPath } from '@/lib/category-slugs';
import { getCategoryDefaultPair } from '@/lib/category-defaults';
import { buildConversionPairUrl, listAllConversionPairs } from '@/lib/conversion-pairs';
import { getServerFxRates } from '@/lib/server-fx';
import { buildBreadcrumbJsonLd } from '@/lib/structured-data';
import {
  UNITS_PATH,
  UNIT_PAGE_CATEGORIES,
  getUnitDefaultTarget,
  getDefinitionNoteMessage,
  getUnitDefinition,
  listUnitPages,
} from '@/lib/unit-pages';
import { msg } from '@/i18n/translate';
import { N, T } from '@/i18n/components';
import { getI18n, localeParam } from '@/i18n/server';
import { LOCALE_INFO } from '@/i18n/config';
import { pageMetadata } from '@/i18n/metadata';
import { Badge } from '@/components/ui/badge';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';
import { UnitsIndex, type UnitsIndexCategory, type UnitsIndexRow, type UnitsIndexSection } from '@/components/units-index';

// Every unit on the site, as a map by category (the default view) and A–Z: what it is in its
// category's reference unit and the conversion it's usually wanted for. Pre-built; the currency rows
// show the ECB rate, so like the currency pair pages this page revalidates hourly (fetchFxRates uses
// next.revalidate = 3600).

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await localeParam(params);
  const { t } = await getI18n(locale);
  return pageMetadata(locale, UNITS_PATH, {
    title: t(msg('All Units by Category and A–Z')),
    description: t(
      msg('Every unit SwapUnits converts, by category and A to Z: its symbol, its definition in the base unit of its category (1 ft = 0.3048 m) and the conversion people usually want it for.'),
    ),
    type: 'article',
  });
}

const nameCollator = new Intl.Collator('en', { sensitivity: 'base' });

export default async function UnitsPage({ params }: PageProps) {
  const locale = await localeParam(params);
  const { t } = await getI18n(locale);
  const fxRates = await getServerFxRates();

  const rows: UnitsIndexRow[] = listUnitPages()
    .map(({ category, unit, path }, order) => {
      const definition = getUnitDefinition(category, unit, fxRates);
      const target = getUnitDefaultTarget(category, unit.symbol);
      return {
        href: path,
        order,
        name: unit.name,
        symbol: unit.symbol,
        notations: (unit.alsoWrittenAs ?? []).map((notation) => notation.text),
        category,
        categoryName: unitData[category].name,
        categoryHref: getCategoryPath(category),
        definition: definition.text,
        isReference: definition.isReference,
        note: getDefinitionNoteMessage(definition, LOCALE_INFO[locale].intlLocale),
        target: {
          symbol: target.symbol,
          name: target.name,
          href: buildConversionPairUrl(category, unit.symbol, target.symbol),
        },
      };
    })
    .sort((a, b) => nameCollator.compare(a.name, b.name) || nameCollator.compare(a.categoryName, b.categoryName));

  const toIndexCategory = (category: UnitCategory): UnitsIndexCategory => {
    const pair = getCategoryDefaultPair(category);
    return {
      value: category,
      label: unitData[category].name,
      href: getCategoryPath(category),
      defaultPair: pair && {
        from: pair.fromUnit,
        to: pair.toUnit,
        href: buildConversionPairUrl(category, pair.fromUnit, pair.toUnit),
      },
      // Bitcoin's own units are BTC and sat, but it converts to every currency it lists.
      currencies: usesBtcPrice(category) ? unitData[category].units.filter((unit) => unit.unitType === 'currency').length : 0,
    };
  };
  // The converter menus' sections (CATEGORY_SECTIONS), with the categories that have unit pages.
  const unitPageCategories = new Set<UnitCategory>(UNIT_PAGE_CATEGORIES);
  const sections: UnitsIndexSection[] = CATEGORY_SECTIONS.map((section) => ({
    name: section.name,
    categories: section.categories.filter((category) => unitPageCategories.has(category)).map(toIndexCategory),
  })).filter((section) => section.categories.length > 0);

  const figures = [
    { value: unitPageCategories.size, label: msg('categories') },
    { value: rows.length, label: msg('units') },
    { value: listAllConversionPairs().length, label: msg('conversions') },
  ];

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(
    [
      { name: t('Home'), url: '/' },
      { name: t('All units'), url: UNITS_PATH },
    ],
    locale,
  );

  return (
    <div className="min-h-screen bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <CategoryTopbarBridge />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="transition hover:text-primary-text">
                <T>Home</T>
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="text-foreground"><T>All units</T></span>
            </li>
          </ol>
        </nav>

        <section className="grid gap-6 rounded-3xl border border-border/60 bg-card px-6 py-8 shadow-lg md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="space-y-3">
            <Badge variant="outline" className="rounded-full border-border/60 bg-primary/5 px-3 py-1 text-[0.7rem] font-semibold tracking-[0.25em] text-primary-text">
              <T>Reference</T>
            </Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"><T>All units</T></h1>
            <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
              <T>
                Every unit SwapUnits converts, mapped by section and category. The highlighted unit in each category
                is its base unit, the one the others are defined in (1 ft = 0.3048 m exactly). Switch to A–Z for each
                unit&apos;s definition and default conversion.
              </T>
            </p>
            <p className="text-sm text-muted-foreground">
              <T
                vars={{
                  link: (
                    <Link href="/unit-notations" className="font-semibold text-primary-text transition hover:text-primary-text/80">
                      <T>unit notations</T>
                    </Link>
                  ),
                }}
              >
                {'Same unit, different notation (N/mm² and MPa, cc and cm³)? See {link}.'}
              </T>
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-4 md:w-80">
            {figures.map((figure) => (
              <div key={figure.label} className="flex flex-col-reverse border-t border-border/60 pt-2">
                <dt className="text-xs text-muted-foreground"><T text={figure.label} /></dt>
                <dd className="text-2xl font-semibold tabular-nums text-foreground sm:text-3xl">
                  <N>{figure.value.toLocaleString('en-US')}</N>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <UnitsIndex rows={rows} sections={sections} />
      </div>
      <Footer />
    </div>
  );
}
