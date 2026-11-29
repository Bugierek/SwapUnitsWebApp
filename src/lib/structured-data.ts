const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://swapunits.com';

export const buildBreadcrumbJsonLd = (items: { name: string; url: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url.startsWith('http') ? item.url : `${SITE_URL}${item.url}`,
  })),
});

export const buildWebsiteJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'SwapUnits',
  url: SITE_URL,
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
