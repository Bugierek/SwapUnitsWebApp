"use client";

import * as React from 'react';
import Link from '@/i18n/link';
import { format, type Locale } from 'date-fns';
import {
  Menu,
  RefreshCw,
  List,
  History as HistoryIcon,
  Copy,
  Star,
  X,
  ArrowLeftRight,
} from 'lucide-react';

import type { ConversionHistoryItem, FavoriteItem, Preset } from '@/types';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BookmarkButton } from '@/components/bookmark-button';
import { UnitIcon } from '@/components/unit-icon';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageSwitcher } from '@/components/language-switcher';
import { ResponsiveFavoriteLabel } from '@/components/responsive-favorite-label';
import { useToast } from '@/hooks/use-toast';
import { useLocale, useNames, useNumbers, useT } from '@/i18n/hooks';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

type SiteTopbarProps = {
  handleLogoClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  history?: ConversionHistoryItem[];
  isLoadingHistory?: boolean;
  onHistorySelect?: (item: ConversionHistoryItem) => void;
  clearHistory?: () => void;
  onCopyHistoryItem?: (item: ConversionHistoryItem) => void;
  favorites?: FavoriteItem[];
  isLoadingFavorites?: boolean;
  onFavoriteSelect?: (favorite: FavoriteItem) => void;
  onRemoveFavorite?: (id: string) => void;
  onClearAllFavorites?: () => void;
  presets?: (Preset | FavoriteItem)[];
  onPresetSelect?: (preset: Preset | FavoriteItem) => void;
};

// Constructs the date from local-timezone components (not a UTC anchor) so the calendar date
// ('YYYY-MM-DD') never shifts when formatted, regardless of the viewer's timezone.
const getHistoryFxDate = (item: ConversionHistoryItem, dateLocale: Locale | undefined): string | null => {
  if (item.meta?.kind !== 'currency-fx-date') return null;
  const [year, month, day] = item.meta.fxDateKey.split('-').map(Number);
  return format(new Date(year, month - 1, day), 'MMM d, yyyy', { locale: dateLocale });
};

