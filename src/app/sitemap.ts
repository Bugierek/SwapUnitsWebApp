import type { MetadataRoute } from "next";
import { categoryDisplayOrder } from "@/lib/unit-data";
import { getCategorySlug } from "@/lib/category-slugs";
import { listAllConversionPairs } from "@/lib/conversion-pairs";
import { COMPOUND_CONVERTER_PATH } from "@/lib/compound-units";
import { UNITS_PATH, listUnitPages } from "@/lib/unit-pages";
import { CALCULATORS, CALCULATORS_PATH } from "@/lib/calculators/registry";
import { HEIGHT_PAGES } from "@/lib/calculators/height";
import { HOLIDAY_PAGES, WORKING_DAYS_PAGES } from "@/lib/calculators/country-pages";
import { HOLIDAYS_PATH } from "@/lib/calculators/registry";
import { localizePath } from "@/i18n/config";
import { indexedTranslations, languageAlternates } from "@/i18n/rollout";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://swapunits.com";

const absolute = (path: string) => `${baseUrl}${path}`;

// One entry per indexable URL. English pages are all listed; a translated page only where
// src/i18n/rollout.ts allows it (its language is indexed and the page is in the launch set, or a
// working days page in its country's language). Each
// page with translations lists every version as an xhtml:link alternate, English as x-default,
// the same set as its hreflang tags.
function withTranslations(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  return entries.flatMap((entry) => {
    const path = entry.url.slice(baseUrl.length) || "/";
    const languages = languageAlternates(path);
    if (!languages) return [entry];
    const alternates = { languages: Object.fromEntries(Object.entries(languages).map(([lang, href]) => [lang, absolute(href)])) };
    return [
      { ...entry, alternates },
      ...indexedTranslations(path).map((locale) => ({ url: absolute(localizePath(path, locale)), alternates })),
    ];
  });
}

export default function sitemap(): MetadataRoute.Sitemap {
  // Deliberately no lastModified: we don't track real per-page content-change dates, and
  // stamping every URL with the current build time on every entry is worse than omitting
  // it - Google explicitly distrusts sitemaps where every URL shares the same/current
  // timestamp and may start ignoring the field entirely.
  const entries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/` },
    { url: `${baseUrl}/widget` },
    { url: `${baseUrl}/widget-builder` },
    { url: `${baseUrl}/unit-notations` },
    { url: `${baseUrl}${COMPOUND_CONVERTER_PATH}` },
    { url: `${baseUrl}${UNITS_PATH}` },
    { url: `${baseUrl}${CALCULATORS_PATH}` },
    ...CALCULATORS.map((calculator) => ({ url: `${baseUrl}${calculator.path}` })),
    // The height converter's pages (/calculators/height/5-feet-6-inches-in-cm, …/180-cm-in-feet).
    ...HEIGHT_PAGES.map(({ path }) => ({ url: `${baseUrl}${path}` })),
    // Working days by country (/calculators/business-days/poland).
    ...WORKING_DAYS_PAGES.map(({ path }) => ({ url: `${baseUrl}${path}` })),
    // Public holidays: the hub and one page per country (/holidays/germany).
    { url: `${baseUrl}${HOLIDAYS_PATH}` },
    ...HOLIDAY_PAGES.map(({ path }) => ({ url: `${baseUrl}${path}` })),
  ];

  categoryDisplayOrder.forEach((category) => {
    const slug = getCategorySlug(category);
    // SI Prefixes' slug is a full path ("standards/nist-si-tenfold") with its own route, not a
    // /measurements/ page - /measurements/standards/nist-si-tenfold is a 404.
    entries.push({
      url: slug.includes('/') ? `${baseUrl}/${slug}` : `${baseUrl}/measurements/${slug}`,
    });
  });

  // Individual conversion pair pages (e.g. /conversions/length-conversion/m-to-ft) - these are
  // what actually drive search traffic, but were previously undiscoverable via the sitemap.
  // ~1440 pairs at time of writing (jumped from ~710 after expanding Currency from 12 to 30
  // currencies), well under the 50,000-URL single-sitemap limit.
  listAllConversionPairs().forEach(({ categorySlug, pairSlug }) => {
    entries.push({
      url: `${baseUrl}/conversions/${categorySlug}/${pairSlug}`,
    });
  });

  // One page per unit (e.g. /units/mass/kg), SI prefixes aside.
  listUnitPages().forEach(({ path }) => {
    entries.push({ url: `${baseUrl}${path}` });
  });

  return withTranslations(entries);
}
