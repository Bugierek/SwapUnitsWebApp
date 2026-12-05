import { readFileSync } from 'node:fs';
import path from 'node:path';

// What the smoke test opens. Languages come from src/i18n/config.ts and labels from each language's
// ui.json, so a new language is tested without editing these files.
export const ROOT = path.resolve(__dirname, '..');
const configSource = readFileSync(path.join(ROOT, 'src/i18n/config.ts'), 'utf8');
export const LOCALES = [...configSource.match(/export const LOCALES = \[([^\]]+)\]/)![1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

export const localized = (locale: string, pathname: string) =>
  locale === 'en' ? pathname : pathname === '/' ? `/${locale}` : `/${locale}${pathname}`;

// One page of every type (and the ones with their own client code: currency, bitcoin, fuel economy).
export const PAGES = [
  '/',
  '/units',
  '/unit-notations',
  '/compound-unit-converter',
  '/calculators',
  '/calculators/ohms-law',
  '/calculators/wire-gauge',
  '/measurements/length-conversion',
  '/measurements/mass-conversion',
  '/measurements/temperature-conversion',
  '/measurements/currency-conversion',
  '/measurements/bitcoin-conversion',
  '/measurements/fuel-economy-conversion',
  '/conversions/mass-conversion/kg-to-lb',
  '/conversions/bitcoin-conversion/BTC-to-PLN',
  '/conversions/time-conversion/fs-to-d',
  '/units/mass/kg',
  '/units/bitcoin/BTC',
  '/widget-builder',
];
export const ENGLISH_ONLY = ['/widget?categories=Bitcoin&fxHistory=1&fxChart=1'];

/** Every URL the tests open, and the APIs their pages call. */
export const ALL_URLS = [
  ...LOCALES.flatMap((locale) => PAGES.map((pathname) => localized(locale, pathname))),
  ...ENGLISH_ONLY,
  '/api/fx?base=EUR',
  '/api/fx?base=EUR&btc=1',
];
