import { DEFAULT_LOCALE, localizePath, type Locale } from '@/i18n/config';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://swapunits.com';

const absolute = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path === '/' ? '' : path}`);

// BreadcrumbList has no inLanguage (schema.org gives it to creative works, not item lists): the
// names are in the page's language and the URLs are that language's pages; the language itself is
// stated by the WebSite entry and <html lang>.
/** Breadcrumbs with English paths (/units), linked in `locale` (/pl/units). */
export const buildBreadcrumbJsonLd = (items: { name: string; url: string }[], locale: Locale = DEFAULT_LOCALE) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url.startsWith('http') ? item.url : `${SITE_URL}${localizePath(item.url, locale)}`,
  })),
});

export const buildWebsiteJsonLd = (locale: Locale = DEFAULT_LOCALE) => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'SwapUnits',
  url: absolute(localizePath('/', locale)),
  inLanguage: locale,
});

export const buildOrganizationJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'SwapUnits',
  url: SITE_URL,
  logo: `${SITE_URL}/apple-touch-icon.png`,
  sameAs: ['https://github.com/Bugierek/SwapUnitsWebApp'],
});

export const buildWidgetBuilderJsonLd = (url: string) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'SwapUnits Widget Builder',
  applicationCategory: 'Utility',
  operatingSystem: 'Any',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  url,
  potentialAction: {
    '@type': 'UseAction',
    target: url,
  },
});
