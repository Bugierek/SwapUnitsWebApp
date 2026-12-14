import { COUNTRY_CODES, type CountryCode } from './holidays';
import { HOLIDAYS_PATH } from './registry';

// The pages each holiday country has: its business days page (/calculators/business-days/poland)
// and its public holidays page (/holidays/poland). Only slugs and paths, so client code (the
// calculator's country picker) can link them without loading any page's copy.

/** URL slugs (English, as all slugs). */
const COUNTRY_SLUGS: Record<CountryCode, string> = {
  US: 'united-states',
  GB: 'united-kingdom',
  PL: 'poland',
  FR: 'france',
  ES: 'spain',
  MX: 'mexico',
  CO: 'colombia',
  BR: 'brazil',
  PT: 'portugal',
  CA: 'canada',
  AU: 'australia',
  IN: 'india',
  DE: 'germany',
  IT: 'italy',
  NL: 'netherlands',
  BE: 'belgium',
};

export const workingDaysPath = (country: CountryCode) => `/calculators/business-days/${COUNTRY_SLUGS[country]}`;
export const holidaysPath = (country: CountryCode) => `${HOLIDAYS_PATH}/${COUNTRY_SLUGS[country]}`;

export type CountryPage = { country: CountryCode; slug: string; path: string };

const countryPages = (path: (country: CountryCode) => string): CountryPage[] =>
  COUNTRY_CODES.map((country) => ({ country, slug: COUNTRY_SLUGS[country], path: path(country) }));

export const WORKING_DAYS_PAGES = countryPages(workingDaysPath);
export const HOLIDAY_PAGES = countryPages(holidaysPath);

export const findCountryPage = (pages: readonly CountryPage[], slug: string): CountryPage | undefined => pages.find((page) => page.slug === slug);
