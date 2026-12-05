import type { Metadata } from 'next';
import { HomePage } from '@/components/home-page';
import { localizePath, type Locale } from '@/i18n/config';
import { getI18n, localeParam } from '@/i18n/server';
import { pageMetadata } from '@/i18n/metadata';
import { msg } from '@/i18n/translate';
import { unitData } from '@/lib/unit-data';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://swapunits.com';

type PageProps = { params: Promise<{ locale: string }> };

const homeCopy = async (locale: Locale) => {
  const { t } = await getI18n(locale);
  return {
    title: t(msg('SwapUnits | Free Online Unit Converter Tool')),
    description: t(
      msg('Convert units instantly with SwapUnits - a fast, free online converter for length, mass, temperature, time, pressure, area, volume, energy, speed, fuel economy, data storage, data transfer, and {count} currencies. Features scientific notation, conversion history, favorites, and widget builder. No signup required.'),
      { count: unitData.Currency.units.length },
    ),
    appName: t(msg('SwapUnits - Free Online Unit Converter')),
    appDescription: t(msg('A free online tool to convert between various units of measurement including length, mass, temperature, time, pressure, area, volume, energy, speed, fuel economy, data storage, data transfer rate, Bitcoin.')),
  };
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await localeParam(params);
  const { title, description } = await homeCopy(locale);
  // The homepage's title is the whole title, without the layout's " | SwapUnits" template.
  const metadata = pageMetadata(locale, '/', { title, description });
  return { ...metadata, title: { absolute: title } };
}

export default async function Page({ params }: PageProps) {
  const locale = await localeParam(params);
  const { appName, appDescription } = await homeCopy(locale);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: appName,
    description: appDescription,
    inLanguage: locale,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    url: `${siteUrl}${locale === 'en' ? '' : localizePath('/', locale)}`,
    ...(locale === 'en'
      ? {
          featureList: [
            'Unit Conversion', 'Length Conversion', 'Mass Conversion', 'Temperature Conversion', 'Time Conversion',
            'Pressure Conversion', 'Area Conversion', 'Volume Conversion', 'Energy Conversion', 'Speed Conversion',
            'Fuel Economy Conversion', 'Data Storage Conversion', 'Data Transfer Rate Conversion',
            'Bitcoin Conversion',
            'Metric Units', 'Imperial Units', 'Scientific Notation Option',
            'Common Conversion Presets', 'Save Favorite Conversions', 'Copy to Clipboard', 'Responsive Design',
            'Conversion History', 'Simple Calculator',
          ],
          keywords:
            'unit converter, measurement converter, convert units, online converter, free tool, calculator, length, mass, temperature, time, pressure, area, volume, energy, speed, fuel economy, data storage, data transfer, bitcoin, satoshi, metric, imperial, scientific notation, presets, history, favorites, atm, Pa, psi',
        }
      : {}),
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HomePage />
    </>
  );
}
