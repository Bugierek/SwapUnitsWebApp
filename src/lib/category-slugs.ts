// Category slugs and page paths, apart from the category copy in category-info.ts. Client code that
// links to category and pair pages (the converter, the compound converter, conversion-pairs) imports
// these, so it doesn't ship every category's SEO text and FAQ in its JavaScript.
import type { UnitCategory } from '@/types';
// Relative: next.config.ts loads this file for the subdomain redirects, and its loader doesn't
// resolve '@/' in the files it imports.
import { categoryDisplayOrder } from './unit-data';

// SI Prefixes has no /measurements page: its slug is the path of the standalone standards page.
const SLUG_OVERRIDES: Partial<Record<UnitCategory, string>> = {
  'SI Prefixes': 'standards/nist-si-tenfold',
};

const slugFor = (category: UnitCategory): string =>
  SLUG_OVERRIDES[category] ?? `${category.toLowerCase().replace(/\s+/g, '-')}-conversion`;

const slugByCategory = new Map<UnitCategory, string>(categoryDisplayOrder.map((category) => [category, slugFor(category)]));

/** "length-conversion", "fuel-economy-conversion"; a full path for SI Prefixes. */
export function getCategorySlug(category: UnitCategory): string {
  return slugByCategory.get(category) ?? slugFor(category);
}

/** A category's page: /measurements/<slug>, or the slug itself when it's a full path (SI prefixes). */
export function getCategoryPath(category: UnitCategory): string {
  const slug = getCategorySlug(category);
  return slug.includes('/') ? `/${slug}` : `/measurements/${slug}`;
}

const categoryBySlug = new Map<string, UnitCategory>(Array.from(slugByCategory, ([category, slug]) => [slug, category]));

/** The category whose slug is exactly `slug`, or undefined. */
export function getCategoryBySlug(slug: string): UnitCategory | undefined {
  return categoryBySlug.get(slug);
}
