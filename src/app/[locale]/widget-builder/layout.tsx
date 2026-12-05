import type { ReactNode } from 'react';
import { buildWidgetBuilderJsonLd } from '@/lib/structured-data';
import { translatedMetadata } from '@/i18n/metadata';
import { msg } from '@/i18n/translate';
import { localizePath } from '@/i18n/config';
import { localeParam } from '@/i18n/server';

// page.tsx is a client component, so the route's metadata lives here. (The old head.tsx was
// ignored by the App Router, so this page used to inherit the homepage's title and canonical,
// and its SoftwareApplication JSON-LD never rendered.)
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://swapunits.com';

export const generateMetadata = translatedMetadata('/widget-builder', {
  title: msg('Build a Custom Unit Converter Widget'),
  description: msg(
    'Select categories and units to generate an embeddable SwapUnits widget. Copy the iframe code and add a Powered by SwapUnits badge.',
  ),
});

export default async function WidgetBuilderLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const jsonLd = buildWidgetBuilderJsonLd(`${siteUrl}${localizePath('/widget-builder', await localeParam(params))}`);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {children}
    </>
  );
}
