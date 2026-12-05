
import type { Metadata } from "next";
import { Inter } from "next/font/google"; // Using Inter font
import "../globals.css";
import { cn } from "@/lib/utils"; // Import cn utility
import { GoogleAnalytics } from "@/components/google-analytics"; // Import GoogleAnalytics
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";
import { notFound } from "next/navigation";
import { LOCALES, LOCALE_INFO, isLocale, type Locale } from "@/i18n/config";
import { LocalePreload, PageLocaleProvider } from "@/i18n/locale-providers";
import { LanguageSuggestion } from "@/components/language-suggestion";
import { getI18n } from "@/i18n/server";
import { msg } from "@/i18n/translate";
import { buildWebsiteJsonLd, buildOrganizationJsonLd } from "@/lib/structured-data";

// Use Inter font - known for readability
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap', // Use font-display: swap for better performance
  preload: true, // Preload the font
});

// Determine site URL - uses env var from apphosting.yaml or falls back to localhost
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 
  (typeof window !== 'undefined' && window.location.origin) || 
  'http://localhost:9002';

const englishKeywords = "unit converter, measurement converter, convert units, online converter, free converter, length, mass, temperature, time, pressure, area, volume, energy, speed, fuel economy, data storage, data transfer, metric, imperial, calculator, bitcoin, satoshi, Pa, psi, atm, kg, lb";

// Every page renders in its URL's language: English at the root, the others under /<locale>
// (next.config.ts rewrites root paths to /en internally, so only the listed languages reach this
// segment; anything else 404s below). No `dynamicParams = false` here: Next applies it to every
// route under the segment, and the translated pair and unit routes render on demand.
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

type LayoutProps = Readonly<{ children: React.ReactNode; params: Promise<{ locale: string }> }>;

const toLocale = (value: string): Locale => (isLocale(value) ? value : 'en');

// Defaults for every page; pages set their own title, description, canonical and alternates
// (pageMetadata in src/i18n/metadata.ts).
export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const { t } = await getI18n(locale);
  const title = t(msg('SwapUnits | Free Online Unit Converter Tool'));
  const shortDescription = t(msg('Instantly convert length, mass, temperature, time, pressure, and more units with SwapUnits.'));
  return {
    // Define metadataBase for resolving relative paths, especially for images
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: "%s | SwapUnits", // Allows pages to set their own title part
    },
    description: shortDescription,
    keywords: locale === 'en' ? englishKeywords : undefined,
    // Open Graph metadata for social sharing previews
    openGraph: {
      title,
      description: shortDescription,
      url: siteUrl,
      siteName: 'SwapUnits',
      locale: LOCALE_INFO[locale].ogLocale,
      type: 'website',
    },
    // Twitter card metadata
    twitter: {
      card: 'summary_large_image',
      title,
      description: shortDescription,
    },
    // Add Google AdSense account meta tag
    other: {'google-adsense-account': 'ca-pub-3730679326380863'},
    // Robots directives
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    // Set favicon and PWA icons to the SwapUnits refresh logo
    icons: {
      icon: [
        { url: '/favicon.ico' },
        { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
        { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
        { url: '/swapunits-logo.svg', type: 'image/svg+xml' },
      ],
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
      shortcut: ['/favicon.ico'],
    },
    manifest: '/site.webmanifest',
  };
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b1221' },
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
  ],
};

const LIGHT_BG = '#f8fafc';
const DARK_BG = '#050714';

const themeInitScript = `
(function () {
  try {
    var storageKey = 'swapunits-theme';
    var storedPreference = window.localStorage.getItem(storageKey) || document.documentElement.dataset.themePreference || 'system';
    var mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    var isDark = storedPreference === 'dark' || (storedPreference !== 'light' && mediaQuery.matches);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.dataset.themePreference = storedPreference;
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  } catch (error) {
    console.warn('[swapunits] theme init failed', error);
  }
})();
`;

const backgroundStyle = `
  html {
    background-color: ${LIGHT_BG};
    color: #020617;
  }
  body {
    background-color: inherit;
    color: inherit;
  }
  html[data-theme-preference="dark"] {
    background-color: ${DARK_BG};
    color: #e2e8f0;
  }
  @media (prefers-color-scheme: dark) {
    html:not([data-theme-preference="light"]) {
      background-color: ${DARK_BG};
      color: #e2e8f0;
    }
  }
`;

// No cookies()/headers() here: reading request data in the root layout makes every route render
// per request, which Firebase's CDN can't cache. The theme is applied before first paint by
// themeInitScript (localStorage, else the system preference); the server always renders "system".
export default async function RootLayout({ children, params }: LayoutProps) {
  const { locale: param } = await params;
  if (!isLocale(param)) notFound();
  const locale = param;
  return (
    <html
      lang={locale}
      className="scroll-smooth"
      data-theme-preference="system"
      suppressHydrationWarning
    >
      <head>
        {/* Preconnect to external origins for faster resource loading */}
        <link rel="preconnect" href="https://api.frankfurter.dev" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.frankfurter.dev" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        
        <style id="swapunits-theme-base" dangerouslySetInnerHTML={{ __html: backgroundStyle }} />
        <script
          id="swapunits-theme-init"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildWebsiteJsonLd(locale)) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildOrganizationJsonLd()) }} />
        <LocalePreload locale={locale} />
      </head>
      <body
        className={cn(
          `${inter.variable} antialiased font-sans`, // Apply Inter font
          "min-h-screen bg-background flex flex-col" // Ensure body takes full height and uses flex column
          )}
      >
        <ThemeProvider>
          <PageLocaleProvider locale={locale}>
            <GoogleAnalytics />
            <Toaster />
            {children}
            <LanguageSuggestion />
          </PageLocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
