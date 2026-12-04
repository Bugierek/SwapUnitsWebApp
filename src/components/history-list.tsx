
import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { ConversionHistoryItem } from '@/types';
import { History as HistoryIconLucide, Copy, ArrowLeftRight } from 'lucide-react';
import { UnitIcon } from './unit-icon';
import { cn } from "@/lib/utils";
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, type Locale } from 'date-fns';
import { useToast } from '@/hooks/use-toast'; 
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Progress } from '@/components/ui/progress'; // Import Progress component
import { copyTextToClipboard } from '@/lib/copy-to-clipboard';
import { useLocale, useNames, useNumbers, useT } from '@/i18n/hooks';

interface HistoryListProps {
    items: ConversionHistoryItem[];
    onHistorySelect: (item: ConversionHistoryItem) => void;
    onClearHistory?: () => void;
    className?: string;
    isLoading?: boolean; // Added isLoading prop
}

const formatHistoryNumber = (num: number, numberLocale?: string): string => {
  if (!isFinite(num)) return '-';
  const absNum = Math.abs(num);

  // fall back to scientific for extremes
  if (absNum > 1e7 || (absNum !== 0 && absNum < 1e-7)) {
    const exp = num.toExponential(4).replace('e', 'E');
    const match = exp.match(/^(-?\d(?:\.\d*)?)(0*)(E[+-]\d+)$/);
    if (match) {
      let coeff = match[1];
      const exponent = match[3];
      if (coeff.includes('.')) {
        coeff = coeff.replace(/0+$/, '');
        coeff = coeff.replace(/\.$/, '');
      }
      return coeff + exponent;
    }
    return exp;
  }

  const maxFractionDigits = absNum >= 1 ? 4 : 6;
  const formatted = num.toLocaleString(numberLocale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  });
  return formatted;
};

// Constructs the date from local-timezone components (not a UTC anchor) so the calendar date
// ('YYYY-MM-DD') never shifts when formatted, regardless of the viewer's timezone.
const getHistoryFxDate = (item: ConversionHistoryItem, dateLocale: Locale | undefined): string | null => {
  if (item.meta?.kind !== 'currency-fx-date') return null;
  const [year, month, day] = item.meta.fxDateKey.split('-').map(Number);
  return format(new Date(year, month - 1, day), 'MMM d, yyyy', { locale: dateLocale });
};

