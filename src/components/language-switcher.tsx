'use client';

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
import { LOCALES, LOCALE_INFO } from '@/i18n/config';
import { useLocale, useT } from '@/i18n/locale-provider';

/** The language menu: the choice is stored on this device and applies to every page. */
export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();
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
      <DropdownMenuContent align="end" className="z-[70] min-w-0">
        <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {t('Language')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LOCALES.map((option) => (
          <DropdownMenuItem
            key={option}
            lang={option}
            title={LOCALE_INFO[option].name}
            onSelect={() => setLocale(option)}
            className="flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2 text-xs font-semibold uppercase">
              <LanguageFlag locale={option} />
              <span aria-hidden="true">{option}</span>
              <span className="sr-only">{LOCALE_INFO[option].name}</span>
            </span>
            {option === locale && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
