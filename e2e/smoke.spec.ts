import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { ENGLISH_ONLY, LOCALES, PAGES, ROOT, localized } from './pages';

// Browser smoke test: see playwright.config.ts and pages.ts.
const catalogs = new Map<string, Record<string, unknown>>(
  LOCALES.filter((locale) => locale !== 'en').map((locale) => [
    locale,
    JSON.parse(readFileSync(path.join(ROOT, 'src/i18n/locales', locale, 'ui.json'), 'utf8')) as Record<string, unknown>,
  ]),
);
/** An interface message in `locale` (English is the key). */
const label = (locale: string, english: string): string => {
  const value = catalogs.get(locale)?.[english];
  return typeof value === 'string' ? value : english;
};
/** A pattern for an accessible name: any whitespace matches any (French writes a narrow no-break
 * space before ":", which the browser's accessible name turns into a plain space). */
const namePattern = (text: string) =>
  new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+').replace('\\{language\\}', '.+')}$`);

// Console errors that aren't the page's: analytics blocked or unreachable in a test browser.
const IGNORED = /googletagmanager|google-analytics|gtag|Download the React DevTools/i;

/** An error's first line, plus the lines a hydration error marks as different (server - / client +). */
const summarize = (text: string) => {
  const lines = text.split('\n');
  const diff = lines.filter((line) => /^\s*[+-]\s/.test(line)).slice(0, 12);
  return [lines[0].slice(0, 300), ...diff.map((line) => line.trim().slice(0, 200))].join('\n');
};

/** Collects console errors and uncaught exceptions from the moment it's called. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && !IGNORED.test(message.text())) errors.push(summarize(message.text()));
  });
  page.on('pageerror', (error) => errors.push(`uncaught: ${String(error).slice(0, 400)}`));
  return errors;
}

const CONSENT_KEY = 'swapunits-analytics-consent';
const consentBanner = (page: Page) => page.getByRole('region', { name: 'Cookie consent' });

async function open(page: Page, url: string) {
  const response = await page.goto(url, { waitUntil: 'load' });
  expect(response?.status(), url).toBe(200);
  // Hydration and the effects after it (rates, the finder index) settle when the network does.
  await page.waitForLoadState('networkidle');
}

test.describe('every page hydrates without console errors', () => {
  for (const locale of LOCALES) {
    for (const pathname of PAGES) {
      const url = localized(locale, pathname);
      test(url, async ({ page }) => {
        const errors = watchErrors(page);
        await open(page, url);
        expect(await page.evaluate(() => document.documentElement.lang)).toBe(locale);
        expect(errors, `console errors on ${url}`).toEqual([]);
      });
    }
  }
  for (const url of ENGLISH_ONLY) {
    test(url, async ({ page }) => {
      const errors = watchErrors(page);
      await open(page, url);
      expect(errors, `console errors on ${url}`).toEqual([]);
    });
  }
});

test.describe('interactions', () => {
  // A choice made, so the cookie banner doesn't cover what the tests click.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, 'denied'), CONSENT_KEY);
  });
  for (const locale of LOCALES) {
    test(`${locale}: finder answers "1 btc" with every currency`, async ({ page }) => {
      const errors = watchErrors(page);
      await open(page, localized(locale, '/'));
      const input = page.getByRole('combobox').first();
      await input.click();
      await input.fill('1 btc');
      const listbox = page.getByRole('listbox');
      await expect(listbox).toContainText(/1 BTC =/);
      // sat and the 30 currencies.
      await expect(listbox).toContainText('(31)');
      expect(errors).toEqual([]);
    });

    test(`${locale}: Bitcoin converter's All units tab lists every currency`, async ({ page }) => {
      const errors = watchErrors(page);
      await open(page, localized(locale, '/measurements/bitcoin-conversion'));
      await page.getByRole('button', { name: label(locale, 'All units'), exact: true }).first().click();
      for (const code of ['sat', 'EUR', 'USD', 'PLN', 'JPY', 'ZAR']) {
        await expect(page.getByRole('button', { name: new RegExp(`\\b${code}\\b`) }).first(), code).toBeVisible();
      }
      expect(errors).toEqual([]);
    });

    test(`${locale}: pair page converts a typed value`, async ({ page }) => {
      const errors = watchErrors(page);
      await open(page, localized(locale, '/conversions/mass-conversion/kg-to-lb'));
      const input = page.locator('input[inputmode="decimal"]').first();
      await input.fill('100');
      // 100 kg = 220.462 lb, written with the language's decimal separator.
      await expect(page.locator('main')).toContainText(/220[.,]462/);
      expect(errors).toEqual([]);
    });

    test(`${locale}: language menu links to the same page in every language`, async ({ page }) => {
      await open(page, localized(locale, '/measurements/mass-conversion'));
      await page.getByRole('button', { name: namePattern(label(locale, 'Language: {language}')) }).first().click();
      for (const other of LOCALES) {
        await expect(page.locator(`a[hreflang="${other}"]`).first()).toHaveAttribute('href', localized(other, '/measurements/mass-conversion'));
      }
    });

    test(`${locale}: phone navigation opens the menu its button names`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, localized(locale, '/'));
      const trigger = page.getByRole('button', { name: namePattern(label(locale, 'Open navigation')) });
      // aria-controls comes from the server HTML, the dialog's id from the client: they differ
      // when the server and client trees don't match (a hydration mismatch).
      const controls = await trigger.getAttribute('aria-controls');
      await trigger.click();
      await expect(page.getByRole('dialog')).toHaveAttribute('id', controls!);
    });
  }

  test('copying a result on a category page saves it to history', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, '/measurements/mass-conversion');
    await page.getByRole('button', { name: 'Copy textual result to clipboard' }).first().click();
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('swapUnitsConversionHistory') ?? '[]').length))
      .toBe(1);
  });

  test('client navigation keeps the language', async ({ page }) => {
    const errors = watchErrors(page);
    const locale = LOCALES.find((l) => l !== 'en') ?? 'en';
    await open(page, localized(locale, '/units'));
    await page.locator(`a[href="${localized(locale, '/units/mass/kg')}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`${localized(locale, '/units/mass/kg')}$`));
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(locale);
    expect(errors).toEqual([]);
  });
});

test.describe('cookie consent where the law asks for it', () => {
  test.use({ timezoneId: 'Europe/Warsaw' });

  test('banner asks first, remembers the answer and reopens from the footer', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page, '/');
    const banner = consentBanner(page);
    await expect(banner).toBeVisible();
    await banner.getByRole('button', { name: 'Reject' }).click();
    await expect(banner).toBeHidden();
    expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY)).toBe('denied');
    await page.reload({ waitUntil: 'load' });
    await expect(banner).toBeHidden();
    await page.getByRole('button', { name: 'Cookie settings' }).click();
    await expect(banner).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the embeddable widget never shows the banner', async ({ page }) => {
    await open(page, '/widget');
    await expect(consentBanner(page)).toHaveCount(0);
  });
});

test.describe('cookie consent elsewhere', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('no banner, but Cookie settings still offers the choice', async ({ page }) => {
    await open(page, '/');
    await expect(consentBanner(page)).toHaveCount(0);
    // "No banner" holds before hydration too, so the footer may not be live yet: click until it opens.
    const banner = consentBanner(page);
    await expect(async () => {
      await page.getByRole('button', { name: 'Cookie settings' }).click();
      await expect(banner).toBeVisible({ timeout: 1_000 });
    }).toPass();
    await banner.getByRole('button', { name: 'Reject' }).click();
    expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY)).toBe('denied');
  });
});
