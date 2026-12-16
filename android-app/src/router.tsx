import * as React from 'react';
import { localizePath, stripLocale } from '@/i18n/config';
import { useLocale } from '@/i18n/locale-provider';
import { CALCULATORS, type CalculatorSlug } from '@/lib/calculators/registry';
import { HOLIDAY_PAGES, WORKING_DAYS_PAGES, findCountryPage } from '@/lib/calculators/country-pages';
import type { CountryCode } from '@/lib/calculators/holidays';
import { getCategoryDefaultPair } from '@/lib/category-defaults';
import { getCategoryBySlug } from '@/lib/category-slugs';
import { resolveConversionPairPage } from '@/lib/conversion-pairs';
import { getPresetsForCategory, getUnitsForCategory } from '@/lib/unit-data';
import { getUnitDefaultTarget, resolveUnitPage } from '@/lib/unit-pages';
import type { UnitCategory } from '@/types';
import { openExternal } from './native';

// The app's navigation: the website's paths, kept in the WebView's history (so Android's back
// button walks back through them), with the screens the app has. The reference pages the shared
// components link to are screens too: a pair page, the unit notations and the SI prefix table as
// they are on the site; a unit page opens the converter on that unit, a holiday page the business
// days calculator. Only paths with no screen (the widget builder) open on swapunits.com.

export const SITE_URL = 'https://swapunits.com';

export type ConverterPair = { category: UnitCategory; fromUnit: string; toUnit: string };

/** A website page the app shows as it is: a pair page, the unit notations or the SI prefix table. */
export type ReferencePage = 'notations' | 'si-prefixes' | { categorySlug: string; pairSlug: string };

// A screen below a tab names its parent: it gets a back arrow, and back goes there when history
// can't. `pair` (a category or unit link) opens in the converter, which then returns to '/'.
export type Route =
  | { tab: 'convert'; pair?: ConverterPair }
  | { tab: 'convert'; compound: true; parent: string }
  | { tab: 'convert'; reference: ReferencePage; parent: string }
  | { tab: 'categories' }
  | { tab: 'calculators' }
  | { tab: 'calculators'; calculator: CalculatorSlug; country?: CountryCode; parent: string }
  | { tab: 'saved' }
  | { tab: 'settings'; parent: string };

export type Tab = Route['tab'];

/** The category's usual pair: the category page's default, else its first preset, else its first two units. */
export function categoryPair(category: UnitCategory): ConverterPair {
  const pair = getCategoryDefaultPair(category) ?? getPresetsForCategory(category)[0];
  if (pair) return { category, fromUnit: pair.fromUnit, toUnit: pair.toUnit };
  const units = getUnitsForCategory(category);
  return { category, fromUnit: units[0]?.symbol ?? '', toUnit: units[1]?.symbol ?? units[0]?.symbol ?? '' };
}

const CALCULATOR_SLUGS = new Set<string>(CALCULATORS.map((calculator) => calculator.slug));

const reference = (page: ReferencePage): Route => ({ tab: 'convert', reference: page, parent: '/' });
const calculator = (slug: CalculatorSlug, country?: CountryCode): Route => ({ tab: 'calculators', calculator: slug, country, parent: '/calculators' });

/** The screen for a path, or null when the app doesn't have it (it opens on the website). */
export function resolveRoute(pathname: string): Route | null {
  const parts = stripLocale(pathname).split('/').filter(Boolean);
  const [first, second, third, rest] = parts;
  if (!first) return { tab: 'convert' };
  if (first === 'categories' && !second) return { tab: 'categories' };
  if (first === 'saved' && !second) return { tab: 'saved' };
  // Settings opens from the header's gear, as a screen above whichever tab was open.
  if (first === 'settings' && !second) return { tab: 'settings', parent: '/' };
  if (first === 'compound-unit-converter' && !second) return { tab: 'convert', compound: true, parent: '/' };
  if (first === 'conversions' && second && third && !rest) {
    return resolveConversionPairPage(second, third) ? reference({ categorySlug: second, pairSlug: third }) : null;
  }
  if (first === 'unit-notations' && !second) return reference('notations');
  if (first === 'standards' && second === 'nist-si-tenfold' && !third) return reference('si-prefixes');
  // A unit page is the converter on that unit and its usual target; the A–Z list, the converter.
  if (first === 'units') {
    if (!second) return { tab: 'convert' };
    const unit = third && !rest ? resolveUnitPage(second, third) : null;
    if (!unit) return null;
    const target = getUnitDefaultTarget(unit.category, unit.unit.symbol);
    return { tab: 'convert', pair: { category: unit.category, fromUnit: unit.unit.symbol, toUnit: target.symbol } };
  }
  // The public holidays pages: the business days calculator, which lists the country's holidays.
  if (first === 'holidays') {
    if (!second) return calculator('business-days');
    const page = !third ? findCountryPage(HOLIDAY_PAGES, second) : undefined;
    return page ? calculator('business-days', page.country) : null;
  }
  if (first === 'measurements' && second && !third) {
    const category = getCategoryBySlug(second);
    return category ? { tab: 'convert', pair: categoryPair(category) } : null;
  }
  if (first === 'calculators') {
    if (!second) return { tab: 'calculators' };
    if (!CALCULATOR_SLUGS.has(second)) return null;
    const slug = second as CalculatorSlug;
    if (!third) return calculator(slug);
    // A country's business days page is the calculator for that country's year.
    if (slug === 'business-days') {
      const page = findCountryPage(WORKING_DAYS_PAGES, third);
      return page ? calculator(slug, page.country) : null;
    }
    // A height value page (/calculators/height/6-feet-in-cm) is the height converter.
    if (slug === 'height') return calculator(slug);
    return null;
  }
  return null;
}

type Location = { pathname: string; search: string };

type NavigateOptions = { replace?: boolean; scroll?: boolean };

type RouterValue = {
  location: Location;
  route: Route;
  navigate: (href: string, options?: NavigateOptions) => void;
  /** Opens a path of the website (/calculators/paint) on swapunits.com, in the app's language. */
  openWebsite: (path: string) => void;
};

const readLocation = (): Location => ({ pathname: window.location.pathname, search: window.location.search });

const RouterContext = React.createContext<RouterValue | null>(null);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useLocale();
  const [location, setLocation] = React.useState(readLocation);

  React.useEffect(() => {
    const onPopState = () => setLocation(readLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openWebsite = React.useCallback(
    (path: string) => openExternal(`${SITE_URL}${localizePath(stripLocale(path), locale)}`),
    [locale],
  );

  const navigate = React.useCallback(
    (href: string, options?: NavigateOptions) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) {
        openExternal(url.href);
        return;
      }
      const path = stripLocale(url.pathname);
      if (!resolveRoute(path)) {
        openWebsite(`${path}${url.search}${url.hash}`);
        return;
      }
      const next = `${path}${url.search}`;
      if (next !== `${window.location.pathname}${window.location.search}`) {
        window.history[options?.replace ? 'replaceState' : 'pushState'](null, '', next);
        setLocation(readLocation());
      }
      if (options?.scroll !== false && !options?.replace) window.scrollTo({ top: 0 });
    },
    [openWebsite],
  );

  const value = React.useMemo<RouterValue>(
    () => ({ location, route: resolveRoute(location.pathname) ?? { tab: 'convert' }, navigate, openWebsite }),
    [location, navigate, openWebsite],
  );
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useAppRouter(): RouterValue {
  const value = React.useContext(RouterContext);
  if (!value) throw new Error('useAppRouter outside RouterProvider');
  return value;
}
