import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractMessages } from '../../../scripts/i18n/messages.mjs';
import { LOCALES, LOCALE_INFO, type TranslatedLocale } from '@/i18n/config';
import { categoryCopyFile } from '@/i18n/locale-bundle';
import { unitData, CATEGORY_SECTIONS } from '@/lib/unit-data';
import { categoryInfoList } from '@/lib/category-info';

type Extracted = Map<string, { plural: boolean; one?: string; files: string[] }>;
const messages: Extracted = extractMessages();
const translated = LOCALES.filter((locale): locale is TranslatedLocale => locale !== 'en');
const localeDir = (locale: string) => path.join(__dirname, '..', '..', 'i18n', 'locales', locale);
const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const placeholders = (text: string) => Array.from(text.matchAll(/\{(\w+)\}/g), (match) => match[1]).sort();

describe('interface messages', () => {
  it('are found in the source', () => {
    expect(messages.size).toBeGreaterThan(50);
  });

  describe.each(translated)('%s', (locale) => {
    const catalog: Record<string, string | Record<string, string>> = readJson(path.join(localeDir(locale), 'ui.json'));
    const categories = new Intl.PluralRules(LOCALE_INFO[locale].intlLocale).resolvedOptions().pluralCategories;

    it('has every message the source uses', () => {
      const missing = Array.from(messages.keys()).filter((key) => !(key in catalog));
      expect(missing, `run: node scripts/i18n/messages.mjs missing ${locale}`).toEqual([]);
    });

    it('has no message the source no longer uses', () => {
      expect(Object.keys(catalog).filter((key) => !messages.has(key))).toEqual([]);
    });

    it('keeps every message’s placeholders and plural forms', () => {
      const problems: string[] = [];
      Object.entries(catalog).forEach(([key, value]) => {
        const entry = messages.get(key);
        if (!entry) return;
        const forms = typeof value === 'string' ? [value] : Object.values(value);
        if (entry.plural && typeof value === 'string') problems.push(`${key}: needs plural forms`);
        if (!entry.plural && typeof value !== 'string') problems.push(`${key}: not a plural message`);
        if (typeof value !== 'string') {
          categories.forEach((category) => {
            if (!value[category]) problems.push(`${key}: no "${category}" form`);
          });
        }
        forms.forEach((form) => {
          if (!form.trim()) problems.push(`${key}: empty`);
          const own = placeholders(form);
          const english = placeholders(key);
          // A plural form may leave out {count} ("one" can read "jeden"), nothing else.
          if (own.join() !== english.join() && own.join() !== english.filter((name) => name !== 'count').join()) {
            problems.push(`${key}: placeholders ${own.join()} vs ${english.join()}`);
          }
        });
      });
      expect(problems).toEqual([]);
    });
  });
});

describe.each(translated)('%s unit and category names', (locale) => {
  const units = readJson(path.join(localeDir(locale), 'units.json'));
  const meta = readJson(path.join(localeDir(locale), 'categories.json'));

  it('name every unit in five forms', () => {
    const problems: string[] = [];
    Object.entries(unitData).forEach(([category, data]) => {
      data.units.forEach((unit) => {
        // Bitcoin's currencies use Currency's names (unit-names.ts).
        const forms = units[category]?.[unit.symbol] ?? (unit.unitType === 'currency' ? units.Currency?.[unit.symbol] : undefined);
        if (!forms) return problems.push(`${category} ${unit.symbol}: missing`);
        ['nom', 'gen', 'nomPl', 'genPl', 'locPl'].forEach((key) => {
          if (!forms[key]?.trim()) problems.push(`${category} ${unit.symbol}: no ${key}`);
        });
      });
    });
    expect(problems).toEqual([]);
  });

  it('give no alias to two units', () => {
    const owners = new Map<string, string>();
    const clashes: string[] = [];
    Object.entries(units as Record<string, Record<string, { aliases?: string[] }>>).forEach(([category, bySymbol]) => {
      Object.entries(bySymbol).forEach(([symbol, forms]) => {
        (forms.aliases ?? []).forEach((alias) => {
          const owner = owners.get(alias.toLowerCase());
          if (owner) clashes.push(`${alias}: ${owner} and ${category} ${symbol}`);
          owners.set(alias.toLowerCase(), `${category} ${symbol}`);
        });
      });
    });
    expect(clashes).toEqual([]);
  });

  it('name every category and section', () => {
    Object.keys(unitData).forEach((category) => {
      expect(meta.categories[category]?.name, category).toBeTruthy();
      expect(meta.categories[category]?.nameLower, category).toBeTruthy();
    });
    CATEGORY_SECTIONS.forEach((section) => expect(meta.sections[section.name], section.name).toBeTruthy());
  });

  it('have every category page’s copy, item for item', () => {
    categoryInfoList.forEach((info) => {
      const file = path.join(localeDir(locale), 'category-copy', `${categoryCopyFile(info.slug)}.json`);
      expect(existsSync(file), info.slug).toBe(true);
      const copy = readJson(file);
      ['title', 'heroTagline', 'description', 'intro'].forEach((key) => expect(copy[key], `${info.slug} ${key}`).toBeTruthy());
      expect(copy.seo.title && copy.seo.description, info.slug).toBeTruthy();
      expect(copy.quickTips.length, `${info.slug} quickTips`).toBe(info.quickTips.length);
      expect(copy.useCases.length, `${info.slug} useCases`).toBe(info.useCases.length);
      expect(copy.faq.length, `${info.slug} faq`).toBe(info.faq.length);
    });
  });
});
