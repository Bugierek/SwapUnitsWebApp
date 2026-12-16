import * as React from 'react';
import { ArrowUpRight, Check, LayoutGrid, Monitor, Moon, Plus, RefreshCw, ShieldCheck, Sun } from 'lucide-react';

import { LanguageFlag } from '@/components/language-flag';
import { useTheme, type ThemePreference } from '@/components/theme-provider';
import { LOCALES, LOCALE_INFO, LOCALE_STORAGE_KEY, type Locale } from '@/i18n/config';
import { useLocale } from '@/i18n/hooks';
import { cn } from '@/lib/utils';

import { isNativeApp, openExternal } from '../native';
import { SITE_URL, useAppRouter } from '../router';
import { useAppStrings, type AppString } from '../strings';
import { SwapUnitsWidget } from '../widget-sync';
import { CARD_CLASS } from './styles';

const THEMES: Array<{ value: ThemePreference; label: AppString; Icon: typeof Sun }> = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

const OPTION_CLASS =
  'flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm font-medium transition active:bg-primary/5';

export function SettingsScreen() {
  const s = useAppStrings();
  const { preference, setPreference } = useTheme();
  const { locale, setLocale } = useLocale();
  const { openWebsite } = useAppRouter();

  const chooseLocale = (next: Locale) => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Not saved; the choice still applies until the app closes.
    }
    setLocale(next);
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-2 pt-4 sm:px-3">
      <h1 className="px-2 text-2xl font-semibold tracking-tight text-foreground">{s('Settings')}</h1>

      <section className={CARD_CLASS} aria-labelledby="settings-theme">
        <h2 id="settings-theme" className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {s('Theme')}
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map(({ value, label, Icon }) => {
            const active = preference === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setPreference(value)}
                aria-pressed={active}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition',
                  active ? 'border-primary/60 bg-primary/10 text-primary' : 'border-border/60 bg-background/80 text-foreground',
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {s(label)}
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD_CLASS} aria-labelledby="settings-language">
        <h2 id="settings-language" className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {s('Language')}
        </h2>
        <ul className="space-y-2">
          {LOCALES.map((item) => {
            const active = locale === item;
            return (
              <li key={item}>
                <button
                  type="button"
                  lang={item}
                  onClick={() => chooseLocale(item)}
                  aria-pressed={active}
                  className={cn(OPTION_CLASS, active ? 'border-primary/60 bg-primary/10' : 'border-border/60 bg-background/80')}
                >
                  <LanguageFlag locale={item} className="h-4 w-6 shrink-0 rounded-sm" />
                  <span className="flex-1 text-foreground">{LOCALE_INFO[item].name}</span>
                  {active && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {isNativeApp && <WidgetSection />}

      <section className={CARD_CLASS} aria-labelledby="settings-about">
        <h2 id="settings-about" className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {s('About')}
        </h2>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <RefreshCw className="h-5 w-5 text-primary" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-foreground">SwapUnits</p>
            <p className="text-xs text-muted-foreground">
              {s('Version')} {__APP_VERSION__}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          {s('Units and calculators work offline. Exchange rates and bitcoin prices need a connection.')}
        </p>
        <button
          type="button"
          onClick={() => openWebsite('/')}
          className={cn(OPTION_CLASS, 'mt-4 justify-between border-border/60 bg-background/80 text-foreground')}
        >
          {s('Open swapunits.com')}
          <ArrowUpRight className="h-4 w-4 text-primary" aria-hidden="true" />
        </button>
        {/* Google Play requires the privacy policy to be reachable inside the app. English only, like the page. */}
        <button
          type="button"
          onClick={() => openExternal(`${SITE_URL}/privacy-android.html`)}
          className={cn(OPTION_CLASS, 'mt-2 justify-between border-border/60 bg-background/80 text-foreground')}
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            {s('Privacy policy')}
          </span>
          <ArrowUpRight className="h-4 w-4 text-primary" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}

/** The home screen widget: add it (the launcher asks to confirm) or how to add it by hand. */
function WidgetSection() {
  const s = useAppStrings();
  const [status, setStatus] = React.useState<{ placed: number; canPin: boolean } | null>(null);

  const refresh = React.useCallback(() => {
    void SwapUnitsWidget.status().then(setStatus).catch(() => setStatus({ placed: 0, canPin: false }));
  }, []);

  React.useEffect(() => {
    refresh();
    // The launcher's confirmation happens outside the app; check again when the app is back.
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  return (
    <section className={CARD_CLASS} aria-labelledby="settings-widget">
      <h2 id="settings-widget" className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {s('Home screen widget')}
      </h2>
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
          <LayoutGrid className="h-5 w-5 text-primary" aria-hidden="true" />
        </span>
        <p className="text-sm text-muted-foreground">
          {s('Your favorites at a glance, with live exchange rates. Tap a row to open it here.')}
        </p>
      </div>
      {status && status.placed > 0 ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-foreground">
          <Check className="h-4 w-4 text-primary" aria-hidden="true" />
          {s('On your home screen')}
        </p>
      ) : status?.canPin ? (
        <button
          type="button"
          onClick={() => void SwapUnitsWidget.pin().catch(() => {})}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-3 text-sm font-semibold text-primary-foreground transition active:opacity-90"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {s('Add to home screen')}
        </button>
      ) : status ? (
        <p className="mt-4 text-sm text-muted-foreground">{s('Touch and hold the home screen, tap Widgets, then SwapUnits.')}</p>
      ) : null}
    </section>
  );
}
