'use client';

// next/link and useRouter in the page's language: an internal path such as /units becomes
// /pl/units on a Polish page (localizePath in config.ts). Use these instead of next/link and
// next/navigation's useRouter for every link inside the site; English-only paths (the widget,
// API routes, files) and external links pass through unchanged.

import * as React from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { localizePath, type Locale } from '@/i18n/config';
import { useLocale } from '@/i18n/locale-provider';

type NextLinkProps = React.ComponentProps<typeof NextLink>;

const localizeHref = (href: NextLinkProps['href'], locale: Locale): NextLinkProps['href'] => {
  if (typeof href === 'string') return localizePath(href, locale);
  if (href.pathname) return { ...href, pathname: localizePath(href.pathname, locale) };
  return href;
};

const Link = React.forwardRef<HTMLAnchorElement, NextLinkProps>(function Link({ href, ...props }, ref) {
  const { locale } = useLocale();
  return <NextLink ref={ref} href={localizeHref(href, locale)} {...props} />;
});

export default Link;

/** An internal path in the page's language, for plain <a> elements and copied links. */
export function useLocalizedPath() {
  const { locale } = useLocale();
  return React.useCallback((path: string) => localizePath(path, locale), [locale]);
}

/** next/navigation's router with push, replace and prefetch in the page's language. */
export function useLocaleRouter(): ReturnType<typeof useRouter> {
  const router = useRouter();
  const { locale } = useLocale();
  return React.useMemo(
    () => ({
      ...router,
      push: (href, options) => router.push(localizePath(href, locale), options),
      replace: (href, options) => router.replace(localizePath(href, locale), options),
      prefetch: (href, options) => router.prefetch(localizePath(href, locale), options),
    }),
    [router, locale],
  );
}