export function SiteTopbar({
  handleLogoClick,
  history = [],
  isLoadingHistory = false,
  onHistorySelect,
  clearHistory,
  onCopyHistoryItem,
  favorites = [],
  isLoadingFavorites = false,
  onFavoriteSelect,
  onRemoveFavorite,
  onClearAllFavorites,
  presets = [],
  onPresetSelect,
}: SiteTopbarProps) {
  const { toast } = useToast();
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const { bundle } = useLocale();
  const dateLocale = bundle?.dateLocale;
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const [isHistoryConfirmOpen, setIsHistoryConfirmOpen] = React.useState(false);
  const [isFavoritesConfirmOpen, setIsFavoritesConfirmOpen] = React.useState(false);
  const LABEL_CHAR_LIMIT = 36;
  const touchStartXRef = React.useRef<number | null>(null);
  const SWIPE_THRESHOLD = 50;

  const handleConfirmClearHistory = React.useCallback(() => {
    clearHistory?.();
    setIsHistoryConfirmOpen(false);
    setIsSheetOpen(false);
    toast({
      title: t('History cleared'),
      description: t('Your recent conversions were removed.'),
      variant: 'success',
      duration: 3000,
    });
  }, [clearHistory, toast, t]);

  const handleConfirmClearFavorites = React.useCallback(() => {
    onClearAllFavorites?.();
    setIsFavoritesConfirmOpen(false);
    setIsSheetOpen(false);
    toast({
      title: t('Favorites cleared'),
      description: t('Your saved favorites were removed.'),
      variant: 'success',
      duration: 3000,
    });
  }, [onClearAllFavorites, toast, t]);

  const getFavoriteLabels = React.useCallback((fav: FavoriteItem) => {
    // The saved name is English ("Kilogram to Pound"); another language names the pair itself.
    const trimmed = names.pair(fav.category, fav.fromUnit, fav.toUnit, fav.name?.trim() ?? '');
    const full = trimmed.length > 0 ? trimmed : `${fav.fromUnit} → ${fav.toUnit}`;
    const compact = `${fav.fromUnit} → ${fav.toUnit}`;
    return { full, compact };
  }, [names]);

  const formatPresetLabel = React.useCallback(
    (preset: Preset) => {
      const trimmed = names.pair(preset.category, preset.fromUnit, preset.toUnit, preset.name?.trim() ?? '');
      if (trimmed.length > 0 && trimmed.length <= LABEL_CHAR_LIMIT) {
        return trimmed;
      }
      return `${preset.fromUnit} → ${preset.toUnit}`;
    },
    [names],
  );

  // Language, theme and bookmark: in the bar from sm, in the navigation sheet's settings row on phones.
  const settingsControls = (
    <>
      <LanguageSwitcher />
      <ThemeToggle />
      <BookmarkButton />
    </>
  );

  return (
    <header className="sticky top-0 z-[60] border-b border-border/50 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="relative mx-auto flex w-full max-w-[1480px] items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-10">
        <div className="flex items-center gap-2">
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={isSheetOpen ? t('Close navigation') : t('Open navigation')}
                className="xl:hidden rounded-full border border-border/60 bg-[hsl(var(--card))]/90 text-foreground transition hover:bg-[hsl(var(--card))] dark:bg-[hsl(var(--card))]/70 dark:hover:bg-[hsl(var(--card))]/90"
                onClick={() => setIsSheetOpen((prev) => !prev)}
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="flex w-full max-w-[360px] flex-col border-r border-border/60 bg-background/95 p-0 sm:max-w-[400px]"
              onInteractOutside={() => setIsSheetOpen(false)}
              onEscapeKeyDown={() => setIsSheetOpen(false)}
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const startX = touchStartXRef.current;
                const endX = e.changedTouches[0]?.clientX ?? null;
                if (startX !== null && endX !== null) {
                  const deltaX = endX - startX;
                  if (deltaX <= -SWIPE_THRESHOLD) {
                    setIsSheetOpen(false);
                  }
                }
                touchStartXRef.current = null;
              }}
            >
              <ScrollArea className="min-h-0 flex-1">
                <SheetHeader className="border-b border-border/60 px-5 py-4">
                  <SheetTitle className="flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    <List className="h-4 w-4" aria-hidden="true" />
                    {t('Quick Access')}
                  </SheetTitle>
                </SheetHeader>

                <div className="space-y-6 px-5 pb-24 pt-5 text-sm">
                  <section className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-semibold text-foreground">
                        <HistoryIcon className="h-5 w-5 text-primary" aria-hidden="true" />
                        {t('Recent history')}
                      </span>
                      {history.length > 0 && clearHistory && (
                        <AlertDialog open={isHistoryConfirmOpen} onOpenChange={setIsHistoryConfirmOpen}>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={t('Clear history')}
                              className="h-8 px-3 text-xs font-semibold"
                            >
                              {t('Clear')}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{t('Clear conversion history?')}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {t('This will remove all saved conversions from your device. This action cannot be undone.')}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
                              <AlertDialogAction onClick={handleConfirmClearHistory}>{t('Yes, clear')}</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                    {isLoadingHistory ? (
                      <p className="text-muted-foreground">{t('Loading history…')}</p>
                    ) : history.length === 0 ? (
                      <p className="text-muted-foreground">{t('Copy a result to store it here.')}</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {history.map((item) => {
                          const isSiPrefix = item.meta?.kind === 'si-prefix';
                          const categoryLabel =
                            isSiPrefix || item.category === 'SI Prefixes'
                              ? t('SI prefix scaling')
                              : names.category(item.category);
                          const fxDate = getHistoryFxDate(item, dateLocale);
                          const fxDateLabel = fxDate ? t('FX rate: {date}', { date: fxDate }) : null;
                          return (
                          <li
                            key={item.id}
                            className="group/history-item flex items-start gap-2 rounded-lg px-1 py-1 transition-colors"
                          >
                            <SheetClose asChild>
                              <Button
                                variant="ghost"
                                className="flex h-auto min-w-0 flex-1 items-start gap-3 rounded-lg px-2 py-1.5 text-left text-sm font-semibold text-foreground transition group-hover/history-item:bg-primary/10 focus:outline-none focus-visible:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40"
                                onClick={() => onHistorySelect?.(item)}
                              >
                                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center text-primary">
                                  {isSiPrefix ? (
                                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                                  ) : (
                                    <UnitIcon category={item.category} className="h-4 w-4" aria-hidden="true" />
                                  )}
                                </span>
                                <span className="min-w-0 flex-1 space-y-1 whitespace-normal break-words">
                                  <span className="block text-sm font-semibold leading-snug text-foreground">
                                    {numbers.count(item.fromValue)} {item.fromUnit} → {numbers.count(item.toValue)} {item.toUnit}
                                  </span>
                                  <span className="block text-xs leading-tight text-muted-foreground">
                                    {categoryLabel} · {format(new Date(item.timestamp), 'MMM d, p', { locale: dateLocale })}
                                  </span>
                                  {fxDateLabel && (
                                    <span className="block text-xs leading-tight text-muted-foreground">
                                      {fxDateLabel}
                                    </span>
                                  )}
                                </span>
                              </Button>
                            </SheetClose>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 shrink-0 self-start rounded-full text-primary opacity-100 transition md:opacity-0 md:group-hover/history-item:opacity-100 md:group-focus-within/history-item:opacity-100 hover:bg-primary/10 focus-visible:bg-primary/10 focus-visible:text-primary focus-visible:ring-2 focus-visible:ring-primary/30"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCopyHistoryItem?.(item);
                              }}
                              aria-label={t('Copy result {value} {fromUnit} to {toUnit}', { value: item.fromValue, fromUnit: item.fromUnit, toUnit: item.toUnit })}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                          </li>
                        );})}
                      </ul>
                    )}
                  </section>

                  <section className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 font-semibold text-foreground">
                        <Star className="h-5 w-5 text-amber-500" aria-hidden="true" />
                        {t('Favorites')}
                      </span>
                      {favorites.length > 0 && onClearAllFavorites && (
                        <AlertDialog open={isFavoritesConfirmOpen} onOpenChange={setIsFavoritesConfirmOpen}>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={t('Clear favorites')}
                              className="h-8 px-3 text-xs font-semibold"
                            >
                              {t('Clear')}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{t('Clear favorites?')}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {t('This will remove all saved conversions from your favorites list. This action cannot be undone.')}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{t('Cancel')}</AlertDialogCancel>
                              <AlertDialogAction onClick={handleConfirmClearFavorites}>{t('Yes, clear')}</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                    {isLoadingFavorites ? (
                      <p className="text-muted-foreground">{t('Loading favorites…')}</p>
                    ) : favorites.length === 0 ? (
                      <p className="text-muted-foreground">{t('Save a conversion to reuse it quickly.')}</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {favorites.map((fav) => {
                          const labels = getFavoriteLabels(fav);
                          return (
                          <li
                            key={fav.id}
                            className="group/fav-item flex items-center gap-2 rounded-lg px-1 py-1 transition-colors"
                          >
                            <SheetClose asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm font-semibold text-foreground transition hover:bg-primary/10 group-hover/fav-item:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40"
                                onClick={() => onFavoriteSelect?.(fav)}
                                aria-label={t('Select favorite: {label}', { label: labels.full })}
                                title={labels.full}
                              >
                                <span className="flex h-7 w-7 items-center justify-center text-primary">
                                  <UnitIcon category={fav.category} className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <ResponsiveFavoriteLabel
                                    fullLabel={labels.full}
                                    compactLabel={labels.compact}
                                  />
                                </span>
                              </Button>
                            </SheetClose>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 shrink-0 rounded-full text-muted-foreground opacity-100 visible transition md:opacity-0 md:invisible md:group-hover/fav-item:visible md:group-hover/fav-item:opacity-100 md:group-focus-within/fav-item:visible md:group-focus-within/fav-item:opacity-100 hover:bg-destructive hover:text-white focus-visible:bg-destructive focus-visible:text-white focus-visible:ring-2 focus-visible:ring-destructive/30"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveFavorite?.(fav.id);
                              }}
                              aria-label={t('Remove favorite {label}', { label: labels.full })}
                              title={t('Remove {label}', { label: labels.full })}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </li>
                        );})}
                      </ul>
                    )}
                  </section>

                  <section className="space-y-2">
                    <span className="flex items-center gap-2 font-semibold text-foreground">
                      <List className="h-5 w-5 text-primary" aria-hidden="true" />
                      {t('Common conversions')}
                    </span>
                    {presets.length === 0 ? (
                      <p className="text-muted-foreground">{t('No suggestions at the moment.')}</p>
                    ) : (
                      <ul className="space-y-1.5 pb-10">
                        {presets.map((preset, index) => {
                          const displayLabel = formatPresetLabel(preset);
                          return (
                          <li key={`${preset.category}-${preset.name}-${index}`}>
                            <SheetClose asChild>
                              <Button
                                variant="ghost"
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-semibold text-foreground transition hover:bg-primary/10"
                                onClick={() => onPresetSelect?.(preset)}
                              >
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                                  <UnitIcon category={preset.category} className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                                <span className="flex-1 whitespace-nowrap overflow-hidden text-ellipsis font-semibold text-foreground">
                                  {displayLabel}
                                </span>
                              </Button>
                            </SheetClose>
                          </li>
                        );})}
                      </ul>
                    )}
                  </section>
                </div>
              </ScrollArea>
              {/* On phones the top bar has no room for these, so they sit here, under the lists that matter more. */}
              <div className="flex items-center justify-between gap-3 border-t border-border/60 px-5 py-3 sm:hidden">
                <span className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  {t('Settings')}
                </span>
                <div className="flex items-center gap-2">{settingsControls}</div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Right of the centered logo: the tagline only on wide screens. At 1536 px it clears the logo only if
            its translation is no longer than Polish's (41 characters); keep new languages' wording that short. */}
        <div className="hidden items-center gap-3 sm:flex">
          <div className="hidden text-right 2xl:block">
            <p className="text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">{t('Built for accuracy')}</p>
            <p className="text-sm font-medium text-foreground">{t('History & favorites stay local')}</p>
          </div>
          {settingsControls}
        </div>

        <Link
          href="/"
          onClick={handleLogoClick}
          className="group absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 text-sm font-semibold uppercase tracking-[0.3em] text-foreground"
          aria-label={t('SwapUnits – reset the converter')}
        >
          <RefreshCw className="h-5 w-5 text-primary transition-transform duration-300 group-hover:rotate-180" aria-hidden="true" />
          <span className="font-semibold">SwapUnits</span>
        </Link>
      </div>
    </header>
  );
}
