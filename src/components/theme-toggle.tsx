"use client";

import { Moon, Sun } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useTheme, type ThemePreference } from '@/components/theme-provider';
import { useT } from '@/i18n/hooks';

export function ThemeToggle() {
  const { preference, theme, setPreference } = useTheme();
  const t = useT();
  const Icon = theme === 'dark' ? Moon : Sun;

  const computeNextPreference = (): ThemePreference => {
    if (preference === 'system') {
      return theme === 'dark' ? 'light' : 'dark';
    }
    return preference === 'dark' ? 'light' : 'dark';
  };

  const nextPreference = computeNextPreference();
  const nextLabel = nextPreference === 'dark' ? t('Switch to dark mode') : t('Switch to light mode');

  const handleToggle = () => {
    setPreference(nextPreference);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={nextLabel}
      className="h-9 w-9 rounded-full border border-border/70 bg-background text-foreground transition hover:border-primary/60 hover:bg-primary/10"
      onClick={handleToggle}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">{t('Toggle theme')}</span>
    </Button>
  );
}