export const HistoryList = React.memo(function HistoryListComponent({ items, onHistorySelect, onClearHistory, className, isLoading }: HistoryListProps) {
    const { toast } = useToast(); 
    const t = useT();
    const names = useNames();
    const numbers = useNumbers();
    const { locale, bundle } = useLocale();
    const dateLocale = bundle?.dateLocale;
    // English keeps the browser's own number format; other languages format in English and convert.
    const displayNumber = React.useCallback(
      (value: number) =>
        locale === 'en' ? formatHistoryNumber(value) : numbers.text(formatHistoryNumber(value, 'en-US')),
      [locale, numbers],
    );
    const [isClearDialogOpen, setIsClearDialogOpen] = React.useState(false);
    const [highlightId, setHighlightId] = React.useState<string | null>(null);
    const prevIdsRef = React.useRef<Set<string>>(new Set(items.map((i) => i.id)));

    // Highlight newly added history entries (e.g., after copy in main app)
    React.useEffect(() => {
      const prev = prevIdsRef.current;
      const next = new Set(items.map((i) => i.id));
      let newId: string | null = null;
      for (const id of next) {
        if (!prev.has(id)) {
          newId = id;
          break;
        }
      }
      prevIdsRef.current = next;
      if (newId) {
        setHighlightId(newId);
        const timer = setTimeout(() => setHighlightId(null), 750);
        return () => clearTimeout(timer);
      }
    }, [items]);

    const handleCopyHistoryItem = React.useCallback(async (item: ConversionHistoryItem) => {
        const textToCopy = `${formatHistoryNumber(item.fromValue)} ${item.fromUnit} → ${formatHistoryNumber(item.toValue)} ${item.toUnit}`;
        if (!textToCopy) return;

        const copied = await copyTextToClipboard(textToCopy);
        if (copied) {
            toast({
                title: t("Copied!"),
                description: t('Conversion "{text}" copied to clipboard.', { text: textToCopy }),
                variant: "confirmation",
                duration: 1500,
            });
        } else {
            toast({
                title: t("Copy Failed"),
                description: t("Clipboard access is blocked. Please copy the text manually."),
                variant: "destructive",
            });
        }
    }, [toast, t]);

    return (
    <Card className={cn("group flex w-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/90 shadow-md backdrop-blur-sm max-h-[520px] xl:max-h-[calc(100vh-240px)] h-auto", className)} aria-label={t('Conversion History')}>
            <CardHeader className="flex-shrink-0 border-b border-border/60 px-[0.9rem] py-[0.6rem]">
                <div className="flex items-center justify-between gap-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <span className="flex h-7 w-7 items-center justify-center text-primary">
                            <HistoryIconLucide className="h-4 w-4" aria-hidden="true" />
                        </span>
                        {t('Recent conversions')}
                    </CardTitle>
                    {onClearHistory && items.length > 0 && !isLoading && (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setIsClearDialogOpen(true)}
                                aria-label={t('Clear history')}
                                className="h-8 rounded-full border-border/60 bg-transparent px-3 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-muted-foreground opacity-0 transition hover:border-primary/50 hover:text-primary hover:bg-[hsl(var(--control-background))] group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100"
                            >
                                {t('Clear all')}
                            </Button>

                            <AlertDialog open={isClearDialogOpen} onOpenChange={setIsClearDialogOpen}>
                              <AlertDialogContent className="rounded-2xl border border-border/60 bg-card shadow-xl">
                                <AlertDialogHeader>
                                  <AlertDialogTitle>{t('Clear conversion history?')}</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    {t('This will permanently remove all saved conversions from your local history. This cannot be undone.')}
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                                  <AlertDialogCancel className="rounded-lg border-border/60 bg-[hsl(var(--control-background))]">
                                    {t('Cancel')}
                                  </AlertDialogCancel>
                                  <AlertDialogAction
                                    className="rounded-lg"
                                      onClick={() => {
                                        onClearHistory?.();
                                        setIsClearDialogOpen(false);
                                        toast({
                                          title: t('History cleared'),
                                          description: t('Your recent conversions were removed.'),
                                          variant: 'success',
                                          duration: 3000,
                                        });
                                      }}
                                    >
                                      {t('Yes, clear')}
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                        </>
                    )}
                </div>
            </CardHeader>
            <CardContent className="flex-grow px-[0.9rem] pb-[0.9rem] pt-[0.75rem]">
                {isLoading ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-[0.9rem] py-[1.125rem] text-center">
                        <p className="text-sm font-medium text-muted-foreground">{t('Loading your recent conversions…')}</p>
                        <Progress value={50} className="h-1.5 w-full rounded-full bg-secondary" aria-label={t('Loading progress')} />
                    </div>
                ) : items.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/60 bg-[hsl(var(--control-background))] px-[0.9rem] py-[1.8rem] text-center">
                        <p className="text-sm font-semibold text-foreground">{t('Nothing here yet')}</p>
                        <p className="text-xs text-muted-foreground">{t('Copy a result to add it to your history.')}</p>
                    </div>
                ) : (
                    <ScrollArea
                      className="max-h-[280px] pr-3 overflow-y-auto scrollbar-thin transition-[background-color] duration-400 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-transparent hover:[&::-webkit-scrollbar-thumb]:bg-border/60 group-hover:[&::-webkit-scrollbar-thumb]:bg-border/60"
                    >
                        <div className="space-y-1">
                            <ul className="space-y-1">
                                {items.map((item) => {
                                    const isSiPrefix = item.meta?.kind === 'si-prefix';
                                    const categoryLabel =
                                      isSiPrefix || item.category === 'SI Prefixes'
                                        ? t('SI prefix scaling')
                                        : names.category(item.category);
                                    const fxDate = getHistoryFxDate(item, dateLocale);
                                    const fxDateLabel = fxDate ? t('FX rate: {date}', { date: fxDate }) : null;
                                    const isHighlight = highlightId === item.id;
                                    return (
                                    <li key={item.id} className="w-full">
                                        <div className="group/history-item flex items-center gap-2 rounded-xl px-1 py-1 transition duration-500">
                                            <button
                                                type="button"
                                                className={cn(
                                                  "flex flex-1 items-start gap-3 rounded-lg px-3 py-1.5 text-left text-[0.82rem] font-semibold text-foreground transition group-hover/history-item:bg-primary/10 focus:outline-none focus-visible:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40",
                                                  isHighlight && "bg-primary/10",
                                                )}
                                                onClick={() => onHistorySelect(item)}
                                                aria-label={t('Apply conversion: {from} {fromUnit} to {to} {toUnit}', { from: displayNumber(item.fromValue), fromUnit: item.fromUnit, to: displayNumber(item.toValue), toUnit: item.toUnit })}
                                            >
                                                <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center bg-transparent text-primary">
                                                  {isSiPrefix ? (
                                                    <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                                                  ) : (
                                                    <UnitIcon category={item.category} className="h-4 w-4 shrink-0" aria-hidden="true" />
                                                  )}
                                                </span>
                                                <span className="min-w-0 flex-1 space-y-1 whitespace-normal break-words leading-snug">
                                                    <span className="block text-[0.82rem] font-semibold text-foreground">
                                                        {displayNumber(item.fromValue)} {item.fromUnit} → {displayNumber(item.toValue)} {item.toUnit}
                                                    </span>
                                                    <span className="block text-[0.5rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground leading-tight">
                                                        {categoryLabel} · {format(new Date(item.timestamp), 'MMM d, yyyy p', { locale: dateLocale })}
                                                    </span>
                                                    {fxDateLabel && (
                                                      <span className="block text-[0.5rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground leading-tight">
                                                        {fxDateLabel}
                                                      </span>
                                                    )}
                                                </span>
                                            </button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 shrink-0 rounded-full text-muted-foreground opacity-0 transition invisible group-hover/history-item:visible group-hover/history-item:opacity-100 group-focus-within/history-item:visible group-focus-within/history-item:opacity-100 hover:bg-primary/10 hover:text-primary focus-visible:bg-primary/10 focus-visible:text-primary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:opacity-100 focus-visible:visible ml-1"
                                                onClick={(e) => {
                                                    e.stopPropagation(); 
                                                    handleCopyHistoryItem(item);
                                                }}
                                                aria-label={t('Copy this history item to clipboard')}
                                            >
                                                <Copy className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </li>
                                );})}
                            </ul>
                        </div>
                    </ScrollArea>
                )}
            </CardContent>
        </Card>
    );
});

HistoryList.displayName = 'HistoryList';
