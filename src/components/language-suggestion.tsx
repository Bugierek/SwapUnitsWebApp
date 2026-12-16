'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';

import { DEFAULT_LOCALE, LOCALES, LOCALE_INFO, LOCALE_STORAGE_KEY, isEnglishOnlyPath, isLocale, pathInLocale, stripLocale, type Locale } from '@/i18n/config';
import { useLocale } from '@/i18n/locale-provider';
import { rememberLocale } from '@/components/language-switcher';
import { useAnalyticsConsent } from '@/components/analytics-consent';
import { BOTTOM_NOTICE_CLASS, NOTICE_PRIMARY_BUTTON_CLASS } from '@/components/bottom-notice';

const DISMISSED_KEY = 'swapunits-locale-suggestion-dismissed';

/** The language to suggest on an English page: the one picked before, else the browser's own, if the site has it. */
function suggestedLocale(): Locale | null {
  try {
    if (window.localStorage.getItem(DISMISSED_KEY)) return null;
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored) && stored !== DEFAULT_LOCALE) return stored;
  } catch {
    return null;
  }
  const browser = (navigator.languages ?? [navigator.language]).map((tag) => tag.toLowerCase().split('-')[0]);
  const first = browser[0];
  return first && first !== DEFAULT_LOCALE && LOCALES.includes(first as Locale) ? (first as Locale) : null;
}

/**
 * On English pages, a dismissible note offering the same page in the visitor's language (the one
 * picked in the menu before, or the browser's). Never redirects. Fixed at the bottom of the
 * screen, shown after hydration, so it shifts no layout.
 */
export function LanguageSuggestion() {
  const { locale } = useLocale();
  const pathname = usePathname() ?? '/';
  const [suggestion, setSuggestion] = React.useState<Locale | null>(null);
  // The cookie banner sits in the same corner: the suggestion waits until it's answered.
  const { open: consentOpen } = useAnalyticsConsent();

  React.useEffect(() => {
    if (locale !== DEFAULT_LOCALE || isEnglishOnlyPath(stripLocale(pathname))) return;
    setSuggestion(suggestedLocale());
  }, [locale, pathname]);

  if (!suggestion || consentOpen) return null;
  const { suggestion: text, name } = LOCALE_INFO[suggestion];
  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // Storage blocked: hidden for this page view only.
    }
    setSuggestion(null);
  };

  return (
    <div
      lang={suggestion}
      role="region"
      aria-label={name}
      className={`${BOTTOM_NOTICE_CLASS} flex items-center gap-3`}
    >
      <p className="min-w-0 flex-1">{text.text}</p>
      <a
        href={pathInLocale(pathname, suggestion)}
        hrefLang={suggestion}
        onClick={() => rememberLocale(suggestion)}
        className={NOTICE_PRIMARY_BUTTON_CLASS}
      >
        {text.action}
      </a>
      <button
        type="button"
        onClick={dismiss}
        aria-label={text.dismiss}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
