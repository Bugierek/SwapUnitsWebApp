import * as React from 'react';
import { flushSync } from 'react-dom';
import { ArrowLeft, ArrowLeftRight, Calculator, LayoutGrid, RefreshCw, Settings, Star } from 'lucide-react';

import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/toaster';
import type { UnitConverterHandle } from '@/components/unit-converter';
import { LocaleProvider } from '@/i18n/locale-provider';
import type { LocaleBundle } from '@/i18n/locale-bundle';
import { useT } from '@/i18n/hooks';
import { unitData } from '@/lib/unit-data';
import { cn } from '@/lib/utils';
import { useConversionHistory } from '@/hooks/use-conversion-history';
import { useFavorites } from '@/hooks/use-favorites';
import type { ConversionHistoryItem, FavoriteItem, Preset, UnitCategory } from '@/types';

import { RouterProvider, categoryPair, useAppRouter, type Tab } from './router';
import { exitApp, handleBackButton, interceptExternalLinks, listenForConversionLinks, syncSystemBarsWithTheme } from './native';
import { useAppStrings, type AppString } from './strings';
import { ConvertScreen, pairPreset } from './screens/convert';
import { Loading } from './screens/loading';
import { CategoriesScreen } from './screens/categories';
import { CompoundScreen } from './screens/compound';
import { CalculatorsScreen } from './screens/calculators';
import { CalculatorScreen } from './screens/calculator';
import { SavedScreen } from './screens/saved';
import { SettingsScreen } from './screens/settings';
import { useWidgetSync } from './widget-sync';

const ReferenceScreen = React.lazy(() => import('./screens/reference'));

