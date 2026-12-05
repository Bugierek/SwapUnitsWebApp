import type {NextConfig} from 'next';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { categoryDisplayOrder } from './src/lib/unit-data';
import { getCategorySlug } from './src/lib/category-slugs';
import { DEFAULT_LOCALE, LOCALES } from './src/i18n/config';

// Category subdomains are shortcuts, not separate sites:
//   length.swapunits.com/      -> 308 swapunits.com/measurements/length-conversion
//   <any subdomain>/some/path  -> 308 swapunits.com/some/path   (includes www and unknown names)
// Content deliberately lives only on the apex: localStorage (favorites, history, theme) is per
// hostname, and canonicals, the sitemap and internal links all point at the apex.
//
// This is done with config redirects, NOT Next middleware, on purpose: Firebase App Hosting never
// caches routes that Next middleware touches at its CDN, and a middleware that has to look at the
// host runs on every route. Redirect rules only fire for subdomain hosts, so apex pages stay
// CDN-cacheable.
//
// Requires, per base domain: a wildcard `*` A record at the DNS provider pointing at the App Hosting
// IP, and `*.<domain>` connected as a custom domain on the App Hosting backend.
const BASE_DOMAINS = ['swapunits.com', 'unitswap.xyz'];
const CONVERSION_SUFFIX = '-conversion';
const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Behind App Hosting's front end the visitor's hostname may arrive as Host or as X-Forwarded-Host,
// so every rule exists in both forms. (`has` values are matched as whole-string regexes.)
function hostConditions(hostRegex: string) {
  return [
    [{ type: 'host' as const, value: hostRegex }],
    [{ type: 'header' as const, key: 'x-forwarded-host', value: `${hostRegex}(?::\\d+)?(?:,.*)?` }],
  ];
}

function subdomainRedirects() {
  const rules: { source: string; destination: string; permanent: boolean; has: ReturnType<typeof hostConditions>[number] }[] = [];
  const categorySlugs = categoryDisplayOrder.map(getCategorySlug).filter((slug) => slug.endsWith(CONVERSION_SUFFIX));

  // Specific rules first: a category subdomain's root goes to its category page.
  for (const base of BASE_DOMAINS) {
    for (const slug of categorySlugs) {
      const subdomain = slug.slice(0, -CONVERSION_SUFFIX.length);
      for (const has of hostConditions(escapeRegex(`${subdomain}.${base}`))) {
        rules.push({ source: '/', has, destination: `https://${base}/measurements/${slug}`, permanent: true });
      }
    }
  }
  // Then everything else on any subdomain (www, unknown names, non-root paths) goes to the same
  // path on the apex. `.+\.` requires a subdomain, so apex requests never match.
  for (const base of BASE_DOMAINS) {
    for (const has of hostConditions(`.+\\.${escapeRegex(base)}`)) {
      rules.push({ source: '/:path*', has, destination: `https://${base}/:path*`, permanent: true });
    }
  }
  return rules;
}

// Languages in the URL (src/i18n/config.ts), with no middleware for the same reason as above.
// Every page lives under src/app/[locale]/; English is served at the root, so a root path such as
// /units is rewritten to /en/units internally, and /en/... redirects to the root so English has
// one URL. Not rewritten: other languages' paths (/pl/...), API routes, Next's own files and
// everything in public/ (favicon, robots.txt, extensions/...), plus the sitemap.
const TRANSLATED_LOCALES = LOCALES.filter((locale) => locale !== DEFAULT_LOCALE);
const NOT_REWRITTEN = [
  ...LOCALES,
  'api',
  '_next',
  '__nextjs',
  'sitemap.xml',
  'favicon.ico',
  ...readdirSync(path.join(process.cwd(), 'public')),
].map(escapeRegex);
const TRANSLATED = TRANSLATED_LOCALES.join('|');

function localeRedirects() {
  return [
    { source: `/${DEFAULT_LOCALE}`, destination: '/', permanent: true },
    { source: `/${DEFAULT_LOCALE}/:path*`, destination: '/:path*', permanent: true },
    // Internal routes of translated pair and unit pages (see the rewrites below) have no public URL.
    { source: `/:locale(${TRANSLATED})/t-conversions/:path*`, destination: '/:locale/conversions/:path*', permanent: true },
    { source: `/:locale(${TRANSLATED})/t-units/:path*`, destination: '/:locale/units/:path*', permanent: true },
  ];
}

function localeRewrites() {
  return [
    { source: '/', destination: `/${DEFAULT_LOCALE}` },
    { source: `/:path((?!(?:${NOT_REWRITTEN.join('|')})(?:/|$)).+)`, destination: `/${DEFAULT_LOCALE}/:path` },
    // Translated pair and unit pages render on demand: only the launch set is prebuilt
    // (src/i18n/rollout.ts), so they're routes of their own with dynamicParams on, while the
    // English routes keep dynamicParams = false (their non-canonical slugs fall through to the
    // catch-alls, which redirect with the query string intact).
    { source: `/:locale(${TRANSLATED})/conversions/:category/:pair`, destination: '/:locale/t-conversions/:category/:pair' },
    { source: `/:locale(${TRANSLATED})/units/:category/:unit`, destination: '/:locale/t-units/:category/:unit' },
  ];
}

const nextConfig: NextConfig = {
  async redirects() {
    return [...subdomainRedirects(), ...localeRedirects()];
  },
  async rewrites() {
    return { beforeFiles: localeRewrites(), afterFiles: [], fallback: [] };
  },
  // The browser smoke test runs `next dev` with NEXT_DIST_DIR=.next-smoke, so it doesn't overwrite
  // a `next build` in .next (and a `next start` serving it). Unset everywhere else.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true, // Enable React Strict Mode
  // Next 15.2+ "streams" metadata (<title>, meta description, canonical) into <body> for any user
  // agent not matched here - including Googlebot. Google only honors rel=canonical inside <head>,
  // so match every user agent: metadata is then always rendered in <head>.
  htmlLimitedBots: /.*/,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // Performance optimizations
  compress: true, // Enable gzip compression
  poweredByHeader: false, // Remove X-Powered-By header
  
  // Enable experimental features for better performance
  experimental: {
    optimizePackageImports: ['lucide-react'], // Tree-shake lucide-react imports
  },
  
  webpack(config) {
    // Enable production optimizations
    config.optimization = {
      ...config.optimization,
      minimize: true,
    };
    return config;
  },
};

export default nextConfig;
