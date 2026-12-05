import { describe, expect, it } from 'vitest';
import { LOCALES, LOCALE_INFO, isEnglishOnlyPath, localeOfPath, localizePath, pathInLocale, stripLocale } from '@/i18n/config';
import { LAUNCH_PATHS, indexedTranslations, isIndexable, languageAlternates } from '@/i18n/rollout';
import { pageMetadata } from '@/i18n/metadata';
import { listAllConversionPairs } from '@/lib/conversion-pairs';
import { listUnitPages } from '@/lib/unit-pages';
import { categoryDisplayOrder } from '@/lib/unit-data';
import { getCategoryPath } from '@/lib/category-slugs';
import { CALCULATORS } from '@/lib/calculators/registry';
import sitemap from '@/app/sitemap';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://swapunits.com';

describe('locale paths', () => {
  it('prefixes internal paths in a translated language and leaves the rest alone', () => {
    expect(localizePath('/units', 'pl')).toBe('/pl/units');
    expect(localizePath('/', 'pl')).toBe('/pl');
    expect(localizePath('/#converter', 'fr')).toBe('/fr#converter');
    expect(localizePath('/?q=5', 'fr')).toBe('/fr?q=5');
    expect(localizePath('/conversions/mass-conversion/kg-to-lb?value=5', 'pl')).toBe('/pl/conversions/mass-conversion/kg-to-lb?value=5');
    expect(localizePath('/units', 'en')).toBe('/units');
    expect(localizePath('/pl/units', 'fr')).toBe('/pl/units');
    expect(localizePath('https://example.com/x', 'pl')).toBe('https://example.com/x');
    expect(localizePath('//cdn.example.com/x', 'pl')).toBe('//cdn.example.com/x');
    expect(localizePath('#top', 'pl')).toBe('#top');
  });

  it('keeps English-only paths at the root', () => {
    for (const path of ['/widget', '/widget?lang=pl', '/api/fx', '/automation', '/extensions/firefox.crx', '/favicon.ico', '/robots.txt']) {
      expect(isEnglishOnlyPath(path), path).toBe(true);
      expect(localizePath(path, 'pl'), path).toBe(path);
    }
    expect(isEnglishOnlyPath('/widget-builder')).toBe(false);
    expect(localizePath('/widget-builder', 'pl')).toBe('/pl/widget-builder');
  });

  it('reads and strips the locale prefix', () => {
    expect(localeOfPath('/pl/units')).toBe('pl');
    expect(localeOfPath('/fr')).toBe('fr');
    expect(localeOfPath('/units')).toBe('en');
    expect(localeOfPath('/en/units')).toBe('en');
    expect(localeOfPath('/plural')).toBe('en');
    expect(stripLocale('/pl/units/mass/kg')).toBe('/units/mass/kg');
    expect(stripLocale('/pl')).toBe('/');
    expect(stripLocale('/units')).toBe('/units');
    expect(stripLocale('/')).toBe('/');
  });

  it('links the same page in another language', () => {
    expect(pathInLocale('/pl/units/mass/kg', 'fr')).toBe('/fr/units/mass/kg');
    expect(pathInLocale('/pl/units/mass/kg', 'en')).toBe('/units/mass/kg');
    expect(pathInLocale('/units', 'pl')).toBe('/pl/units');
    expect(pathInLocale('/', 'fr')).toBe('/fr');
    expect(pathInLocale('/fr', 'en')).toBe('/');
    expect(pathInLocale('/widget', 'pl')).toBe('/pl');
  });

  it('round-trips every pair and unit page path', () => {
    const paths = [
      ...listAllConversionPairs().map(({ categorySlug, pairSlug }) => `/conversions/${categorySlug}/${pairSlug}`),
      ...listUnitPages().map(({ path }) => path),
    ];
    for (const path of paths) {
      for (const locale of LOCALES) {
        const localized = localizePath(path, locale);
        expect(localeOfPath(localized), localized).toBe(locale);
        expect(stripLocale(localized), localized).toBe(path);
      }
    }
  });
});