export function App({ initialBundle }: { initialBundle: LocaleBundle | null }) {
  return (
    <ThemeProvider>
      <LocaleProvider initialBundle={initialBundle}>
        <RouterProvider>
          <Toaster />
          <Shell />
        </RouterProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

const TABS: Array<{ tab: Tab; path: string; label: AppString; Icon: typeof Star }> = [
  { tab: 'convert', path: '/', label: 'Convert', Icon: ArrowLeftRight },
  { tab: 'categories', path: '/categories', label: 'Categories', Icon: LayoutGrid },
  { tab: 'calculators', path: '/calculators', label: 'Calculators', Icon: Calculator },
  { tab: 'saved', path: '/saved', label: 'Saved', Icon: Star },
];

const MAX_FAVORITES = 5;

const HEADER_BUTTON_CLASS =
  'flex h-10 w-10 items-center justify-center rounded-full border border-border/60 bg-[hsl(var(--card))]/90 text-foreground transition active:bg-[hsl(var(--card))] dark:bg-[hsl(var(--card))]/70';

function Shell() {
  const { route, navigate } = useAppRouter();
  // A screen below a tab (a calculator, the compound converter, a reference page) names its parent.
  const parent = 'parent' in route ? route.parent : undefined;
  const s = useAppStrings();
  const t = useT();
  const converterRef = React.useRef<UnitConverterHandle>(null);
  const { history, clearHistory, isLoading: isLoadingHistory } = useConversionHistory();
  const { favorites, addFavorite, removeFavorite, clearAllFavorites, isLoadingFavorites } = useFavorites();

  React.useEffect(() => interceptExternalLinks((href) => navigate(href)), [navigate]);
  // Back (the header's arrow and Android's button) goes through history, so the converter opened
  // from Categories goes back to the list. WebView doesn't count entries pushed without a user
  // gesture, so when history doesn't move (or the screen was opened directly) it goes up instead:
  // to the screen's parent, any other tab to the converter, and from the converter out of the app.
  const goBack = React.useCallback(() => {
    const before = window.location.href;
    window.history.back();
    window.setTimeout(() => {
      if (window.location.href !== before) return;
      if (window.location.pathname === '/') exitApp();
      else navigate(parent ?? '/', { replace: true });
    }, 300);
  }, [navigate, parent]);
  React.useEffect(() => handleBackButton(goBack), [goBack]);
  React.useEffect(() => syncSystemBarsWithTheme(), []);
  useWidgetSync(favorites, !isLoadingFavorites);

  const toggleFavorite = React.useCallback(
    (favorite: Omit<FavoriteItem, 'id'>) => {
      const existing = favorites.find(
        (item) => item.category === favorite.category && item.fromUnit === favorite.fromUnit && item.toUnit === favorite.toUnit,
      );
      if (existing) removeFavorite(existing.id);
      else addFavorite(favorite);
    },
    [favorites, addFavorite, removeFavorite],
  );

  // History and favorites open in the converter, which stays mounted under the other tabs.
  const openHistoryItem = React.useCallback(
    (item: ConversionHistoryItem) => {
      navigate('/');
      converterRef.current?.applyHistorySelect(item);
    },
    [navigate],
  );
  const openPreset = React.useCallback(
    (preset: Preset | FavoriteItem) => {
      navigate('/');
      converterRef.current?.handlePresetSelect(preset);
    },
    [navigate],
  );

  // A row of the home screen widget opens its pair in the converter. flushSync renders it as a tap
  // would: from a native event the converter's category effect would otherwise reset the units
  // to the category's default pair after the preset set them.
  React.useEffect(
    () =>
      listenForConversionLinks(({ category, fromUnit, toUnit }) => {
        if (!(category in unitData)) return;
        const name = unitData[category as UnitCategory].name;
        flushSync(() => openPreset({ category: category as UnitCategory, fromUnit, toUnit, name }));
      }),
    [openPreset],
  );

  const resetConverter = () => {
    navigate('/');
    converterRef.current?.applyHistorySelect({
      id: 'reset',
      category: 'Mass',
      fromUnit: 'kg',
      toUnit: 'g',
      fromValue: 1,
      toValue: 1000,
      timestamp: Date.now(),
    });
  };


  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(79,70,229,0.12),transparent_55%),_radial-gradient(ellipse_at_bottom,_rgba(14,165,233,0.08),transparent_60%)]" />

      <header
        className="app-chrome sticky top-0 z-[60] border-b border-border/50 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/75"
        style={{ paddingTop: 'var(--app-inset-top)' }}
      >
        <div className="relative flex h-14 items-center justify-between gap-2 px-3">
          <div className="flex w-10 items-center">
            {parent && (
              <button
                type="button"
                onClick={goBack}
                aria-label={s('Back')}
                className={HEADER_BUTTON_CLASS}
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* The website's logo on every screen: lucide's refresh icon in the primary blue and the spaced-out name. */}
          <a
            href="/"
            onClick={(event) => {
              event.preventDefault();
              resetConverter();
            }}
            className="group absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 text-sm font-semibold uppercase tracking-[0.3em] text-foreground"
            aria-label={t('SwapUnits – reset the converter')}
          >
            <RefreshCw className="h-5 w-5 text-primary transition-transform duration-300 group-active:rotate-180" aria-hidden="true" />
            <span className="font-semibold">SwapUnits</span>
          </a>

          {/* Settings (theme, language, the home screen widget) are opened rarely, so from here rather than a tab. */}
          <div className="flex w-10 items-center justify-end">
            {route.tab !== 'settings' && (
              <a
                href="/settings"
                onClick={(event) => {
                  event.preventDefault();
                  navigate('/settings');
                }}
                aria-label={s('Settings')}
                className={HEADER_BUTTON_CLASS}
              >
                <Settings className="h-5 w-5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </header>

      <main
        className="flex-1"
        style={{ paddingBottom: 'calc(var(--app-tabbar-height) + var(--app-inset-bottom) + 1rem)' }}
      >
        {/* The converter keeps its state (typed value, units, rates) while other tabs are open. */}
        <div hidden={route.tab !== 'convert' || Boolean(parent)}>
          <ConvertScreen
            converterRef={converterRef}
            pair={'pair' in route ? route.pair : undefined}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            disableAddFavoriteButton={favorites.length >= MAX_FAVORITES}
          />
        </div>
        {'compound' in route && <CompoundScreen />}
        {'reference' in route && (
          <React.Suspense fallback={<Loading />}>
            <ReferenceScreen page={route.reference} />
          </React.Suspense>
        )}
        {route.tab === 'categories' && <CategoriesScreen onOpenCategory={(category) => openPreset(pairPreset(categoryPair(category)))} />}
        {route.tab === 'calculators' && !('calculator' in route) && <CalculatorsScreen />}
        {'calculator' in route && <CalculatorScreen slug={route.calculator} country={route.country} />}
        {route.tab === 'saved' && (
          <SavedScreen
            history={history}
            isLoadingHistory={isLoadingHistory}
            onHistorySelect={openHistoryItem}
            onClearHistory={clearHistory}
            favorites={favorites}
            isLoadingFavorites={isLoadingFavorites}
            onFavoriteSelect={openPreset}
            onRemoveFavorite={removeFavorite}
            onClearAllFavorites={clearAllFavorites}
          />
        )}
        {route.tab === 'settings' && <SettingsScreen />}
      </main>

      <nav
        className="app-chrome fixed inset-x-0 bottom-0 z-[60] border-t border-border/50 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/80"
        style={{ paddingBottom: 'var(--app-inset-bottom)' }}
        aria-label="SwapUnits"
      >
        <ul className="mx-auto grid h-[var(--app-tabbar-height)] max-w-xl grid-cols-4">
          {TABS.map(({ tab, path, label, Icon }) => {
            const active = route.tab === tab;
            return (
              <li key={tab}>
                <a
                  href={path}
                  onClick={(event) => {
                    event.preventDefault();
                    // A second tap on the current tab goes to its top screen (out of a calculator).
                    navigate(path, { replace: active });
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition',
                    active ? 'text-primary' : 'text-muted-foreground active:text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-7 w-14 items-center justify-center rounded-full transition',
                      active && 'bg-primary/10',
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {s(label)}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
