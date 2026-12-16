import * as React from 'react';
import { localizePath } from '@/i18n/config';
import { useLocale } from '@/i18n/locale-provider';
import { useAppRouter } from '../router';

// Stands in for src/i18n/link.tsx (vite.config.ts aliases it): the same exports, with the app's
// router instead of Next's. Paths stay unprefixed inside the app (the language is a setting, not
// part of the URL); the router adds the prefix when a link opens on the website.

type Href = string | { pathname?: string | null; query?: Record<string, string | number | undefined>; hash?: string };

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: Href;
  prefetch?: boolean | null;
  scroll?: boolean;
  replace?: boolean;
  shallow?: boolean;
  passHref?: boolean;
  legacyBehavior?: boolean;
  locale?: string | false;
};

const hrefToString = (href: Href): string => {
  if (typeof href === 'string') return href;
  const query = href.query
    ? `?${new URLSearchParams(
        Object.entries(href.query)
          .filter(([, value]) => value !== undefined)
          .map(([key, value]) => [key, String(value)]),
      )}`
    : '';
  return `${href.pathname ?? ''}${query}${href.hash ? `#${href.hash}` : ''}`;
};

const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, prefetch: _prefetch, scroll, replace, shallow: _shallow, passHref: _passHref, legacyBehavior: _legacy, locale: _locale, onClick, ...props },
  ref,
) {
  const { navigate } = useAppRouter();
  const target = hrefToString(href);
  return (
    <a
      ref={ref}
      href={target}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || props.target === '_blank') return;
        event.preventDefault();
        navigate(target, { scroll, replace });
      }}
      {...props}
    />
  );
});

export default Link;

/** An internal path in the page's language, for plain <a> elements and copied links. */
export function useLocalizedPath() {
  const { locale } = useLocale();
  return React.useCallback((path: string) => localizePath(path, locale), [locale]);
}

type RouterOptions = { scroll?: boolean };

/** The subset of Next's router the components use: push, replace, prefetch, back. */
export function useLocaleRouter() {
  const { navigate } = useAppRouter();
  return React.useMemo(
    () => ({
      push: (href: string, options?: RouterOptions) => navigate(href, options),
      replace: (href: string, options?: RouterOptions) => navigate(href, { ...options, replace: true }),
      prefetch: (_href: string) => {},
      back: () => window.history.back(),
      forward: () => window.history.forward(),
      refresh: () => {},
    }),
    [navigate],
  );
}