describe('rollout', () => {
  const pairPaths = new Set(listAllConversionPairs().map(({ categorySlug, pairSlug }) => `/conversions/${categorySlug}/${pairSlug}`));

  it('launches the homepage, hubs, calculators, every category page and the popular pairs', () => {
    expect(LAUNCH_PATHS.has('/')).toBe(true);
    expect(LAUNCH_PATHS.has('/units')).toBe(true);
    expect(LAUNCH_PATHS.has('/calculators')).toBe(true);
    for (const calculator of CALCULATORS) expect(LAUNCH_PATHS.has(calculator.path)).toBe(true);
    for (const category of categoryDisplayOrder) expect(LAUNCH_PATHS.has(getCategoryPath(category)), category).toBe(true);
    const launchPairs = [...LAUNCH_PATHS].filter((path) => path.startsWith('/conversions/'));
    expect(launchPairs.length).toBeGreaterThanOrEqual(30);
    for (const path of launchPairs) expect(pairPaths.has(path), path).toBe(true);
    expect(LAUNCH_PATHS.has('/units/mass/kg')).toBe(false);
  });

  it('indexes English everywhere and translations only on launch pages of indexed languages', () => {
    expect(isIndexable('en', '/units/mass/kg')).toBe(true);
    for (const locale of LOCALES.filter((code) => code !== 'en')) {
      expect(isIndexable(locale, '/')).toBe(LOCALE_INFO[locale].indexed);
      expect(isIndexable(locale, '/units/mass/kg')).toBe(false);
    }
  });

  it('gives reciprocal hreflang alternates with English as x-default', () => {
    for (const path of LAUNCH_PATHS) {
      const languages = languageAlternates(path);
      const translations = indexedTranslations(path);
      if (translations.length === 0) {
        expect(languages).toBeNull();
        continue;
      }
      expect(languages).toEqual({
        en: path,
        ...Object.fromEntries(translations.map((locale) => [locale, localizePath(path, locale)])),
        'x-default': path,
      });
      // Every version names the same set, itself included.
      for (const locale of ['en', ...translations] as const) {
        const metadata = pageMetadata(locale, path, { title: 't', description: 'd' });
        expect(metadata.alternates?.canonical).toBe(localizePath(path, locale));
        expect(metadata.alternates?.languages).toEqual(languages);
        expect(metadata.robots).toBeUndefined();
      }
    }
    expect(languageAlternates('/units/mass/kg')).toBeNull();
  });

  it('marks translated pages outside the launch set noindex, without alternates', () => {
    const metadata = pageMetadata('pl', '/units/mass/kg', { title: 't', description: 'd' });
    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.alternates).toEqual({ canonical: '/pl/units/mass/kg' });
    expect(pageMetadata('en', '/units/mass/kg', { title: 't', description: 'd' }).robots).toBeUndefined();
  });
});

describe('sitemap', () => {
  const entries = sitemap();
  const urls = entries.map((entry) => entry.url);

  it('lists each URL once', () => {
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('lists translated URLs only for indexable pages, with the same alternates as their English page', () => {
    const byUrl = new Map(entries.map((entry) => [entry.url, entry]));
    for (const entry of entries) {
      const path = entry.url.slice(baseUrl.length) || '/';
      const locale = localeOfPath(path);
      const englishPath = stripLocale(path);
      expect(isIndexable(locale, englishPath), entry.url).toBe(true);
      const languages = languageAlternates(englishPath);
      if (!languages) {
        expect(entry.alternates, entry.url).toBeUndefined();
        continue;
      }
      expect(entry.alternates?.languages, entry.url).toEqual(
        Object.fromEntries(Object.entries(languages).map(([lang, href]) => [lang, `${baseUrl}${href}`])),
      );
      // Each alternate is itself listed.
      for (const href of Object.values(entry.alternates?.languages ?? {})) expect(byUrl.has(href as string), href as string).toBe(true);
    }
  });

  it('still lists every English pair and unit page', () => {
    const urlSet = new Set(urls);
    for (const { categorySlug, pairSlug } of listAllConversionPairs()) expect(urlSet.has(`${baseUrl}/conversions/${categorySlug}/${pairSlug}`)).toBe(true);
    for (const { path } of listUnitPages()) expect(urlSet.has(`${baseUrl}${path}`)).toBe(true);
  });
});
