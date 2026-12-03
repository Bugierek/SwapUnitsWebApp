import type { Metadata } from 'next';

// Title, description, canonical and the Open Graph / Twitter cards for a page at `path`. The root
// layout's template adds "| SwapUnits" to the title.
export const pageMetadata = (path: string, { title, description }: { title: string; description: string }): Metadata => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title: `${title} | SwapUnits`, description, url: path, siteName: 'SwapUnits', type: 'website' },
  twitter: { card: 'summary_large_image', title: `${title} | SwapUnits`, description },
});
