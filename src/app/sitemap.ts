import type { MetadataRoute } from "next";
import { categoryDisplayOrder } from "@/lib/unit-data";
import { getCategorySlug } from "@/lib/category-slugs";
import { listAllConversionPairs } from "@/lib/conversion-pairs";
import { COMPOUND_CONVERTER_PATH } from "@/lib/compound-units";
import { UNITS_PATH, listUnitPages } from "@/lib/unit-pages";
import { CALCULATORS, CALCULATORS_PATH } from "@/lib/calculators/registry";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://swapunits.com";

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

  return entries;
}
