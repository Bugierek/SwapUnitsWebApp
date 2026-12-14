import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';

// The widget reads its embed configuration from query params with useSearchParams() during render;
// statically prerendered, that would bail out to client-only rendering, so keep it per-request.
export const dynamic = 'force-dynamic';

// page.tsx is a client component, so the route's metadata lives here. (The old head.tsx was
// ignored by the App Router, so this page used to inherit the homepage's title and canonical.)
const title = 'Embeddable Unit Converter Widget';
const description =
  'Lightweight widget to embed unit conversions on your site. Choose categories and units, swap quickly, and copy results.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/widget' },
  // Every embed is its own ?categories=&width=&height= URL; none is a page to find in search.
  robots: { index: false, follow: true },
  openGraph: {
    title: `${title} | SwapUnits`,
    description,
    url: '/widget',
    siteName: 'SwapUnits',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | SwapUnits`,
    description,
  },
};

// English URL only: the embed's language comes from its ?lang= parameter, so /pl/widget doesn't exist.
export default async function WidgetLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  if ((await params).locale !== 'en') notFound();
  return children;
}
