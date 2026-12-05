'use client';

import { usePathname } from 'next/navigation';
import { Check, Languages } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LanguageFlag } from '@/components/language-flag';
import { DEFAULT_LOCALE, LOCALES, LOCALE_INFO, LOCALE_STORAGE_KEY, pathInLocale, type Locale } from '@/i18n/config';
import { useLocale, useT } from '@/i18n/locale-provider';

/** Remembers the language picked (a preference only: the suggestion banner reads it; nothing redirects). */
export function rememberLocale(locale: Locale) {
  try {
    if (locale === DEFAULT_LOCALE) window.localStorage.removeItem(LOCALE_STORAGE_KEY);
    else window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Storage blocked: the link still works.
  }
}

/** The language menu: links to this page in each language. */
export function LanguageSwitcher() {
  const { locale } = useLocale();
  const pathname = usePathname() ?? '/';
  const t = useT();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-9 gap-1.5 rounded-full border border-border/70 bg-background px-3 text-xs font-semibold uppercase text-foreground transition hover:border-primary/60 hover:bg-primary/10"
          aria-label={t('Language: {language}', { language: LOCALE_INFO[locale].name })}
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          {locale}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[80] min-w-0">
        <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {t('Language')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LOCALES.map((option) => (
          <DropdownMenuItem key={option} asChild className="flex items-center justify-between gap-3">
            <a
              href={pathInLocale(pathname, option)}
              hrefLang={option}
              lang={option}
              title={LOCALE_INFO[option].name}
              aria-current={option === locale ? 'true' : undefined}
              onClick={() => rememberLocale(option)}
            >
              <span className="flex items-center gap-2 text-xs font-semibold uppercase">
                <LanguageFlag locale={option} />
                <span aria-hidden="true">{option}</span>
                <span className="sr-only">{LOCALE_INFO[option].name}</span>
              </span>
              {option === locale && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
