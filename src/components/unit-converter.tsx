
'use client';

import * as React from 'react';
import Link from '@/i18n/link';
import { ConversionSourceItem } from '@/components/conversion-source-item';
import { z } from 'zod';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import type { MeasurementCategoryOption } from '@/components/measurement-category-dropdown';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { unitData, getUnitsForCategory, categoryDisplayOrder, CATEGORY_SECTIONS, isCurrencyCode, pairUsesBtcPrice, pairUsesLiveRates, usesLiveRates } from '@/lib/unit-data';
import type { UnitCategory, ConversionResult, Preset, NumberFormat, ConversionHistoryItem, FavoriteItem } from '@/types';
import {
  Copy,
  Star,
  Calculator,
  ChevronRight,
  ChevronsUpDown,
  ArrowUpRight,
  Check,
  Info,
  Search,
  X,
} from 'lucide-react';
import { DatePicker } from '@/components/ui/date-picker';
import { useLocaleRouter } from '@/i18n/link';

import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { useIsCoarsePointer } from '@/hooks/use-pointer-capabilities';
import { cn } from '@/lib/utils';
import { unitNameForCount, unitNameInSentence } from '@/lib/unit-label';
import { copyTextToClipboard } from '@/lib/copy-to-clipboard';
import { addHistoryItem } from '@/hooks/use-conversion-history';
import { useImperativeHandle, forwardRef } from 'react';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import type { ConversionComboboxProps } from './combobox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import SimpleCalculator from '@/components/simple-calculator';
import { getCategoryPath, getCategorySlug } from '@/lib/category-slugs';
import { convertNumericValue, convertUnitsDetailed } from '@/lib/conversion-math';
import { feetInchesReading } from '@/lib/feet-inches';
import { FeetInches } from '@/components/feet-inches';
import {
  buildConversionFormula,
  buildWorkedFormula,
  describeBtcRates,
  formatFormulaNumber,
  formatSignificant,
  getConversionRelation,
} from '@/lib/conversion-formula';
import { buildConversionPairUrl } from '@/lib/conversion-pairs';
import { describeUnlistedExactSymbol, parseConversionQuery } from '@/lib/conversion-query-parser';
import { foldDiacritics } from '@/lib/finder-locale';
import { useLocale, useNames, useNumbers, useT } from '@/i18n/hooks';
import { msg, type Translator } from '@/i18n/translate';
import { toDisplayInput, toInputValue } from '@/i18n/numbers';
import { renderTemplate } from '@/i18n/render-template';
import type { ParsedConversionPayload } from '@/lib/conversion-query-parser';
import { ALL_SI_PREFIXES } from '@/lib/si-prefixes';
import { getConversionSources } from '@/lib/conversion-sources';
import { getCategoryDefaultPair } from '@/lib/category-defaults';
import { CATEGORY_KEYWORDS } from '@/lib/category-keywords';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { UnitIcon } from '@/components/unit-icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { firstRateDate, type CurrencyCode, type FxRatesResponse } from '@/lib/fx';
import { AccordionTabs, type AccordionTabItem } from '@/components/accordion-tabs';
import {
  formatConversionValue,
  formatResultNumber as formatNumber,
  getDecimalPrecisionFromInput,
  scientificBounds,
  significantFractionDigits,
  type PrecisionMode,
} from '@/lib/number-format';
import { FxSparkline } from '@/components/fx-sparkline';

const formSchema = z.object({
  category: z.string().min(1, "Please select a category"),
  fromUnit: z.string().min(1, "Please select an input unit"),
  toUnit: z.string().min(1, "Please select an output unit"),
  value: z.union([
    z.literal(''),
    z.number(),
    z.nan(),
  ]).optional(),
});

type FormData = z.infer<typeof formSchema>;

interface UnitConverterProps {
  className?: string;
  onSaveFavorite?: (favoriteData: Omit<FavoriteItem, 'id'>) => void;
  disableAddFavoriteButton?: boolean;
  initialCategory?: UnitCategory;
  initialFromUnit?: string;
  initialToUnit?: string;
  initialValue?: number;
  favorites?: FavoriteItem[];
  onToggleFavorite?: (favoriteData: Omit<FavoriteItem, 'id'>) => void;
  lockedCategory?: UnitCategory;
  hideFinder?: boolean;
  enableQuickstartTour?: boolean;
  onUnitsChange?: (fromUnit: string, toUnit: string) => void;
  onDateChange?: (date: Date | undefined) => void;
}

export interface UnitConverterHandle {
  handlePresetSelect: (preset: Preset | FavoriteItem) => void;
  applyHistorySelect: (item: ConversionHistoryItem) => void;
  focusFinder: () => void;
  setHistoricalDate: (date: Date | undefined) => void;
}

const CATEGORY_TILE_TITLES: Partial<Record<UnitCategory, string>> = {
  'Fuel Economy': 'Fuel efficiency',
  'Data Transfer Rate': 'Bandwidth',
  Currency: 'Currency',
};

const CATEGORY_TILE_SECONDARY_LIMIT: Partial<Record<UnitCategory, number>> = {
  'Fuel Economy': 2,
  'Data Transfer Rate': 2,
};

const LONG_UNIT_NAMES = new Set([
  'Watt-hour per kilometer',
  'Watt-hour per mile',
  'Kilometer per kilowatt-hour',
  'Mile per kilowatt-hour',
  'Kilocalorie (food)',
]);

// Unit menu heights: capped, and never taller than the space Radix measured on the side the menu
// opens on, so a menu can't run past the edge of the screen (before Radix has measured: the
// visible viewport, --visible-vh in globals.css, less room for the button). Their lists fill
// what's left of the menu and scroll.
const MENU_MAX_HEIGHT =
  'min(520px, var(--radix-dropdown-menu-content-available-height, calc(var(--visible-vh) - 120px)))';
const TOUCH_MENU_MAX_HEIGHT =
  'min(420px, calc(var(--visible-vh) - 200px), var(--radix-dropdown-menu-content-available-height, 420px))';

const MAX_UNIT_LABEL_LENGTH = 24;
const PREFER_ABBREVIATED_UNIT_LABELS = true;
const shouldAbbreviateUnit = (unit: { name: string; symbol: string }) => {
  return (
    unit.name.length > MAX_UNIT_LABEL_LENGTH ||
    LONG_UNIT_NAMES.has(unit.name)
  );
};

// Queries the finder's tooltip offers, translated as queries the finder reads in that language.
const FINDER_VALUE_EXAMPLES = [msg('12 kg in mg'), msg('5 kPa to atm'), msg('100 L in mL'), msg('3 h in s'), msg('110 USD to EUR')];

const FINDER_UNIT_EXAMPLES = [
  msg('mile to meter'),
  msg('cm to ft'),
  msg('psi to kPa'),
  msg('°C to °F'),
  msg('micro to milli'),
  msg('mph to km/h'),
  msg('EUR to GBP'),
];

const FINDER_CATEGORY_EXAMPLES = [msg('energy'), msg('pressure'), msg('length'), msg('bitcoin'), msg('bandwidth'), msg('speed'), msg('currency')];

const FX_LATEST_UNAVAILABLE = msg('Live FX rates unavailable');
const FX_HISTORICAL_UNAVAILABLE = msg('Historical FX rates unavailable for this date');

/** The finder's parse error in the chosen language (the parser writes English). */
function translateParseError(message: string, t: Translator, unitInSentence: (category: string, symbol: string, name: string) => string): string {
  if (t.locale === 'en') return message;
  const unlisted = describeUnlistedExactSymbol(message);
  if (unlisted) {
    const vars = { typed: unlisted.typed, symbol: unlisted.symbol, unit: unitInSentence(unlisted.category, unlisted.symbol, unlisted.name) };
    return unlisted.prefix === 'M'
      ? t('{typed} would be mega (a capital M is 10⁶), a unit SwapUnits doesn’t list. {symbol} is {unit}.', vars)
      : t('{typed} would be milli (a lowercase m is 10⁻³), a unit SwapUnits doesn’t list. {symbol} is {unit}.', vars);
  }
  if (message === 'Empty query') return t('Type a conversion first.');
  return t('Try a value and two units, such as “5 kg to lb”.');
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const formatFromValue = (num: number | undefined, precisionMode: PrecisionMode): string => {
  if (num === undefined || !isFinite(num)) {
    return '-';
  }
  return formatConversionValue(num, {
    precisionBoost: 0,
    scientificStyle: 'e',
    precisionMode,
    maxFractionDigits: significantFractionDigits(num, precisionMode),
  }).formatted;
};


export const UnitConverter = React.memo(forwardRef<UnitConverterHandle, UnitConverterProps>(function UnitConverterComponent(
  {
    className,
    onSaveFavorite: onSaveFavoriteProp,
    disableAddFavoriteButton = false,
    initialCategory = 'Mass',
    initialFromUnit,
    initialToUnit,
    initialValue = 1,
    lockedCategory,
    hideFinder = false,
    enableQuickstartTour = true,
    favorites = [],
    onToggleFavorite,
    onUnitsChange,
    onDateChange,
  },
  ref,
) {
  // Deterministic on both server and first client render (no Math.random() here) so the
  // real converter can be server-rendered instead of hidden behind a client-only loading
  // placeholder. The homepage's randomized "surprise pair" is applied imperatively after
  // mount by the effect calling applyRandomizedDefaults(), further down this component.
  const defaultCategory = (lockedCategory ?? initialCategory) as UnitCategory;
  const defaultUnits = getUnitsForCategory(defaultCategory);
  const categoryDefaultPair = getCategoryDefaultPair(defaultCategory);
  const resolvedFromUnit = initialFromUnit ?? categoryDefaultPair?.fromUnit ?? defaultUnits[0]?.symbol ?? '';
  const resolvedToUnit =
    initialToUnit ??
    categoryDefaultPair?.toUnit ??
    defaultUnits.find((unit) => unit.symbol !== resolvedFromUnit)?.symbol ??
    resolvedFromUnit;
  const resolvedValue = Number.isFinite(initialValue) ? initialValue : 1;

  const [selectedCategoryLocal, setSelectedCategoryLocal] = React.useState<UnitCategory | ''>(defaultCategory);
  const [ComboboxComponent, setComboboxComponent] = React.useState<React.ComponentType<ConversionComboboxProps> | null>(null);
  const initialConversion = React.useMemo(() =>
    convertUnitsDetailed({
      category: defaultCategory,
      fromUnit: resolvedFromUnit,
      toUnit: resolvedToUnit,
      value: resolvedValue,
    }), [defaultCategory, resolvedFromUnit, resolvedToUnit, resolvedValue]);

  const [conversionResult, setConversionResult] = React.useState<ConversionResult | null>(initialConversion);
  const [lastValidInputValue, setLastValidInputValue] = React.useState<number | undefined>(resolvedValue);
  const [numberFormat, setNumberFormat] = React.useState<NumberFormat>('normal');
  const [precisionMode, setPrecisionMode] = React.useState<PrecisionMode>('rounded');
  const [isNormalFormatDisabled, setIsNormalFormatDisabled] = React.useState<boolean>(false);
  const [fxRates, setFxRates] = React.useState<FxRatesResponse | null>(null);
  const [isFetchingFx, setIsFetchingFx] = React.useState(false);
  const fxErrorRef = React.useRef<string | null>(null);
  const fxLastAttemptRef = React.useRef<number | null>(null);
  const FX_RETRY_COOLDOWN_MS = 5000;
  const [selectedFxDate, setSelectedFxDate] = React.useState<Date | undefined>(undefined);
  const [isHistoricalMode, setIsHistoricalMode] = React.useState(false);
  const prefersTouch = useIsCoarsePointer();
  const isTouch = prefersTouch;
  const measurementCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const router = useLocaleRouter();
  const fromTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const toTriggerRef = React.useRef<HTMLButtonElement | null>(null);
  const [abbreviateFromTrigger, setAbbreviateFromTrigger] = React.useState(false);
  const [abbreviateToTrigger, setAbbreviateToTrigger] = React.useState(false);
  const [fromTriggerWidth, setFromTriggerWidth] = React.useState<number | null>(null);
  const [toTriggerWidth, setToTriggerWidth] = React.useState<number | null>(null);
  const [fromMenuOpen, setFromMenuOpen] = React.useState(false);
  const [fromFieldFocused, setFromFieldFocused] = React.useState(false);
  const [fromCalcHover, setFromCalcHover] = React.useState(false);
  const [fromCalcButtonFocused, setFromCalcButtonFocused] = React.useState(false);
  const [fromMenuCategory, setFromMenuCategory] = React.useState<UnitCategory | null>(null);
  const [toMenuOpen, setToMenuOpen] = React.useState(false);
  const [toMenuCategory, setToMenuCategory] = React.useState<UnitCategory | null>(null);
  const [toFieldFocused, setToFieldFocused] = React.useState(false);
  const [toCopyHover, setToCopyHover] = React.useState(false);
  const [menuScrollState, setMenuScrollState] = React.useState({
    from: { atTop: true, atBottom: false, scrollable: false },
    to: { atTop: true, atBottom: false, scrollable: false },
  });
  const fromMenuListRef = React.useRef<HTMLDivElement | null>(null);
  const toMenuListRef = React.useRef<HTMLDivElement | null>(null);
  const [fromUnitFilter, setFromUnitFilter] = React.useState('');
  const [toUnitFilter, setToUnitFilter] = React.useState('');
  const [isSwapped, setIsSwapped] = React.useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = React.useState(false);
  const { toast } = useToast();
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const { locale, intlLocale } = useLocale();
  const [showQuickstart, setShowQuickstart] = React.useState(false);
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema) as Resolver<FormData>,
    mode: 'onChange',
    defaultValues: {
      category: defaultCategory,
      fromUnit: resolvedFromUnit,
      toUnit: resolvedToUnit,
      value: resolvedValue,
    },
  });

  const { watch, setValue, reset, getValues, formState: { errors } } = form;
  const maybeApplyCurrencyConversion = React.useCallback((fxData: FxRatesResponse) => {
    const formValues = getValues();
    const { category, fromUnit, toUnit, value } = formValues;
    if (
      !pairUsesLiveRates(category as UnitCategory | '', fromUnit ?? '', toUnit ?? '') ||
      !fromUnit ||
      !toUnit ||
      value === undefined ||
      value === null ||
      String(value).trim() === ''
    ) {
      return;
    }
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return;
    const result = convertUnitsDetailed({
      category: category as UnitCategory,
      fromUnit,
      toUnit,
      value: numericValue,
      fxContext: { base: fxData.base as CurrencyCode, rates: fxData.rates },
    });
    setConversionResult(result);
  }, [getValues]);
  const rhfCategory = watch("category") as UnitCategory | "";
  const rhfFromUnit = watch("fromUnit");
  const rhfToUnit = watch("toUnit");
  // Currency pairs and Bitcoin's pairs with a currency (BTC price × ECB rates); BTC to sat needs no rates.
  const pairNeedsRates = pairUsesLiveRates(rhfCategory, rhfFromUnit ?? '', rhfToUnit ?? '');
  const isBtcRatesPair = pairUsesBtcPrice(rhfCategory, rhfFromUnit ?? '', rhfToUnit ?? '');
  const fxRateDateMessage = React.useMemo<React.ReactNode>(() => {
    if (!pairNeedsRates) return null;
    if (fxErrorRef.current) return t(fxErrorRef.current);
    if (!fxRates) {
      return isHistoricalMode
        ? t('Select a date to load historical rates...')
        : t('Loading latest FX rates (Frankfurter, updated daily ~16:00 CET)...');
    }

    const rateDate = fxRates.date;
    if (!rateDate) return null;
    const formattedDate = new Date(rateDate + 'T00:00:00Z').toLocaleDateString(locale === 'en' ? 'en-US' : intlLocale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    if (isBtcRatesPair) {
      const about = describeBtcRates(fxRates);
      return t(about.text, { ...about.vars, date: formattedDate });
    }

    return isHistoricalMode ? (
      <>
        {renderTemplate(t('Using {historical} rates from {date}'), {
          historical: <span className="font-semibold text-foreground">{t('historical')}</span>,
          date: formattedDate,
        })}
      </>
    ) : (
      t('Using latest ECB rates ({date})', { date: formattedDate })
    );
  }, [fxRates, pairNeedsRates, isBtcRatesPair, isHistoricalMode, t, locale, intlLocale]);
  const updateMenuScrollState = React.useCallback((side: 'from' | 'to', target: HTMLElement) => {
    const atTop = target.scrollTop <= 1;
    const atBottom = target.scrollTop + target.clientHeight >= target.scrollHeight - 1;
    const scrollable = target.scrollHeight - target.clientHeight > 1;
    setMenuScrollState((prev) => ({
      ...prev,
      [side]: { atTop, atBottom, scrollable },
    }));
  }, []);

  const refreshMenuScrollState = React.useCallback(
    (side: 'from' | 'to') => {
      const ref = side === 'from' ? fromMenuListRef.current : toMenuListRef.current;
      if (ref) {
        updateMenuScrollState(side, ref);
      }
    },
    [updateMenuScrollState],
  );

  // The scroll indicators reflect a menu's list once it's open
  React.useEffect(() => {
    if (fromMenuOpen) requestAnimationFrame(() => refreshMenuScrollState('from'));
  }, [fromMenuOpen, refreshMenuScrollState]);

  React.useEffect(() => {
    if (toMenuOpen) requestAnimationFrame(() => refreshMenuScrollState('to'));
  }, [toMenuOpen, refreshMenuScrollState]);

  // Notify parent when units change
  React.useEffect(() => {
    if (onUnitsChange && rhfFromUnit && rhfToUnit) {
      onUnitsChange(rhfFromUnit, rhfToUnit);
    }
  }, [rhfFromUnit, rhfToUnit, onUnitsChange]);

  const hasToggleFavorites = typeof onToggleFavorite === 'function';
  const getUnitDisplayName = React.useCallback(
    (category: UnitCategory | "", symbol: string) => {
      if (!category) return symbol;
      const units = unitData[category]?.units ?? [];
      return units.find((unit) => unit.symbol === symbol)?.name ?? symbol;
    },
    [],
  );
  const activeFavorite = React.useMemo(() => {
    if (!hasToggleFavorites || !rhfCategory || !rhfFromUnit || !rhfToUnit) {
      return undefined;
    }
    return favorites.find(
      (fav) =>
        fav.category === rhfCategory &&
        fav.fromUnit === rhfFromUnit &&
        fav.toUnit === rhfToUnit,
    );
  }, [favorites, hasToggleFavorites, rhfCategory, rhfFromUnit, rhfToUnit]);
  const baseSaveDisabled = !rhfCategory || !rhfFromUnit || !rhfToUnit;
  const finalSaveDisabled = hasToggleFavorites ? baseSaveDisabled : baseSaveDisabled || disableAddFavoriteButton;
  const favoriteButtonLabel = hasToggleFavorites
    ? activeFavorite
      ? t('Remove from favorites')
      : t('Save conversion to favorites')
    : t('Save conversion to favorites');
  const rhfValue = watch("value");
  const inputPrecisionHint = React.useMemo(
    () => getDecimalPrecisionFromInput(rhfValue),
    [rhfValue],
  );
  const [resultCopyState, setResultCopyState] = React.useState<'idle' | 'success'>('idle');
  const [resultHighlightPulse, setResultHighlightPulse] = React.useState(false);
  const resultInputRef = React.useRef<HTMLInputElement | null>(null);
  const resultHighlightTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasAppliedHighlightRef = React.useRef(false);
  const fromFieldRef = React.useRef<HTMLDivElement | null>(null);
  const toFieldRef = React.useRef<HTMLDivElement | null>(null);
  const [fromUnitHighlight, setFromUnitHighlight] = React.useState(false);
  const [toUnitHighlight, setToUnitHighlight] = React.useState(false);
  const unitHighlightTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [finderVersion, setFinderVersion] = React.useState(0);
  const [finderPresetQuery, setFinderPresetQuery] = React.useState<string | null>(null);
  const [shouldAutoFocusFinder, setShouldAutoFocusFinder] = React.useState(false);
  const finderAutoFocusRequestedRef = React.useRef(false);
  const pendingFinderSelectionRef = React.useRef(false);
  // Deterministic on server + first client render; randomized after mount below.
  const [finderExamples, setFinderExamples] = React.useState(() => ({
    value: FINDER_VALUE_EXAMPLES[0],
    units: FINDER_UNIT_EXAMPLES[0],
    category: FINDER_CATEGORY_EXAMPLES[0],
  }));
  React.useEffect(() => {
    setFinderExamples({
      value: pickRandom(FINDER_VALUE_EXAMPLES),
      units: pickRandom(FINDER_UNIT_EXAMPLES),
      category: pickRandom(FINDER_CATEGORY_EXAMPLES),
    });
  }, []);
  const focusFromValueInput = React.useCallback(() => {
    if (typeof window === 'undefined') return;
    requestAnimationFrame(() => {
      const input = document.getElementById('value-input') as HTMLInputElement | null;
      input?.focus();
      input?.select?.();
    });
  }, []);

  const resetFinderInput = React.useCallback(() => {
    setFinderPresetQuery(null);
    setFinderVersion((prev) => prev + 1);
  }, []);
  const [textCopyState, setTextCopyState] = React.useState<'idle' | 'success'>('idle');
  const [rateCopyState, setRateCopyState] = React.useState<'idle' | 'success'>('idle');
  const rateCopyResetRef = React.useRef<NodeJS.Timeout | null>(null);
  const normalizeNumericInputValue = React.useCallback((value: number | undefined): string | number | undefined => {
    if (value === undefined || value === null) {
      return value;
    }
    if (!Number.isFinite(value)) {
      return value;
    }

    const absValue = Math.abs(value);
    const requiresScientific = absValue !== 0 && (absValue >= 1e8 || absValue < 1e-7);

    if (requiresScientific) {
      const scientific = value.toExponential(7);
      return scientific.replace(/(\.\d*?[1-9])0+(e.*)/i, '$1$2').replace(/\.0+(e.*)/i, '$1');
    }

    const fixed = value.toFixed(7);
    const trimmed = fixed.replace(/\.?0+$/, '');
    const [intPartRaw] = trimmed.split('.');
    if (intPartRaw.replace('-', '').length > 8) {
      const scientific = value.toExponential(7);
      return scientific.replace(/(\.\d*?[1-9])0+(e.*)/i, '$1$2').replace(/\.0+(e.*)/i, '$1');
    }
    return trimmed || '0';
  }, []);
  const currentConversionPairUrl = React.useMemo(() => {
    if (!rhfCategory || !rhfFromUnit || !rhfToUnit) {
      return null;
    }
    const rawValue = typeof rhfValue === 'number' ? String(rhfValue) : String(rhfValue ?? '');
    const trimmedValue = rawValue.trim();
    if (rhfCategory === 'SI Prefixes') {
      const params = new URLSearchParams({
        from: rhfFromUnit,
        to: rhfToUnit,
        value: trimmedValue,
      });
      return `/standards/nist-si-tenfold?${params.toString()}`;
    }
    // Pair pages exist only for two different units ("kg to kg" has none), so no link then;
    // otherwise Next prefetches the URL and it 404s.
    if (rhfFromUnit === rhfToUnit) {
      return null;
    }
    const baseUrl = buildConversionPairUrl(rhfCategory as UnitCategory, rhfFromUnit, rhfToUnit);
    if (
      trimmedValue === '' ||
      trimmedValue === '-' ||
      trimmedValue === '.' ||
      trimmedValue === '-.' ||
      !Number.isFinite(Number(trimmedValue)) ||
      // The pair page already starts at 1 (Fuel Economy at a value of its own), so ?value=1 would
      // only be a duplicate URL of it for crawlers to find in the server HTML.
      (Number(trimmedValue) === 1 && rhfCategory !== 'Fuel Economy' && !pairNeedsRates)
    ) {
      return baseUrl;
    }
    const params = new URLSearchParams({ value: trimmedValue });
    if (pairNeedsRates) {
      if (selectedFxDate) {
        params.set('fxDate', selectedFxDate.toISOString().split('T')[0]);
        params.set('fxMode', isHistoricalMode ? 'historical' : 'latest');
      } else {
        params.set('fxMode', 'latest');
      }
    }
    return `${baseUrl}?${params.toString()}`;
  }, [rhfCategory, rhfFromUnit, rhfToUnit, rhfValue, selectedFxDate, isHistoricalMode, pairNeedsRates]);

  React.useEffect(() => {
    if (!prefersTouch && ComboboxComponent && !finderAutoFocusRequestedRef.current) {
      finderAutoFocusRequestedRef.current = true;
      setShouldAutoFocusFinder(true);
    }
  }, [prefersTouch, ComboboxComponent]);

  React.useEffect(() => {
    let mounted = true;
    import('./combobox')
      .then((mod) => {
        if (mounted) {
          setComboboxComponent(() => mod.ConversionCombobox);
        }
      })
      .catch(() => {
        if (mounted) {
          setComboboxComponent(null);
        }
      });
    return () => {
      mounted = false;
    };
  }, [setComboboxComponent]);

const categoryOptions = React.useMemo<MeasurementCategoryOption[]>(() => {
    const allowedCategories = lockedCategory ? [lockedCategory] : categoryDisplayOrder;
    return allowedCategories
      .filter((category) => unitData[category])
      .map((category) => {
        const slug = getCategorySlug(category);
        const units = getUnitsForCategory(category);
        const secondaryLimit = CATEGORY_TILE_SECONDARY_LIMIT[category] ?? 3;
        const topUnits = units
          .slice(0, secondaryLimit)
          .map((unit) => unit.symbol)
          .join(', ');
        const keywords = new Set<string>();
        keywords.add(unitData[category].name.toLowerCase());
        keywords.add(category.toLowerCase());
        (CATEGORY_KEYWORDS[category] ?? []).forEach((keyword) =>
          keywords.add(keyword.toLowerCase()),
        );
        units.forEach((unit) => {
          keywords.add(unit.symbol.toLowerCase());
          keywords.add(unit.name.toLowerCase());
          if (unit.unitType) {
            keywords.add(unit.unitType.replace(/_/g, ' ').toLowerCase());
          }
        });
        if (category === 'SI Prefixes') {
          ALL_SI_PREFIXES.forEach((prefix) => {
            keywords.add(prefix.prefix.toLowerCase());
            keywords.add(prefix.symbol.toLowerCase());
          });
        }
        const href = getCategoryPath(category);
        const kind = category === 'SI Prefixes' ? 'si-prefix' : 'default';
        // Another language names every category by its own name (the tiles' English alternatives
        // are English words); the English keywords above still match.
        const title =
          locale !== 'en'
            ? names.category(category, unitData[category].name)
            : category === 'SI Prefixes'
              ? 'SI Unit Prefixes'
              : CATEGORY_TILE_TITLES[category] ?? unitData[category].name;

        return {
          value: category,
          title,
          slug,
          href,
          topUnits: category === 'SI Prefixes' ? t('Decimal multiples & submultiples') : topUnits,
          keywords: Array.from(keywords),
          kind,
        };
      });
  }, [lockedCategory, locale, names, t]);

  const menuCategoryOptions = React.useMemo(() => {
    if (!rhfCategory) {
      return categoryOptions;
    }
    const current = categoryOptions.find((opt) => opt.value === rhfCategory);
    if (!current) {
      return categoryOptions;
    }
    const rest = categoryOptions.filter((opt) => opt.value !== rhfCategory);
    return [current, ...rest];
  }, [categoryOptions, rhfCategory]);

  const currentUnitsForCategory = React.useMemo(() => {
    if (!rhfCategory) return [];
    return getUnitsForCategory(rhfCategory);
  }, [rhfCategory]);

  const renderUnitMenuContent = (side: 'from' | 'to') => {
    const filter = side === 'from' ? fromUnitFilter : toUnitFilter;
    const setFilter = side === 'from' ? setFromUnitFilter : setToUnitFilter;
    const menuCategory = side === 'from' ? fromMenuCategory : toMenuCategory;
    const setMenuCategory = side === 'from' ? setFromMenuCategory : setToMenuCategory;
    const label = side === 'from' ? t('From unit') : t('To unit');
    const onUnitSelect =
      side === 'from' ? handleFromUnitMenuSelect : handleToUnitMenuSelect;
    const listRef = side === 'from' ? fromMenuListRef : toMenuListRef;

    const scrollCategoryIntoView = (categoryValue: UnitCategory) => {
      const listEl = listRef.current;
      if (!listEl) return;
      const target = listEl.querySelector<HTMLElement>(`[data-touch-cat="${side}-${categoryValue}"]`);
      if (!target) return;
      const top = target.offsetTop;
      const bottom = top + target.offsetHeight;
      const viewTop = listEl.scrollTop;
      const viewBottom = viewTop + listEl.clientHeight;
      if (top < viewTop + 32 || bottom > viewBottom - 140) {
        listEl.scrollTo({
          top: Math.max(0, top - 24),
          behavior: 'smooth',
        });
      }
    };

    const normalizeSearchString = (value: string, options: { compact?: boolean } = {}) => {
      const compact = options.compact ?? false;
      let normalized = value
        .trim()
        .toLowerCase()
        .replace(/µ/g, 'u')
        .replace(/²/g, '2')
        .replace(/³/g, '3')
        .replace(/[-_]/g, ' ');

      // add variant for " per " to "/"
      normalized = normalized.replace(/\s+per\s+/g, '/');

      if (compact) {
        normalized = normalized.replace(/[\s^]/g, '');
      }
      return normalized;
    };

    const buildFilterVariants = (raw: string) => {
      const base = normalizeSearchString(raw);
      const compactBase = normalizeSearchString(raw, { compact: true });
      const variants = new Set<string>([base]);
      if (compactBase !== base) {
        variants.add(compactBase);
      }

      // Add superscript variants for trailing digits (e.g., mm3 -> mm³, mm^3)
      const suffixMatch = base.match(/^([a-zµ]+)(\d)$/);
      if (suffixMatch) {
        const [, prefix, power] = suffixMatch;
        variants.add(`${prefix}${power}`);
        variants.add(`${prefix}^${power}`);
        if (power === '2') variants.add(`${prefix}²`);
        if (power === '3') variants.add(`${prefix}³`);
      }

      // Handle "sq"/"square" prefixes
      const sqMatch = base.match(/^sq(uare)?\s*(.*)$/);
      if (sqMatch) {
        const after = sqMatch[2] ?? '';
        variants.add(`square ${after}`.trim());
        variants.add(`sq ${after}`.trim());
      }

      // Handle "cu"/"cubic" prefixes
      const cuMatch = base.match(/^cu(bic)?\s*(.*)$/);
      if (cuMatch) {
        const after = cuMatch[2] ?? '';
        variants.add(`cubic ${after}`.trim());
        variants.add(`cu ${after}`.trim());
      }

      // Common aliases for kWh / kilowatt hour shorthand
      if (
        base === 'kwh' ||
        compactBase === 'kwh' ||
        base.includes('kilowat')
      ) {
        variants.add('kilowatt hour');
        variants.add('kilowatt-hour');
        variants.add('kwh');
      }

      // Handle caret inputs like "mm^" or "mm^2"
      if (base.includes('^')) {
        const caretStripped = base.replace(/\^+/g, '').trim();
        if (caretStripped) {
          variants.add(`${caretStripped}2`);
          variants.add(`${caretStripped}3`);
          variants.add(`square ${caretStripped}`);
          variants.add(`cubic ${caretStripped}`);
        }
      }

      return Array.from(variants).filter(Boolean);
    };

    const normalizedFilter = filter.trim().toLowerCase();
    const compactFilter = normalizeSearchString(filter, { compact: true });
    const filterVariants = buildFilterVariants(filter);

    // In another language a unit is also found by its name there, with or without diacritics.
    const foldedFilter = foldDiacritics(normalizedFilter);
    const unitMatchesFilter = (unit: { symbol: string; name: string; keywords?: string[] }, category: UnitCategory) => {
      if (!normalizedFilter) return true;
      if (locale !== 'en' && foldDiacritics(names.unit(category, unit.symbol, unit.name).toLowerCase()).includes(foldedFilter)) return true;
      const symbol = unit.symbol.toLowerCase();
      const name = unit.name.toLowerCase();
      const symbolPlain = normalizeSearchString(symbol, { compact: true });
      const namePlain = normalizeSearchString(name, { compact: true });
      const keywordStrings = (unit.keywords ?? []).map((k) => normalizeSearchString(k, { compact: true }));

      return filterVariants.some((variant) => {
        const variantCompact = normalizeSearchString(variant, { compact: true });
        const partial = variantCompact.length >= 4 ? variantCompact.slice(0, 4) : variantCompact;
        return (
          symbol.includes(variant) ||
          symbolPlain.includes(variant) ||
          symbolPlain.includes(partial) ||
          name.includes(variant) ||
          namePlain.includes(variant) ||
          namePlain.includes(partial) ||
          keywordStrings.some((kw) => kw.includes(variant) || kw.includes(variantCompact) || kw.includes(partial)) ||
          symbolPlain.startsWith(compactFilter) ||
          namePlain.startsWith(compactFilter)
        );
      });
    };
    const aliasCategoryHints: Record<string, UnitCategory[]> = {
      kwh: ['Energy', 'Fuel Economy'],
      kilow: ['Energy', 'Fuel Economy'],
      kilowat: ['Energy', 'Fuel Economy'],
      kilowatt: ['Energy', 'Fuel Economy'],
    };

    let filteredCategories = menuCategoryOptions
      .map((option) => {
        const units = getUnitsForCategory(option.value).filter((unit) => unitMatchesFilter(unit, option.value));
        return { option, units };
      })
      .filter(({ units }) => units.length > 0);

    // If some categories have no direct unit hits but the title/value matches, include them with full unit list.
    if (normalizedFilter) {
      menuCategoryOptions.forEach((option) => {
        const alreadyIncluded = filteredCategories.some(({ option: opt }) => opt.value === option.value);
        if (alreadyIncluded) return;
        const titleMatch = filterVariants.some((variant) => {
          const title = option.title.toLowerCase();
          const value = String(option.value).toLowerCase();
          return title.includes(variant) || value.includes(variant);
        });
        if (titleMatch) {
          filteredCategories.push({
            option,
            units: getUnitsForCategory(option.value),
          });
        }
      });
    }

    // Add alias-based category hints (e.g., kWh -> Energy and Fuel Economy)
    Object.entries(aliasCategoryHints).forEach(([hint, categories]) => {
      if (!compactFilter.includes(hint)) return;
      categories.forEach((cat) => {
        const exists = filteredCategories.some(({ option }) => option.value === cat);
        if (!exists) {
          const opt = menuCategoryOptions.find((o) => o.value === cat);
          if (opt) {
            filteredCategories.push({ option: opt, units: getUnitsForCategory(opt.value) });
          }
        }
      });
    });

    // If hints are present and any hinted categories have units, prefer only those.
    const activeHints = Object.entries(aliasCategoryHints)
      .filter(([hint]) => compactFilter.includes(hint))
      .flatMap(([, cats]) => cats);
    if (activeHints.length > 0) {
      const hinted = filteredCategories.filter(({ option }) => activeHints.includes(option.value as UnitCategory));
      if (hinted.length > 0) {
        filteredCategories = hinted;
      }
    }

    if (normalizedFilter) {
      filteredCategories = filteredCategories.sort((a, b) => {
        const countDiff = b.units.length - a.units.length;
        if (countDiff !== 0) return countDiff;
        const aTitleMatch = a.option.title.toLowerCase().includes(normalizedFilter) ? 1 : 0;
        const bTitleMatch = b.option.title.toLowerCase().includes(normalizedFilter) ? 1 : 0;
        if (aTitleMatch !== bTitleMatch) return bTitleMatch - aTitleMatch;
        if (rhfCategory) {
          if (a.option.value === rhfCategory) return -1;
          if (b.option.value === rhfCategory) return 1;
        }
        return 0;
      });
    }

    // If no units matched, fall back to the first category whose title/id matches the filter
    if (filteredCategories.length === 0 && normalizedFilter) {
      const categoryFallback = menuCategoryOptions.find((opt) =>
        filterVariants.some((variant) => {
          const title = opt.title.toLowerCase();
          const value = String(opt.value).toLowerCase();
          return title.includes(variant) || value.includes(variant);
        }),
      );
      if (categoryFallback) {
        filteredCategories = [
          {
            option: categoryFallback,
            units: getUnitsForCategory(categoryFallback.value),
          },
        ];
      }
    }

    const defaultOpenCategory =
      menuCategory ??
      (normalizedFilter
        ? filteredCategories[0]?.option.value ?? null
        : rhfCategory ?? filteredCategories[0]?.option.value ?? null);
    const menuCategoryValid = menuCategory
      ? filteredCategories.some(({ option }) => option.value === menuCategory)
      : false;
    const activeCategory = menuCategoryValid ? menuCategory : defaultOpenCategory;
    const activeCategoryEntry = filteredCategories.find(
      ({ option }) => option.value === activeCategory,
    );
    const activeCategoryUnits = activeCategoryEntry?.units ?? [];
    const fallbackCategory = filteredCategories[0];
    const displayUnitsCategory = activeCategoryEntry?.option.value ?? fallbackCategory?.option.value ?? null;
    const displayUnits =
      activeCategoryUnits.length > 0
        ? activeCategoryUnits
        : fallbackCategory?.units ?? [];
    const effectiveCategory = displayUnitsCategory;
    const selectedUnitSymbol = side === 'from' ? rhfFromUnit : rhfToUnit;

    // Without a search: the current category first, then each section (CATEGORY_SECTIONS) under its
    // heading. A search lists the matching categories best match first, without headings.
    type CategoryEntry = (typeof filteredCategories)[number];
    const categoryGroups: Array<{ heading: string | null; entries: CategoryEntry[] }> = [];
    if (normalizedFilter) {
      categoryGroups.push({ heading: null, entries: filteredCategories });
    } else {
      const byValue = new Map(filteredCategories.map((entry) => [entry.option.value, entry]));
      const current = rhfCategory ? byValue.get(rhfCategory) : undefined;
      if (current) categoryGroups.push({ heading: t.context('category menu', 'Current'), entries: [current] });
      CATEGORY_SECTIONS.forEach((section) => {
        const entries = section.categories.flatMap((category) => {
          const entry = category === current?.option.value ? undefined : byValue.get(category);
          return entry ? [entry] : [];
        });
        if (entries.length > 0) categoryGroups.push({ heading: names.section(section.name), entries });
      });
    }

    const emptyState = (
      <DropdownMenuContent
        side="bottom"
        align="end"
        sideOffset={6}
        avoidCollisions={false}
        className="min-w-[14rem] max-h-[60vh] overflow-y-auto"
      >
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-1 pb-1">
          <Input
            autoFocus={!isTouch}
            placeholder={t('Search units…')}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            onKeyDown={(event) => event.stopPropagation()}
            className="h-8 w-full rounded-md border border-border/60 bg-[hsl(var(--control-background))] px-2 text-xs"
          />
        </div>
        <div className="px-3 py-2 text-xs text-muted-foreground">{t('No units found.')}</div>
      </DropdownMenuContent>
    );

    // Locked category: show a simple flat list of units (no category selection or search)
    if (lockedCategory) {
      const lockedUnits = getUnitsForCategory(lockedCategory);
      const selectedUnitSymbol = side === 'from' ? rhfFromUnit : rhfToUnit;
      return (
        <DropdownMenuContent
          side="bottom"
          align={side === 'from' ? 'start' : 'end'}
          sideOffset={8}
          collisionPadding={{ top: 12, bottom: 12, left: 16, right: 16 }}
          className="flex min-w-[18rem] flex-col overflow-hidden"
          style={{ maxHeight: MENU_MAX_HEIGHT }}
        >
          <DropdownMenuLabel>{label}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {/* Fills what's left of the menu and scrolls. It had its own max height, taller than the
              menu's, so it never scrolled and the menu cut the last units off. */}
          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2" style={{ scrollbarWidth: 'thin' }}>
            {lockedUnits.map((unit) => (
              <DropdownMenuItem
                key={unit.symbol}
                onSelect={() => onUnitSelect(lockedCategory, unit.symbol)}
                className={cn(
                  'flex items-center justify-between rounded-md px-2 py-1.5 text-sm',
                  unit.symbol === selectedUnitSymbol && 'bg-primary/10 text-primary-text font-semibold'
                )}
              >
                <span className="whitespace-normal break-words leading-snug">{names.unit(lockedCategory, unit.symbol, unit.name)}</span>
                <span className="ml-2 shrink-0 text-muted-foreground">({unit.symbol})</span>
              </DropdownMenuItem>
            ))}
          </div>
        </DropdownMenuContent>
      );
    }

    if (!filteredCategories.length) {
      return emptyState;
    }

    if (!isTouch) {
      return (
      <DropdownMenuContent
        side="bottom"
        align={side === 'from' ? 'start' : 'end'}
        sideOffset={8}
        collisionPadding={{ top: 12, bottom: 12, left: 16, right: 16 }}
        className="flex min-w-[30rem] flex-col overflow-visible"
        style={{ maxHeight: MENU_MAX_HEIGHT, maxWidth: 'calc(100vw - 32px)' }}
      >
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-1 pb-1">
          <Input
            autoFocus={!isTouch}
            placeholder={t('Search units…')}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            onKeyDown={(event) => event.stopPropagation()}
            className="h-8 w-full rounded-md border border-border/60 bg-[hsl(var(--control-background))] px-2 text-xs"
          />
        </div>
        {/* The two columns fill what's left of the menu and scroll on their own */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 gap-3">
            <div
              ref={side === 'from' ? fromMenuListRef : toMenuListRef}
              onScroll={(e) => updateMenuScrollState(side, e.currentTarget)}
              className="min-h-0 w-[14rem] shrink-0 overflow-y-auto overflow-x-hidden pl-3 pr-2 pt-6 pb-6"
              style={{ scrollbarWidth: 'thin', direction: 'rtl' }}
            >
              <div style={{ direction: 'ltr' }}>
                {categoryGroups.map((group, groupIndex) => (
                  <React.Fragment key={group.heading ?? 'all'}>
                  <div
                    className={cn(
                      'px-1 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground',
                      group.heading ? 'pb-1' : 'pb-3',
                      groupIndex > 0 && 'pt-3',
                    )}
                  >
                    {group.heading ?? t('Category')}
                  </div>
                {group.entries.map(({ option }) => {
                  const isActiveCategory = option.value === (menuCategory ?? defaultOpenCategory);
                  const handleCategoryClick = () => {
                    if (lockedCategory) {
                      setMenuCategory(option.value);
                      return;
                    }
                    if (isTouch) {
                      setMenuCategory(option.value);
                      return;
                    }
                    if (option.href) {
                      setMenuCategory(option.value);
                      setFromMenuOpen(false);
                      setToMenuOpen(false);
                      router.push(option.href);
                    }
                  };
                  return (
                    <DropdownMenuItem
                      key={`${side}-${option.value}`}
                      onSelect={(event) => {
                        event.preventDefault();
                        handleCategoryClick();
                      }}
                      onMouseEnter={() => setMenuCategory(option.value)}
                      onFocus={() => setMenuCategory(option.value)}
                      data-current={option.value === rhfCategory || undefined}
                      className={cn(
                        'flex items-center justify-between gap-2',
                        option.value === rhfCategory && 'font-semibold text-primary-text',
                        isActiveCategory && 'bg-muted/40',
                      )}
                    >
                      <span className="flex flex-1 items-center gap-2">
                        <UnitIcon category={option.value as UnitCategory} className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                        {option.title}
                      </span>
                      <ChevronRight className="h-4 w-4 opacity-70" aria-hidden="true" />
                    </DropdownMenuItem>
                  );
                })}
                  </React.Fragment>
                ))}
              </div>
            </div>
            <div className="relative min-h-0 w-[18rem] shrink-0 overflow-hidden rounded-lg border border-border/50 bg-[hsl(var(--card))]/70">
              <div
                className="h-full overflow-y-auto overflow-x-hidden px-3 py-6"
                style={{ scrollbarWidth: 'thin', direction: 'ltr' }}
              >
                <div className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground mb-2">
                  {t('Units')}
                </div>
                {displayUnits.length > 0 ? (
                  displayUnits.map((unit) => (
                    <button
                      key={unit.symbol}
                      type="button"
                      onClick={() => {
                        if (!effectiveCategory) return;
                        onUnitSelect(effectiveCategory, unit.symbol);
                        if (side === 'from') {
                          setFromMenuOpen(false);
                        } else {
                          setToMenuOpen(false);
                        }
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm text-left transition hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                        unit.symbol === selectedUnitSymbol
                          ? 'bg-primary/10 text-primary-text ring-1 ring-primary/40'
                          : undefined,
                      )}
                    >
                      <span className="whitespace-normal break-words leading-snug">
                        {effectiveCategory ? names.unit(effectiveCategory, unit.symbol, unit.name) : unit.name}
                      </span>
                      <span className="ml-2 shrink-0 text-muted-foreground">({unit.symbol})</span>
                    </button>
                  ))
                ) : (
                  <div className="text-xs text-muted-foreground">{t('No units found.')}</div>
                )}
              </div>
            </div>
          </div>
          {menuScrollState[side].scrollable && (
            <>
              <div className="pointer-events-none absolute inset-x-0 top-0 flex h-6 items-center justify-center bg-[hsl(var(--card))]/95">
                <ChevronsUpDown
                  className={cn(
                    'h-4 w-4 transition-opacity',
                    menuScrollState[side].atTop ? 'opacity-20' : 'opacity-80 rotate-180',
                  )}
                  aria-hidden="true"
                />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-6 items-center justify-center bg-[hsl(var(--card))]/95">
                <ChevronsUpDown
                  className={cn(
                    'h-4 w-4 transition-opacity',
                    menuScrollState[side].atBottom ? 'opacity-20' : 'opacity-80',
                  )}
                  aria-hidden="true"
                />
              </div>
            </>
          )}
        </div>
      </DropdownMenuContent>
    );
  }

    return (
      <DropdownMenuContent
        side="bottom"
        align="end"
        sideOffset={4}
        avoidCollisions
        collisionPadding={{ top: 12, bottom: 12, left: 8, right: 8 }}
        className="flex min-w-[14rem] w-[min(90vw,22rem)] flex-col overflow-hidden rounded-xl"
        style={{ maxHeight: TOUCH_MENU_MAX_HEIGHT }}
      >
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-1 pb-1">
          <Input
            autoFocus={!isTouch}
            placeholder={t('Search units…')}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            onKeyDown={(event) => event.stopPropagation()}
            className="h-8 w-full rounded-md border border-border/60 bg-[hsl(var(--control-background))] px-2 text-xs"
          />
        </div>
        {/* The list fills what's left of the menu and scrolls (its own max height used to be
            taller than what was left, so the last categories were cut off). */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            ref={side === 'from' ? fromMenuListRef : toMenuListRef}
            onScroll={(e) => updateMenuScrollState(side, e.currentTarget)}
            className="min-h-0 flex-1 overflow-y-auto hide-scrollbar pt-3 pb-6"
            style={{ scrollbarWidth: 'none' }}
          >
            {categoryGroups.map((group, groupIndex) => (
              <React.Fragment key={group.heading ?? 'all'}>
              {group.heading && (
                <div
                  className={cn(
                    'px-3 pb-1 text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground',
                    groupIndex > 0 && 'pt-3',
                  )}
                >
                  {group.heading}
                </div>
              )}
            {group.entries.map(({ option, units }) => {
              const isActiveCategory = option.value === rhfCategory;
              const isExpanded =
                menuCategory === option.value ||
                (normalizedFilter !== '' && menuCategory === null && option.value === filteredCategories[0]?.option.value) ||
                option.value === defaultOpenCategory;

              return (
                <div key={`${side}-${option.value}`} className="flex flex-col" data-touch-cat={`${side}-${option.value}`}>
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      setMenuCategory((current) => {
                        const next = current === option.value ? null : option.value;
                        if (next) {
                          scrollCategoryIntoView(next);
                        }
                        return next;
                      });
                    }}
                    className={cn(
                      'flex items-center justify-between gap-2',
                      isActiveCategory && 'font-semibold text-primary-text',
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <UnitIcon category={option.value as UnitCategory} className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                      {option.title}
                    </span>
                    <ChevronRight
                      className={cn(
                        'h-4 w-4 transition-transform',
                        isExpanded && 'translate-x-0.5',
                      )}
                      aria-hidden="true"
                    />
                  </DropdownMenuItem>
                  {isExpanded && (
                    <div className="ml-3 border-l border-border/60 pl-2">
                      {units.map((unit) => (
                        <DropdownMenuItem
                          key={unit.symbol}
                          onSelect={() => onUnitSelect(option.value, unit.symbol)}
                          className={cn(
                            "pl-4 text-sm",
                            unit.symbol === selectedUnitSymbol && "bg-primary/10 text-primary-text font-semibold",
                          )}
                        >
                          {names.unit(option.value, unit.symbol, unit.name)} ({unit.symbol})
                        </DropdownMenuItem>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
              </React.Fragment>
            ))}
          </div>
          {(!menuScrollState[side].atTop || !menuScrollState[side].atBottom) && (
            <>
              {!menuScrollState[side].atTop && (
                <div className="pointer-events-none absolute inset-x-0 top-0 flex h-5 items-center justify-center bg-[hsl(var(--card))]/95 text-muted-foreground/70">
                  <ChevronsUpDown className="h-4 w-4 rotate-180 opacity-80" />
                </div>
              )}
              {!menuScrollState[side].atBottom && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-5 items-center justify-center bg-[hsl(var(--card))]/95 text-muted-foreground/70">
                  <ChevronsUpDown className="h-4 w-4 opacity-80" />
                </div>
              )}
            </>
          )}
        </div>
      </DropdownMenuContent>
    );
  };

  const currentFromUnit = React.useMemo(
    () => currentUnitsForCategory.find((unit) => unit.symbol === rhfFromUnit),
    [currentUnitsForCategory, rhfFromUnit],
  );

  const currentToUnit = React.useMemo(
    () => currentUnitsForCategory.find((unit) => unit.symbol === rhfToUnit),
    [currentUnitsForCategory, rhfToUnit],
  );

  const measureLabelWidth = React.useCallback(
    (trigger: HTMLButtonElement | null, text: string) => {
      if (typeof window === 'undefined') return 0;
      if (!trigger || !text) return 0;
      if (!measurementCanvasRef.current) {
        measurementCanvasRef.current = document.createElement('canvas');
      }
      const context = measurementCanvasRef.current.getContext('2d');
      if (!context) {
        return 0;
      }
      const computed = window.getComputedStyle(trigger);
      const fontWeight = computed.fontWeight || '400';
      const fontSize = computed.fontSize || '14px';
      const fontFamily = computed.fontFamily || 'sans-serif';
      context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      const metrics = context.measureText(text);
      return metrics.width;
    },
    [],
  );

  const clampTriggerWidth = React.useCallback((textWidth: number) => {
    const padding = 40; // horizontal padding for text
    const caretSpace = 24; // space for chevrons and gap
    const desired = textWidth + padding + caretSpace;
    const minWidth = 128;
    const maxWidth = 460;
    return Math.max(minWidth, Math.min(desired, maxWidth));
  }, []);

  const evaluateLabelWidths = React.useCallback(() => {
    if (typeof window === 'undefined') return;

    if (currentFromUnit && fromTriggerRef.current) {
      const fullLabel = `${currentFromUnit.name} (${currentFromUnit.symbol})`;
      const displayText = PREFER_ABBREVIATED_UNIT_LABELS ? currentFromUnit.symbol : fullLabel;
      const measuredWidth = measureLabelWidth(fromTriggerRef.current, displayText);
      if (measuredWidth > 0) {
        setFromTriggerWidth(clampTriggerWidth(measuredWidth));
        setAbbreviateFromTrigger(PREFER_ABBREVIATED_UNIT_LABELS || shouldAbbreviateUnit(currentFromUnit));
      } else {
        setAbbreviateFromTrigger(false);
        setFromTriggerWidth(null);
      }
    } else {
      setAbbreviateFromTrigger(false);
      setFromTriggerWidth(null);
    }

    if (currentToUnit && toTriggerRef.current) {
      const fullLabel = `${currentToUnit.name} (${currentToUnit.symbol})`;
      const displayText = PREFER_ABBREVIATED_UNIT_LABELS ? currentToUnit.symbol : fullLabel;
      const measuredWidth = measureLabelWidth(toTriggerRef.current, displayText);
      if (measuredWidth > 0) {
        setToTriggerWidth(clampTriggerWidth(measuredWidth));
        setAbbreviateToTrigger(PREFER_ABBREVIATED_UNIT_LABELS || shouldAbbreviateUnit(currentToUnit));
      } else {
        setAbbreviateToTrigger(false);
        setToTriggerWidth(null);
      }
    } else {
      setAbbreviateToTrigger(false);
      setToTriggerWidth(null);
    }
  }, [clampTriggerWidth, currentFromUnit, currentToUnit, measureLabelWidth]);

  React.useLayoutEffect(() => {
    evaluateLabelWidths();
  }, [evaluateLabelWidths, rhfFromUnit, rhfToUnit]);

  React.useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handleResize = () => evaluateLabelWidths();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [evaluateLabelWidths]);


  const conversionSources = React.useMemo(() => {
    if (!rhfCategory) {
      return [];
    }
    return getConversionSources(
      rhfCategory as UnitCategory,
      rhfFromUnit || undefined,
      rhfToUnit || undefined,
    );
  }, [rhfCategory, rhfFromUnit, rhfToUnit]);

  // How the two units relate (proportional / temperature / reciprocal), shared with the pair pages
  // so the Formula tab matches convertNumericValue for every pair. Currency is handled separately
  // below with the live rate.
  const formulaRelation = React.useMemo(() => {
    if (!rhfCategory || !currentFromUnit || !currentToUnit || pairNeedsRates) {
      return null;
    }
    return getConversionRelation(
      rhfCategory as UnitCategory,
      currentFromUnit.symbol,
      currentToUnit.symbol,
    );
  }, [rhfCategory, currentFromUnit, currentToUnit, pairNeedsRates]);

  const fetchFxRates = React.useCallback((date?: Date, force = false) => {
    if (isFetchingFx && !force) return;

    const now = Date.now();
    if (!force && fxLastAttemptRef.current && now - fxLastAttemptRef.current < FX_RETRY_COOLDOWN_MS) {
      return;
    }

    const currencyUnits = getUnitsForCategory('Currency').map((unit) => unit.symbol);
    const symbols = currencyUnits.filter((code) => code !== 'EUR').join(',');

    setIsFetchingFx(true);
    fxErrorRef.current = null;
    fxLastAttemptRef.current = now;

    const controller = new AbortController();

    // Build URL based on whether we have a historical date
    const baseUrl = date 
      ? `/api/fx/historical?date=${date.toISOString().split('T')[0]}`
      : '/api/fx?base=EUR';
    // With the BTC price (btc=1), so Bitcoin's currencies convert from the same rates as Currency.
    const url = `${baseUrl}${symbols ? `&symbols=${symbols}` : ''}&btc=1`;

    fetch(url, {
      signal: controller.signal,
      cache: 'no-store', // Always fetch fresh data
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`FX fetch failed: ${res.status}`);
        const data = (await res.json()) as FxRatesResponse;
        setFxRates(data);
        // Always set selectedFxDate from response
        if (data.date) {
          const responseDate = new Date(data.date + 'T00:00:00Z');
          setSelectedFxDate(responseDate);
          const todayKey = new Date().toISOString().split('T')[0];
          const responseKey = responseDate.toISOString().split('T')[0];
          setIsHistoricalMode(Boolean(date) && responseKey !== todayKey);
        } else {
          setIsHistoricalMode(false);
        }
        maybeApplyCurrencyConversion(data);
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        console.error('FX fetch error', error);
        fxErrorRef.current = date ? FX_HISTORICAL_UNAVAILABLE : FX_LATEST_UNAVAILABLE;
      })
      .finally(() => setIsFetchingFx(false));

    return () => controller.abort();
  }, [isFetchingFx, maybeApplyCurrencyConversion]);

  const fetchFxRatesForToday = React.useCallback(() => {
    if (fxRates) return;
    return fetchFxRates(); // Fetch latest rates without setting date
  }, [fxRates, fetchFxRates]);

  React.useEffect(() => {
    if (!usesLiveRates(rhfCategory)) {
      fxLastAttemptRef.current = null;
      return;
    }
    return fetchFxRatesForToday();
  }, [fetchFxRatesForToday, rhfCategory]);

  // Prefetch FX rates on initial load so currency queries can resolve immediately.
  React.useEffect(() => {
    if (!fxRates) {
      fetchFxRatesForToday();
    }
  }, [fetchFxRatesForToday, fxRates]);

  // When rates arrive (or change) with currency selected and inputs present, apply conversion immediately.
  React.useEffect(() => {
    if (!fxRates) return;
    if (!pairNeedsRates) return;
    if (!rhfFromUnit || !rhfToUnit || rhfValue === undefined || rhfValue === null) return;
    maybeApplyCurrencyConversion(fxRates);
  }, [fxRates, pairNeedsRates, rhfFromUnit, rhfToUnit, rhfValue, maybeApplyCurrencyConversion]);

  // Ensure FX rates are fetched (or re-fetched for a chosen historical date) when needed.
  React.useEffect(() => {
    if (!pairNeedsRates) return;
    const targetDateKey = selectedFxDate ? selectedFxDate.toISOString().split('T')[0] : null;
    const currentDateKey = fxRates?.date ?? null;
    const needsFetch = !fxRates || (targetDateKey && currentDateKey !== targetDateKey);
    if (!needsFetch || isFetchingFx) return;
    // After a failed fetch (offline, the API down) the next one waits out the cooldown; retrying at
    // once made every failure re-run this effect, dozens of requests a second.
    const sinceLastAttempt = fxLastAttemptRef.current ? Date.now() - fxLastAttemptRef.current : Infinity;
    const delay = fxErrorRef.current ? Math.max(0, FX_RETRY_COOLDOWN_MS - sinceLastAttempt) : 0;
    const timer = window.setTimeout(() => fetchFxRates(selectedFxDate, true), delay);
    return () => window.clearTimeout(timer);
  }, [pairNeedsRates, selectedFxDate, fxRates, isFetchingFx, fetchFxRates]);

  // Safety net: if we have FX rates and the current currency conversion has no result yet, recompute once.
  React.useEffect(() => {
    if (!pairNeedsRates) return;
    if (!fxRates) return;
    if (conversionResult) return;
    if (!rhfFromUnit || !rhfToUnit) return;
    const numericValue = Number(rhfValue);
    if (!Number.isFinite(numericValue)) return;
    const result = convertUnitsDetailed({
      category: rhfCategory as UnitCategory,
      fromUnit: rhfFromUnit,
      toUnit: rhfToUnit,
      value: numericValue,
      fxContext: { base: fxRates.base as CurrencyCode, rates: fxRates.rates },
    });
    if (result) {
      setConversionResult(result);
    }
  }, [conversionResult, fxRates, pairNeedsRates, rhfCategory, rhfFromUnit, rhfToUnit, rhfValue]);

  // Always recompute currency conversions when any input changes and rates are ready.
  React.useEffect(() => {
    if (!pairNeedsRates) return;
    if (!fxRates) return;
    if (!rhfFromUnit || !rhfToUnit) return;
    const numericValue = Number(rhfValue);
    if (!Number.isFinite(numericValue)) return;
    const result = convertUnitsDetailed({
      category: rhfCategory as UnitCategory,
      fromUnit: rhfFromUnit,
      toUnit: rhfToUnit,
      value: numericValue,
      fxContext: { base: fxRates.base as CurrencyCode, rates: fxRates.rates },
    });
    setConversionResult(result);
  }, [fxRates, pairNeedsRates, rhfCategory, rhfFromUnit, rhfToUnit, rhfValue]);

  const selectedConversionPairValue = React.useMemo(() => {
    if (!rhfCategory || !rhfFromUnit || !rhfToUnit) {
      return undefined;
    }
    return `${rhfCategory}:${rhfFromUnit}:${rhfToUnit}`;
  }, [rhfCategory, rhfFromUnit, rhfToUnit]);

  const convertUnits = React.useCallback((data: Partial<FormData>): ConversionResult | null => {
    const { category, fromUnit, toUnit, value } = data;
    if (
      !category ||
      !fromUnit ||
      !toUnit ||
      value === undefined ||
      value === null ||
      String(value).trim() === ''
    ) {
      return null;
    }

    if (pairUsesLiveRates(category as UnitCategory, fromUnit, toUnit) && !fxRates) {
      return null; // avoid spinning while rates are loading
    }

    // Only pairs at live rates read it (conversion-math), so it's passed whenever rates are loaded.
    const fxContext = fxRates ? { base: fxRates.base as CurrencyCode, rates: fxRates.rates } : undefined;

    const result = convertUnitsDetailed({
      category: category as UnitCategory,
      fromUnit,
      toUnit,
      value: Number(value),
      fxContext,
    });

    return result;
  }, [fxRates]);

  // Recompute currencies when fresh rates land
  React.useEffect(() => {
    if (!pairNeedsRates) return;
    if (!fxRates && !isFetchingFx) {
      fetchFxRatesForToday();
      return;
    }

    if (fxRates && rhfFromUnit && rhfToUnit && String(rhfValue ?? '').trim() !== '') {
      const result = convertUnits({
        category: rhfCategory,
        fromUnit: rhfFromUnit,
        toUnit: rhfToUnit,
        value: Number(rhfValue),
      });
      setConversionResult(result);
    }
  }, [
    fetchFxRatesForToday,
    fxRates,
    rhfCategory,
    rhfFromUnit,
    rhfToUnit,
    rhfValue,
    convertUnits,
    isFetchingFx,
    pairNeedsRates,
  ]);

  const applyCategoryDefaults = React.useCallback(
    (category: UnitCategory, { forceDefaults }: { forceDefaults: boolean }) => {
      const targetCategory = lockedCategory ?? category;
      const availableUnits = getUnitsForCategory(targetCategory);
      if (availableUnits.length === 0) {
        setSelectedCategoryLocal(targetCategory);
        setValue('category', targetCategory, { shouldValidate: true });
        return;
      }

      const currentValues = getValues();
      let newFromUnitSymbol =
        typeof currentValues.fromUnit === 'string' ? currentValues.fromUnit : '';
      let newToUnitSymbol =
        typeof currentValues.toUnit === 'string' ? currentValues.toUnit : '';

      const fromValid = availableUnits.some((unit) => unit.symbol === newFromUnitSymbol);
      const toValid = availableUnits.some((unit) => unit.symbol === newToUnitSymbol);
      // Two currencies are Currency's pair: switching from Currency to Bitcoin opens BTC to USD.
      const onlyCurrencies = [newFromUnitSymbol, newToUnitSymbol].every(
        (symbol) => availableUnits.find((unit) => unit.symbol === symbol)?.unitType === 'currency',
      );

      if (forceDefaults || !fromValid || !toValid || onlyCurrencies) {
        const defaultPair = getCategoryDefaultPair(targetCategory);
        if (defaultPair) {
          newFromUnitSymbol = defaultPair.fromUnit;
          newToUnitSymbol = defaultPair.toUnit;
        } else {
          newFromUnitSymbol = availableUnits[0]?.symbol || '';
          const alternateUnit = availableUnits.find(
            (unit) => unit.symbol !== newFromUnitSymbol,
          );
          newToUnitSymbol = alternateUnit?.symbol || availableUnits[1]?.symbol || newFromUnitSymbol;
        }
      }

      if (!availableUnits.some((unit) => unit.symbol === newFromUnitSymbol)) {
        newFromUnitSymbol = availableUnits[0]?.symbol || '';
      }

      if (
        !availableUnits.some((unit) => unit.symbol === newToUnitSymbol) ||
        newFromUnitSymbol === newToUnitSymbol
      ) {
        const fallbackUnit = availableUnits.find(
          (unit) => unit.symbol !== newFromUnitSymbol,
        );
        newToUnitSymbol = fallbackUnit?.symbol || availableUnits[1]?.symbol || newFromUnitSymbol;
      }

      const currentValueRaw = currentValues.value;
      const numericValue =
        typeof currentValueRaw === 'number'
          ? currentValueRaw
          : Number(currentValueRaw);
      const shouldResetValue =
        forceDefaults ||
        !Number.isFinite(numericValue) ||
        String(currentValueRaw ?? '').trim() === '' ||
        String(currentValueRaw ?? '').trim() === '-';

      const finalValue = shouldResetValue ? 1 : numericValue;

      setSelectedCategoryLocal(targetCategory);
      setValue('category', targetCategory, { shouldDirty: true, shouldValidate: true });
      setValue('fromUnit', newFromUnitSymbol, { shouldDirty: true, shouldValidate: true });
      setValue('toUnit', newToUnitSymbol, { shouldDirty: true, shouldValidate: true });
      setValue('value', finalValue, { shouldDirty: true, shouldValidate: true });
      setLastValidInputValue(finalValue);
      setNumberFormat('normal');
      setIsNormalFormatDisabled(false);

      const conversion = convertUnits({
        category: targetCategory,
        fromUnit: newFromUnitSymbol,
        toUnit: newToUnitSymbol,
        value: finalValue,
      });

      setConversionResult(conversion);
    },
    [
      convertUnits,
      getValues,
      setConversionResult,
      setIsNormalFormatDisabled,
      setLastValidInputValue,
      setNumberFormat,
      setValue,
      lockedCategory,
    ],
  );

  // Applies the homepage's randomized "surprise pair" after mount. Mirrors handleParsedConversion's
  // finder-selection pattern further down: setting category and fromUnit/toUnit via setValue() in
  // the same synchronous call is NOT atomic from the rhfCategory watcher effect's perspective - RHF's
  // watch() subscribers can fire between individual setValue() calls, so the watcher can observe a
  // torn intermediate state (new category, still-old fromUnit/toUnit), decide they're invalid for the
  // new category, and force-reset them to that category's fixed default pair via applyCategoryDefaults,
  // silently discarding the random pick (confirmed via live debugging - this reliably reproduced).
  // pendingFinderSelectionRef makes the watcher skip entirely until the whole update (deferred to a
  // microtask, same as handleParsedConversion) has landed.
  const applyRandomizedDefaults = React.useCallback(
    (category: UnitCategory, fromUnit: string, toUnit: string, value: number) => {
      pendingFinderSelectionRef.current = true;
      setSelectedCategoryLocal(category);
      setValue('category', category, { shouldDirty: true, shouldValidate: true });

      Promise.resolve()
        .then(() => {
          setValue('fromUnit', fromUnit, { shouldDirty: true, shouldValidate: true });
          setValue('toUnit', toUnit, { shouldDirty: true, shouldValidate: true });
          setValue('value', value, { shouldDirty: true, shouldValidate: true });
          setLastValidInputValue(value);
          setConversionResult(convertUnits({ category, fromUnit, toUnit, value }));
        })
        .finally(() => {
          pendingFinderSelectionRef.current = false;
        });
    },
    [convertUnits, setValue, setConversionResult, setLastValidInputValue, pendingFinderSelectionRef],
  );

  const hasRandomizedRef = React.useRef(false);
  React.useEffect(() => {
    if (hasRandomizedRef.current) return;
    hasRandomizedRef.current = true;
    if (lockedCategory) return;
    // Only randomize when caller is using the standard defaults (no overrides)
    if (initialFromUnit || initialToUnit) return;
    if (initialCategory && initialCategory !== 'Mass') return;

    const candidates = categoryDisplayOrder.filter((cat) => cat !== 'SI Prefixes');
    if (!candidates.length) return;
    const category = pickRandom(candidates) as UnitCategory;
    const units = getUnitsForCategory(category);
    if (!units.length) return;
    const from = pickRandom(units).symbol;

    // Prefer a "to" unit that keeps the default 1-unit conversion in normal (non-scientific)
    // range, since "to" otherwise tends toward the smallest-factor unit (sorted arrays +
    // first-non-matching lookup), which paired with a large random "from" (e.g. years, metric
    // tons, terabytes) routinely landed outside the scientific-notation bounds on page load.
    const seedValue = Number.isFinite(initialValue) ? initialValue : 1;
    const otherUnits = units.filter((u) => u.symbol !== from);
    const inRangeUnits = otherUnits.filter((u) => {
      const result = convertNumericValue(category, from, u.symbol, seedValue);
      if (result === null) return false;
      const abs = Math.abs(result);
      return abs === 0 || (abs >= scientificBounds.lower && abs < scientificBounds.upper);
    });
    const pool = inRangeUnits.length > 0 ? inRangeUnits : otherUnits;
    const to = pickRandom(pool)?.symbol ?? from;

    applyRandomizedDefaults(category, from, to, seedValue);
  }, [applyRandomizedDefaults, initialCategory, initialFromUnit, initialToUnit, initialValue, lockedCategory]);

  const updateUnitsForCategory = React.useCallback(
    (
      category: UnitCategory,
      overrides: {
        fromUnit?: string;
        toUnit?: string;
      },
    ) => {
      const targetCategory = lockedCategory ?? category;
      const availableUnits = getUnitsForCategory(targetCategory);
      if (availableUnits.length === 0) {
        setSelectedCategoryLocal(targetCategory);
        setValue('category', targetCategory, { shouldValidate: true });
        return;
      }

      const currentValues = getValues();
      const availableSymbols = availableUnits.map((unit) => unit.symbol);
      const defaultPair = getCategoryDefaultPair(targetCategory);

      let fromUnitSymbol: string | undefined =
        overrides.fromUnit && availableSymbols.includes(overrides.fromUnit)
          ? overrides.fromUnit
          : (typeof currentValues.fromUnit === 'string' &&
              availableSymbols.includes(currentValues.fromUnit)
            ? currentValues.fromUnit
            : undefined);

      let toUnitSymbol: string | undefined =
        overrides.toUnit && availableSymbols.includes(overrides.toUnit)
          ? overrides.toUnit
          : (typeof currentValues.toUnit === 'string' &&
              availableSymbols.includes(currentValues.toUnit)
            ? currentValues.toUnit
            : undefined);

      // If user explicitly chose the to-unit and it currently matches from,
      // clear from so we can pick a sensible counterpart (and vice versa).
      if (overrides.toUnit && fromUnitSymbol === overrides.toUnit) {
        fromUnitSymbol = undefined;
      }
      if (overrides.fromUnit && toUnitSymbol === overrides.fromUnit) {
        toUnitSymbol = undefined;
      }

      // Case 1: nothing valid yet -> seed from defaults or first two units.
      if (!fromUnitSymbol && !toUnitSymbol) {
        if (
          defaultPair &&
          availableSymbols.includes(defaultPair.fromUnit) &&
          availableSymbols.includes(defaultPair.toUnit)
        ) {
          fromUnitSymbol = defaultPair.fromUnit;
          toUnitSymbol = defaultPair.toUnit;
        } else {
          fromUnitSymbol = availableSymbols[0] ?? '';
          toUnitSymbol =
            availableSymbols.find((sym) => sym !== fromUnitSymbol) ??
            fromUnitSymbol;
        }
      }
      // Case 2: from is fixed (possibly by user), choose a matching to.
      else if (fromUnitSymbol && !toUnitSymbol) {
        if (defaultPair) {
          if (
            fromUnitSymbol === defaultPair.fromUnit &&
            availableSymbols.includes(defaultPair.toUnit)
          ) {
            toUnitSymbol = defaultPair.toUnit;
          } else if (
            fromUnitSymbol === defaultPair.toUnit &&
            availableSymbols.includes(defaultPair.fromUnit)
          ) {
            toUnitSymbol = defaultPair.fromUnit;
          }
        }
        if (!toUnitSymbol) {
          toUnitSymbol =
            availableSymbols.find((sym) => sym !== fromUnitSymbol) ??
            fromUnitSymbol;
        }
      }
      // Case 3: to is fixed (possibly by user), choose a matching from.
      else if (!fromUnitSymbol && toUnitSymbol) {
        if (defaultPair) {
          if (
            toUnitSymbol === defaultPair.toUnit &&
            availableSymbols.includes(defaultPair.fromUnit)
          ) {
            fromUnitSymbol = defaultPair.fromUnit;
          } else if (
            toUnitSymbol === defaultPair.fromUnit &&
            availableSymbols.includes(defaultPair.toUnit)
          ) {
            fromUnitSymbol = defaultPair.toUnit;
          }
        }
        if (!fromUnitSymbol) {
          fromUnitSymbol =
            availableSymbols.find((sym) => sym !== toUnitSymbol) ??
            toUnitSymbol;
        }
      }
      // Case 4: both defined but ended up equal -> adjust the non-overridden side.
      else if (fromUnitSymbol && toUnitSymbol && fromUnitSymbol === toUnitSymbol) {
        if (overrides.toUnit && !overrides.fromUnit) {
          // Respect result side; move input side.
          if (defaultPair) {
            if (
              toUnitSymbol === defaultPair.toUnit &&
              availableSymbols.includes(defaultPair.fromUnit)
            ) {
              fromUnitSymbol = defaultPair.fromUnit;
            } else if (
              toUnitSymbol === defaultPair.fromUnit &&
              availableSymbols.includes(defaultPair.toUnit)
            ) {
              fromUnitSymbol = defaultPair.toUnit;
            }
          }
          if (fromUnitSymbol === toUnitSymbol) {
            fromUnitSymbol =
              availableSymbols.find((sym) => sym !== toUnitSymbol) ??
              toUnitSymbol;
          }
        } else if (overrides.fromUnit && !overrides.toUnit) {
          // Respect input side; move result side.
          if (defaultPair) {
            if (
              fromUnitSymbol === defaultPair.fromUnit &&
              availableSymbols.includes(defaultPair.toUnit)
            ) {
              toUnitSymbol = defaultPair.toUnit;
            } else if (
              fromUnitSymbol === defaultPair.toUnit &&
              availableSymbols.includes(defaultPair.fromUnit)
            ) {
              toUnitSymbol = defaultPair.fromUnit;
            }
          }
          if (toUnitSymbol === fromUnitSymbol) {
            toUnitSymbol =
              availableSymbols.find((sym) => sym !== fromUnitSymbol) ??
              fromUnitSymbol;
          }
        } else if (defaultPair) {
          // No explicit override; fall back to default pair orientation.
          if (
            availableSymbols.includes(defaultPair.fromUnit) &&
            availableSymbols.includes(defaultPair.toUnit)
          ) {
            fromUnitSymbol = defaultPair.fromUnit;
            toUnitSymbol = defaultPair.toUnit;
          }
        }
      }

      // Final safety: ensure we have concrete symbols.
      const safeFrom = fromUnitSymbol ?? availableSymbols[0] ?? '';
      const safeTo =
        toUnitSymbol ??
        availableSymbols.find((sym) => sym !== safeFrom) ??
        safeFrom;

      const currentValueRaw = currentValues.value;
      const numericValue =
        typeof currentValueRaw === 'number'
          ? currentValueRaw
          : Number(currentValueRaw);
      const shouldResetValue =
        !Number.isFinite(numericValue) ||
        String(currentValueRaw ?? '').trim() === '' ||
        String(currentValueRaw ?? '').trim() === '-';

      const finalValue = shouldResetValue ? 1 : numericValue;

      setSelectedCategoryLocal(targetCategory);
      setValue('category', targetCategory, { shouldDirty: true, shouldValidate: true });
      setValue('fromUnit', safeFrom, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue('toUnit', safeTo, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue('value', finalValue, { shouldDirty: true, shouldValidate: true });
      setLastValidInputValue(finalValue);
      setNumberFormat('normal');
      setIsNormalFormatDisabled(false);

      const conversion = convertUnits({
        category: targetCategory,
        fromUnit: safeFrom,
        toUnit: safeTo,
        value: finalValue,
      });

      setConversionResult(conversion);
    },
    [
      convertUnits,
      lockedCategory,
      getValues,
      setConversionResult,
      setIsNormalFormatDisabled,
      setLastValidInputValue,
      setNumberFormat,
      setSelectedCategoryLocal,
      setValue,
    ],
  );

  const handleFromUnitMenuSelect = React.useCallback(
    (category: UnitCategory, unitSymbol: string) => {
      resetFinderInput();
      updateUnitsForCategory(category, { fromUnit: unitSymbol });
    },
    [resetFinderInput, updateUnitsForCategory],
  );

  const handleToUnitMenuSelect = React.useCallback(
    (category: UnitCategory, unitSymbol: string) => {
      resetFinderInput();
      updateUnitsForCategory(category, { toUnit: unitSymbol });
    },
    [resetFinderInput, updateUnitsForCategory],
  );

  // Enforce a locked category by reapplying units/category if something tries to change it.
  React.useEffect(() => {
    if (lockedCategory && rhfCategory && rhfCategory !== lockedCategory) {
      updateUnitsForCategory(lockedCategory, {});
    }
  }, [lockedCategory, rhfCategory, updateUnitsForCategory]);

  React.useEffect(() => {
    if (!enableQuickstartTour || hideFinder) return;
    if (typeof window === 'undefined') return;
    const KEY = 'su_quickstart_seen_v1';
    const seen = window.localStorage.getItem(KEY);
    if (!seen) {
      setShowQuickstart(true);
      window.localStorage.setItem(KEY, '1');
    }
  }, [enableQuickstartTour, hideFinder]);

  const handleParsedConversion = React.useCallback(
    (payload: ParsedConversionPayload) => {
      pendingFinderSelectionRef.current = true;
      const focusResultField = () => {
        requestAnimationFrame(() => resultInputRef.current?.focus());
      };
      const finalizeFinderSelection = () => {
        pendingFinderSelectionRef.current = false;
        focusResultField();
      };

      const pulseUnitHighlight = () => {
        if (unitHighlightTimeoutRef.current) {
          clearTimeout(unitHighlightTimeoutRef.current);
          unitHighlightTimeoutRef.current = null;
        }
        setFromUnitHighlight(true);
        setToUnitHighlight(true);
        unitHighlightTimeoutRef.current = setTimeout(() => {
          setFromUnitHighlight(false);
          setToUnitHighlight(false);
          unitHighlightTimeoutRef.current = null;
        }, 900);
      };

      if (payload.kind === 'category') {
        setIsSwapped(false);
        applyCategoryDefaults(payload.category, { forceDefaults: true });
        pulseUnitHighlight();
        finalizeFinderSelection();
        return;
      }

      const resolveValueFromStrategy = (): number => {
        if (payload.valueStrategy === 'explicit') {
          return Number.isFinite(payload.value) ? payload.value : 1;
        }

        if (payload.valueStrategy === 'force-default') {
          return 1;
        }

        const currentValueRaw = getValues().value;
        const trimmed =
          typeof currentValueRaw === 'string'
            ? currentValueRaw.trim()
            : String(currentValueRaw ?? '').trim();
        const numericValue =
          typeof currentValueRaw === 'number'
            ? currentValueRaw
            : Number(currentValueRaw);

        if (
          trimmed &&
          trimmed !== '-' &&
          Number.isFinite(numericValue) &&
          numericValue !== 1
        ) {
          return numericValue;
        }

        return 1;
      };

      const resolvedValue = resolveValueFromStrategy();

      if (payload.kind === 'si-prefix') {
        setValue('category', 'SI Prefixes', { shouldValidate: true, shouldDirty: true });
        setSelectedCategoryLocal('SI Prefixes');
        setIsSwapped(false);

        Promise.resolve()
          .then(() => {
            setValue('fromUnit', payload.fromPrefixSymbol, { shouldValidate: true, shouldDirty: true });
            setValue('toUnit', payload.toPrefixSymbol, { shouldValidate: true, shouldDirty: true });
            setValue('value', resolvedValue, { shouldValidate: true, shouldDirty: true });
            setLastValidInputValue(resolvedValue);

            const conversion = convertUnits({
              category: 'SI Prefixes',
              fromUnit: payload.fromPrefixSymbol,
              toUnit: payload.toPrefixSymbol,
              value: resolvedValue,
            });

            setConversionResult(conversion);
          })
          .finally(() => {
            pulseUnitHighlight();
            finalizeFinderSelection();
          });
        return;
      }

      const { category, fromUnit, toUnit } = payload;
      setValue('category', category, { shouldValidate: true, shouldDirty: true });
      setSelectedCategoryLocal(category);

      Promise.resolve()
        .then(() => {
          setValue('fromUnit', fromUnit, { shouldValidate: true, shouldDirty: true });
          setValue('toUnit', toUnit, { shouldValidate: true, shouldDirty: true });
          setValue('value', resolvedValue, { shouldValidate: true, shouldDirty: true });
          setLastValidInputValue(resolvedValue);

          const conversion = convertUnits({
            category,
            fromUnit,
            toUnit,
            value: resolvedValue,
          });

          setConversionResult(conversion);
        })
        .finally(() => {
          pulseUnitHighlight();
          finalizeFinderSelection();
        });
    },
    [
      applyCategoryDefaults,
      convertUnits,
      getValues,
      setValue,
      setSelectedCategoryLocal,
      setLastValidInputValue,
      setConversionResult,
      setIsSwapped,
      pendingFinderSelectionRef,
      resultInputRef,
      unitHighlightTimeoutRef,
    ],
  );

  const handleParseError = React.useCallback(
    (message: string) => {
      toast({
        title: t('Could not parse that conversion'),
        description: translateParseError(message, t, names.unitInSentence),
        variant: 'destructive',
      });
    },
    [toast, t, names],
  );

  const handleFinderExampleSelect = React.useCallback(
    (example: string) => {
      const normalized = example.trim();
      if (!normalized) {
        return;
      }
      setFinderPresetQuery(normalized);
      setFinderVersion((prev) => prev + 1);

      const parsed = parseConversionQuery(normalized);
      if (parsed.ok) {
      handleParsedConversion(parsed);
    } else {
      handleParseError(parsed.error);
    }
  },
  [handleParsedConversion, handleParseError],
);

  const handleFinderAutoFocusComplete = React.useCallback(() => {
    finderAutoFocusRequestedRef.current = false;
    setShouldAutoFocusFinder(false);
  }, []);

  const handleFinderNumericValue = React.useCallback(
    (numericValue: number) => {
      if (!Number.isFinite(numericValue)) {
        return;
      }

      const normalizedValue = normalizeNumericInputValue(numericValue);
      const valueForForm = typeof normalizedValue === 'number' ? normalizedValue : numericValue;
      setValue('value', valueForForm, { shouldValidate: true, shouldDirty: true });
      setLastValidInputValue(numericValue);

      const currentValues = getValues();
      const currentCategory = (currentValues.category as UnitCategory) || '';
      const currentFromUnit = typeof currentValues.fromUnit === 'string' ? currentValues.fromUnit : '';
      const currentToUnit = typeof currentValues.toUnit === 'string' ? currentValues.toUnit : '';

      if (currentCategory && currentFromUnit && currentToUnit) {
        const conversion = convertUnits({
          category: currentCategory,
          fromUnit: currentFromUnit,
          toUnit: currentToUnit,
          value: numericValue,
        });
        setConversionResult(conversion);
      }

      focusFromValueInput();
    },
    [
      convertUnits,
      focusFromValueInput,
      getValues,
      normalizeNumericInputValue,
      setConversionResult,
      setLastValidInputValue,
      setValue,
    ],
  );


  const handleActualFormatChange = React.useCallback((
    actualFormat: NumberFormat,
    reason: 'magnitude' | 'user_choice' | null
  ) => {
    // numberFormat is only ever the user's own choice. A result too small or large for normal
    // notation is shown in scientific notation by formatNumber anyway; this just disables the
    // "Normal" option while that lasts. (It used to also set numberFormat to 'scientific', which
    // formatNumber then read as the user's choice, so every later result stayed scientific:
    // 1 sat -> BTC = 1E-8, then 1,000 cm -> ft showed "3.28084E+1".)
    const magnitudeForcedScientific = actualFormat === 'scientific' && reason === 'magnitude';
    setIsNormalFormatDisabled(magnitudeForcedScientific);

    if (reason === 'user_choice') {
        setNumberFormat(actualFormat);
    }
  }, []);


  React.useEffect(() => {
    if (pendingFinderSelectionRef.current) {
      return;
    }

    const categoryToProcess = rhfCategory as UnitCategory;
    if (!categoryToProcess) return;

    const availableUnits = getUnitsForCategory(categoryToProcess);
    if (availableUnits.length === 0) return;

    if (categoryToProcess !== selectedCategoryLocal) {
      applyCategoryDefaults(categoryToProcess, { forceDefaults: true });
      return;
    }

    const currentValues = getValues();
    const currentFrom =
      typeof currentValues.fromUnit === 'string' ? currentValues.fromUnit : '';
    const currentTo =
      typeof currentValues.toUnit === 'string' ? currentValues.toUnit : '';
    const fromValid = availableUnits.some((unit) => unit.symbol === currentFrom);
    const toValid = availableUnits.some((unit) => unit.symbol === currentTo);

    if (!fromValid || !toValid) {
      applyCategoryDefaults(categoryToProcess, { forceDefaults: true });
      return;
    }

    const numericValue =
      typeof currentValues.value === 'number'
        ? currentValues.value
        : Number(currentValues.value);

    if (Number.isFinite(numericValue)) {
      const conversion = convertUnits({
        category: categoryToProcess,
        fromUnit: currentFrom,
        toUnit: currentTo,
        value: numericValue,
      });
      setConversionResult(conversion);
      setLastValidInputValue(numericValue);
    }
  }, [
    applyCategoryDefaults,
    convertUnits,
    getValues,
    rhfCategory,
    selectedCategoryLocal,
    setConversionResult,
    setLastValidInputValue,
    pendingFinderSelectionRef,
  ]);


  React.useEffect(() => {
    if (rhfCategory === selectedCategoryLocal && rhfCategory !== "") {
        const formData = getValues();
        const { category, fromUnit, toUnit, value } = formData;
        const numericValue = Number(value);

        if (category && fromUnit && toUnit && String(value).trim() !== '' && !isNaN(numericValue) && isFinite(numericValue)) {
           setLastValidInputValue(numericValue);
           const result = convertUnits(formData);
           setConversionResult(result);
        } else if (category && fromUnit && toUnit && (String(value).trim() === '' || String(value).trim() === '-')) {
            setConversionResult(null);
        } else if (!category || !fromUnit || !toUnit) {
           setConversionResult(null);
        } else if (String(value).trim() !== '' && (isNaN(numericValue) || !isFinite(numericValue)) && !errors.value) {
            setConversionResult(null);
        }
    }
  }, [rhfValue, rhfFromUnit, rhfToUnit, rhfCategory, selectedCategoryLocal, getValues, convertUnits, errors.value]);

  React.useEffect(() => {
    return () => {
      if (unitHighlightTimeoutRef.current) {
        clearTimeout(unitHighlightTimeoutRef.current);
      }
    };
  }, []);


   React.useEffect(() => {
     if (selectedCategoryLocal === "") {
        const initialFormData = getValues();
        const initialCategory = initialFormData.category as UnitCategory;

        setSelectedCategoryLocal(initialCategory);

        const initialAvailableUnits = getUnitsForCategory(initialCategory);
        let initialFrom = initialFormData.fromUnit;
        let initialTo = initialFormData.toUnit;

        if (initialCategory === 'Mass' && initialFormData.fromUnit === 'kg' && initialFormData.toUnit !== 'g') {
           initialTo = 'g';
           setValue("toUnit", initialTo, { shouldValidate: false });
        } else {
            if (!initialAvailableUnits.some(u => u.symbol === initialFrom)) {
                initialFrom = initialAvailableUnits[0]?.symbol || "";
                setValue("fromUnit", initialFrom, { shouldValidate: false });
            }
            if (!initialAvailableUnits.some(u => u.symbol === initialTo) || initialFrom === initialTo) {
                initialTo = initialAvailableUnits.find(u => u.symbol !== initialFrom)?.symbol || initialFrom;
                if (initialFrom === initialTo && initialAvailableUnits.length > 1) {
                     initialTo = initialAvailableUnits[1]?.symbol || initialFrom;
                }
                setValue("toUnit", initialTo, { shouldValidate: false });
            }
        }

        const initialValue = (initialFormData.value === undefined || isNaN(Number(initialFormData.value))) ? 1 : Number(initialFormData.value);
        if (String(initialFormData.value) !== String(initialValue)) {
             setValue("value", initialValue, { shouldValidate: false });
        }
        setLastValidInputValue(initialValue);

        const initialResult = convertUnits({...initialFormData, category: initialCategory, fromUnit: initialFrom, toUnit: initialTo, value: initialValue });
        setConversionResult(initialResult);
        setNumberFormat('normal');
        setIsNormalFormatDisabled(false);
     }
   // eslint-disable-next-line react-hooks/exhaustive-deps
   }, []);


  const internalHandlePresetSelect = React.useCallback((preset: Preset | FavoriteItem) => {
    resetFinderInput();
    const presetCategory = Object.keys(unitData).find(catKey => catKey === preset.category) as UnitCategory | undefined;
    if (!presetCategory) return;

    setValue("category", presetCategory, { shouldValidate: true, shouldDirty: true });

    Promise.resolve().then(() => {
        const availableUnits = getUnitsForCategory(presetCategory);
        const fromUnitValid = availableUnits.some(u => u.symbol === preset.fromUnit);
        const toUnitValid = availableUnits.some(u => u.symbol === preset.toUnit);

        const finalFromUnit = fromUnitValid ? preset.fromUnit : availableUnits[0]?.symbol || "";
        let finalToUnit = (toUnitValid && preset.toUnit !== finalFromUnit) ? preset.toUnit : (availableUnits.find(u => u.symbol !== finalFromUnit)?.symbol || finalFromUnit);

        if (finalFromUnit === finalToUnit && availableUnits.length > 1) {
          finalToUnit = availableUnits.find(u => u.symbol !== finalFromUnit)?.symbol || availableUnits[0]?.symbol || "";
        }

        setValue("fromUnit", finalFromUnit, { shouldValidate: true, shouldDirty: true });
        setValue("toUnit", finalToUnit, { shouldValidate: true, shouldDirty: true });
        
        const currentVal = getValues("value");
        const valToSet = (currentVal === '' || currentVal === undefined || isNaN(Number(currentVal))) ? lastValidInputValue : Number(currentVal);
        
        // Do not set value for presets
        // if (String(valToSet) !== String(currentVal)) {
        //  setValue("value", valToSet, { shouldValidate: true, shouldDirty: true });
        // }


        Promise.resolve().then(() => {
            const currentVals = getValues();
            const result = convertUnits({...currentVals, value: valToSet, category: presetCategory, fromUnit: finalFromUnit, toUnit: finalToUnit });
            setConversionResult(result);
            focusFromValueInput();
        });
    });
  }, [setValue, getValues, convertUnits, lastValidInputValue, resetFinderInput, focusFromValueInput]);

  const internalApplyHistorySelect = React.useCallback((item: ConversionHistoryItem) => {
    resetFinderInput();
    const { category, fromUnit, toUnit, fromValue } = item;

    setValue("category", category, { shouldValidate: true, shouldDirty: true });

    Promise.resolve().then(() => {
        const availableUnits = getUnitsForCategory(category);
        const fromUnitValid = availableUnits.some(u => u.symbol === fromUnit);
        const toUnitValid = availableUnits.some(u => u.symbol === toUnit);

        const finalFromUnit = fromUnitValid ? fromUnit : availableUnits[0]?.symbol || "";
        let finalToUnit = (toUnitValid && toUnit !== finalFromUnit) ? toUnit : (availableUnits.find(u => u.symbol !== finalFromUnit)?.symbol || finalFromUnit);
        if (finalFromUnit === finalToUnit && availableUnits.length > 1) {
             finalToUnit = availableUnits.find(u=> u.symbol !== finalFromUnit)?.symbol || availableUnits[0]?.symbol || "";
        }

        reset({
            category: category,
            fromUnit: finalFromUnit,
            toUnit: finalToUnit,
            value: fromValue,
        });
        setLastValidInputValue(fromValue);

        const absToValue = Math.abs(item.toValue);
        const historyValueForcesScientific = (absToValue > 1e9 || (absToValue < 1e-7 && absToValue !== 0));

        if (historyValueForcesScientific) {
            // formatNumber shows this value in scientific notation by itself; setting numberFormat
            // here would make every later result scientific too.
            setIsNormalFormatDisabled(true);
        } else {
            setNumberFormat('normal');
            setIsNormalFormatDisabled(false);
        }

        Promise.resolve().then(() => {
           const newResult = convertUnits({...getValues(), category });
           setConversionResult(newResult);
          });
    });
  }, [setValue, reset, getValues, convertUnits, resetFinderInput]);


  const focusFinderInput = React.useCallback(() => {
    finderAutoFocusRequestedRef.current = true;
    setShouldAutoFocusFinder(true);
  }, []);

  useImperativeHandle(ref, () => ({
    handlePresetSelect: internalHandlePresetSelect,
    applyHistorySelect: internalApplyHistorySelect,
    focusFinder: focusFinderInput,
    setHistoricalDate: (date: Date | undefined) => {
      setSelectedFxDate(date);
      setIsHistoricalMode(!!date);
    },
  }));


  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const currencyRatesReady = !pairNeedsRates || Boolean(fxRates) || Boolean(fxErrorRef.current);
  const showPlaceholder = rhfValue === undefined || rhfFromUnit === '' || !conversionResult || String(rhfValue).trim() === '' || String(rhfValue) === '-' || !currencyRatesReady;
  const inputNumericValue = React.useMemo(() => {
    if (rhfValue === undefined || rhfValue === null) {
      return null;
    }
    const trimmed = String(rhfValue).trim();
    if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
      return null;
    }
    const numeric = Number(trimmed);
    return Number.isFinite(numeric) ? numeric : null;
  }, [rhfValue]);
  const formatFormulaValue = React.useCallback(
    (value: number) => formatFormulaNumber(value, precisionMode),
    [precisionMode],
  );
  // FX rates use significant digits (6 rounded, 10 full), like PairConverter, so small cross
  // rates such as IDR -> EUR don't collapse to 0.0001.
  const formatFxRate = React.useCallback(
    (rate: number) => formatSignificant(rate, precisionMode === 'full' ? 10 : 6),
    [precisionMode],
  );
  React.useEffect(() => {
    if (!showPlaceholder) return;
    if (textCopyState !== 'idle') {
      setTextCopyState('idle');
    }
    if (rateCopyState !== 'idle') {
      setRateCopyState('idle');
    }
    if (resultCopyState !== 'idle') {
      setResultCopyState('idle');
    }
  }, [showPlaceholder, textCopyState, rateCopyState, resultCopyState]);

  const {
    formattedString: formattedResultString,
    actualFormatUsed,
    scientificReason,
    roundedValue: roundedResultValue,
  } = React.useMemo(() => {
    return showPlaceholder || !conversionResult
      ? { formattedString: '-', actualFormatUsed: numberFormat, scientificReason: null, roundedValue: undefined }
      : formatNumber(conversionResult.value, numberFormat, inputPrecisionHint, precisionMode);
  }, [showPlaceholder, conversionResult, numberFormat, inputPrecisionHint, precisionMode]);

  // Feet and inches beside an amount in ft or in: "74.8031 in (6 ft 2.8 in)".
  const fromFeetInches = showPlaceholder ? null : feetInchesReading(rhfCategory, rhfFromUnit, Number(rhfValue));
  const toFeetInches = showPlaceholder || !conversionResult ? null : feetInchesReading(rhfCategory, rhfToUnit, conversionResult.value);

  React.useEffect(() => {
      handleActualFormatChange(actualFormatUsed, scientificReason);
  }, [actualFormatUsed, scientificReason, handleActualFormatChange]);

  React.useEffect(() => {
    setResultCopyState((state) => (state === 'success' ? 'idle' : state));
  }, [rhfCategory, rhfFromUnit, rhfToUnit, formattedResultString, rhfValue]);

  React.useEffect(() => {
    setTextCopyState((state) => (state === 'success' ? 'idle' : state));
  }, [rhfCategory, rhfFromUnit, rhfToUnit, formattedResultString, rhfValue, showPlaceholder]);

  const prevCalculatorOpenRef = React.useRef(isCalculatorOpen);
  React.useEffect(() => {
    if (prevCalculatorOpenRef.current && !isCalculatorOpen) {
      setFromCalcHover(false);
      setFromCalcButtonFocused(false);
      setFromFieldFocused(false);
    }
    prevCalculatorOpenRef.current = isCalculatorOpen;
  }, [isCalculatorOpen]);

  // 1 from = rate × to, at the loaded rates (the cross through EUR, or the BTC price × the ECB rate).
  const resolveCurrencyPairRate = React.useCallback((): number | null => {
    if (!pairNeedsRates || !fxRates || !rhfFromUnit || !rhfToUnit) return null;
    if (rhfFromUnit === rhfToUnit) return 1;
    return convertNumericValue(rhfCategory as UnitCategory, rhfFromUnit, rhfToUnit, 1, {
      base: (fxRates.base ?? 'EUR') as CurrencyCode,
      rates: fxRates.rates,
    });
  }, [fxRates, pairNeedsRates, rhfCategory, rhfFromUnit, rhfToUnit]);

  const generalFormula = React.useMemo(() => {
    if (!rhfCategory || !currentFromUnit || !currentToUnit) {
      return null;
    }

    if (pairNeedsRates) {
      const pairRate = resolveCurrencyPairRate();
      if (pairRate === null) return null;
      const dateNote = !isBtcRatesPair && fxRates?.date ? ` (ECB/Frankfurter ${fxRates.date})` : '';
      return `${currentToUnit.symbol} = ${currentFromUnit.symbol} × ${formatFxRate(pairRate)}${dateNote}`;
    }

    // "g = kg × 1,000", "MB = B ÷ 1024^2", "°F = °C × 9/5 + 32", "mi/kWh = 100 ÷ (kWh/100mi)".
    return buildConversionFormula(
      formulaRelation,
      currentFromUnit.symbol,
      currentToUnit.symbol,
      formatFormulaValue,
      rhfCategory as UnitCategory,
    );
  }, [rhfCategory, currentFromUnit, currentToUnit, formulaRelation, formatFormulaValue, formatFxRate, resolveCurrencyPairRate, fxRates?.date, isBtcRatesPair, pairNeedsRates]);

  const dynamicFormula = React.useMemo(() => {
    if (
      showPlaceholder ||
      !conversionResult ||
      !currentFromUnit ||
      !currentToUnit ||
      inputNumericValue === null
    ) {
      return null;
    }

    const inputFormatted = formatFromValue(inputNumericValue, precisionMode);
    if (pairNeedsRates) {
      const pairRate = resolveCurrencyPairRate();
      const dateNote = !isBtcRatesPair && fxRates?.date ? ` (ECB/Frankfurter ${fxRates.date})` : '';
      if (pairRate !== null) {
        return `${inputFormatted} ${currentFromUnit.symbol} × ${formatFxRate(pairRate)} = ${formattedResultString} ${currentToUnit.symbol}${dateNote}`;
      }
      return `${inputFormatted} ${currentFromUnit.symbol} = ${formattedResultString} ${currentToUnit.symbol}${dateNote}`;
    }

    // "5 kg × 1,000 = 5,000 g", "(50 °F - 32) × 5/9 = 10 °C", "100 ÷ (4 kWh/100mi) = 25 mi/kWh".
    return (
      buildWorkedFormula(
        formulaRelation,
        currentFromUnit.symbol,
        currentToUnit.symbol,
        inputFormatted,
        formattedResultString,
        formatFormulaValue,
        rhfCategory as UnitCategory,
      ) ?? `${inputFormatted} ${currentFromUnit.symbol} = ${formattedResultString} ${currentToUnit.symbol}`
    );
  }, [
    showPlaceholder,
    conversionResult,
    currentFromUnit,
    currentToUnit,
    inputNumericValue,
    formulaRelation,
    precisionMode,
    formattedResultString,
    formatFormulaValue,
    formatFxRate,
    rhfCategory,
    resolveCurrencyPairRate,
    fxRates?.date,
    isBtcRatesPair,
    pairNeedsRates,
  ]);

  const handleCopyTextualResult = React.useCallback(async () => {
    const currentRawFormValue = getValues("value");
    const numericFromValue = Number(currentRawFormValue);

    const textToCopy = showPlaceholder || !conversionResult
      ? ''
      : numbers.text(`${formatFromValue(numericFromValue, precisionMode)} ${rhfFromUnit} = ${formattedResultString} ${rhfToUnit}`);

    if (!textToCopy) return;

    const copied = await copyTextToClipboard(textToCopy);
    if (copied) {
      setTextCopyState('success');
      if (
        rhfCategory &&
        conversionResult &&
        isFinite(numericFromValue) &&
        String(currentRawFormValue).trim() !== '' &&
        String(currentRawFormValue).trim() !== '-'
      ) {
        addHistoryItem({
          category: rhfCategory,
          fromValue: numericFromValue,
          fromUnit: rhfFromUnit,
          toValue: conversionResult.value,
          toUnit: rhfToUnit,
          meta: pairNeedsRates && fxRates
            ? { kind: 'currency-fx-date', fxDateKey: fxRates.date, isHistorical: isHistoricalMode }
            : undefined,
        });
      }
    } else {
      toast({
        title: t('Copy Failed'),
        description: t('Clipboard access is blocked. Please copy the text manually.'),
        variant: "destructive",
      });
    }
  }, [
    showPlaceholder,
    conversionResult,
    formattedResultString,
    rhfToUnit,
    rhfFromUnit,
    getValues,
    toast,
    rhfCategory,
    precisionMode,
    fxRates,
    isHistoricalMode,
    t,
    numbers,
    pairNeedsRates,
  ]);

  const formulaContentNode = React.useMemo(() => {
    if (!generalFormula && !dynamicFormula) {
      return (
        <p className="text-xs text-muted-foreground">
          {t('Formula is not available for this conversion.')}
        </p>
      );
    }
    return (
      <div className="space-y-2 text-xs text-muted-foreground">
        {generalFormula && (
          <p className="text-sm font-semibold text-foreground">{numbers.text(generalFormula)}</p>
        )}
        {dynamicFormula && (
          <p>{numbers.text(dynamicFormula)}</p>
        )}
      </div>
    );
  }, [generalFormula, dynamicFormula, t, numbers]);
  const formulaTabContent = React.useMemo(() => {
    const isCurrencyLoading = pairNeedsRates && (isFetchingFx || !fxRates);

    if (isCurrencyLoading) {
      return (
        <div className="rounded-xl border border-border/60 bg-[hsl(var(--control-background))] px-3 py-3 md:px-2.5 md:py-2.5">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t('Formula')}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span>{t('Updating FX rates…')}</span>
            <div className="h-1 w-20 overflow-hidden rounded-full bg-border/60">
              <div className="h-full w-1/2 animate-pulse bg-primary/70" />
            </div>
          </div>
          <div className="mt-3 space-y-2">
            <div className="h-3 w-28 animate-pulse rounded bg-border/60" />
            <div className="h-3 w-36 animate-pulse rounded bg-border/60" />
          </div>
        </div>
      );
    }

    if (showPlaceholder || !conversionResult || !rhfCategory || !rhfFromUnit || !rhfToUnit) {
      return (
        <p className="text-sm text-muted-foreground">
          {t('Enter a value and pick both units to see the formula.')}
        </p>
      );
    }

    let rateLine: React.ReactNode = null;
    if (pairNeedsRates && currentFromUnit && currentToUnit) {
      const pairRate = resolveCurrencyPairRate();
      if (pairRate !== null) {
        const rateString = numbers.text(`1 ${currentFromUnit.symbol} = ${formatFxRate(pairRate)} ${currentToUnit.symbol}`);
        rateLine = (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-foreground">
            <span className="text-muted-foreground">{t('Rate:')}</span>
            <span className="font-semibold">{rateString}</span>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextToClipboard(rateString);
                if (ok) {
                  setRateCopyState('success');
                  if (rateCopyResetRef.current) {
                    clearTimeout(rateCopyResetRef.current);
                  }
                  rateCopyResetRef.current = setTimeout(() => setRateCopyState('idle'), 1000);
                } else {
                  toast({
                    title: t('Copy Failed'),
                    description: t('Clipboard access is blocked. Please copy the text manually.'),
                    variant: "destructive",
                  });
                }
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              aria-label={t('Copy FX rate')}
            >
              {rateCopyState === 'success' ? (
                <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        );
      }
    }

    return (
      <div className="rounded-xl border border-border/60 bg-[hsl(var(--control-background))] px-3 py-3 md:px-2.5 md:py-2.5">
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {t('Formula')}
        </div>
        {formulaContentNode}
        {rateLine}
      </div>
    );
  }, [
    conversionResult,
    formulaContentNode,
    rhfCategory,
    rhfFromUnit,
    rhfToUnit,
    currentFromUnit,
    currentToUnit,
    resolveCurrencyPairRate,
    formatFxRate,
    rateCopyState,
    showPlaceholder,
    isFetchingFx,
    fxRates,
    toast,
    t,
    numbers,
    pairNeedsRates,
  ]);

  const sourcesTabContent = React.useMemo(() => {
    if (conversionSources.length === 0) return null;
    return (
      <ul className="space-y-3 text-xs text-muted-foreground">
        {conversionSources.map((source) => (
          <ConversionSourceItem key={source.id} source={source} linkClassName="text-primary-text" />
        ))}
      </ul>
    );
  }, [conversionSources]);

  const formattingTabContent = React.useMemo(() => (
    <div className="space-y-6 text-sm text-foreground">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{t('Result format')}</p>
        <RadioGroup
          name="result-format"
          // While a result needs scientific notation, show that option as the one in use.
          value={isNormalFormatDisabled ? 'scientific' : numberFormat}
          onValueChange={(value: string) => {
            setNumberFormat(value as NumberFormat);
            handleActualFormatChange(value as NumberFormat, 'user_choice');
          }}
          className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-start"
          aria-label={t('Choose number format for the result')}
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem
              value="normal"
              id="format-normal"
              disabled={isNormalFormatDisabled}
            />
            <Label
              htmlFor="format-normal"
              className={cn(
                'cursor-pointer rounded-md px-2 py-1 text-sm font-medium transition',
                isNormalFormatDisabled ? 'cursor-not-allowed text-muted-foreground' : 'hover:text-primary-text',
              )}
            >
              {t('Normal (e.g., 1,234.56)')}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="scientific" id="format-scientific" />
            <Label htmlFor="format-scientific" className="cursor-pointer rounded-md px-2 py-1 text-sm font-medium transition hover:text-primary-text">{t('Scientific (e.g., 1.23E+6)')}</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{t('Precision')}</p>
        <RadioGroup
          name="precision-mode"
          value={precisionMode}
          onValueChange={(value: string) => setPrecisionMode(value as PrecisionMode)}
          className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-start"
          aria-label={t('Choose precision mode')}
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="rounded" id="precision-rounded" />
            <Label htmlFor="precision-rounded" className="cursor-pointer rounded-md px-2 py-1 text-sm font-medium transition hover:text-primary-text">
              {t('Rounded (readable)')}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="full" id="precision-full" />
            <Label htmlFor="precision-full" className="cursor-pointer rounded-md px-2 py-1 text-sm font-medium transition hover:text-primary-text">
              {t('Full precision')}
            </Label>
          </div>
        </RadioGroup>
        <p className="text-xs text-muted-foreground">
          {t('Rounded shows up to four decimals for clarity; Full precision shows the raw computed value when available.')}
        </p>
      </div>
    </div>
  ), [numberFormat, precisionMode, isNormalFormatDisabled, handleActualFormatChange, t]);

  // A value in another unit of the category, formatted as the result box formats results.
  const convertForDisplay = React.useCallback(
    (category: UnitCategory, fromUnit: string, toUnit: string, value: number, precisionHint: number | null) => {
      if (pairUsesLiveRates(category, fromUnit, toUnit) && !fxRates) return null;
      const fxContext = fxRates ? { base: fxRates.base as CurrencyCode, rates: fxRates.rates } : undefined;
      const converted = convertUnitsDetailed({ category, fromUnit, toUnit, value, fxContext });
      if (!converted || !Number.isFinite(converted.value)) return null;
      return formatNumber(converted.value, numberFormat, precisionHint, precisionMode).formattedString;
    },
    [fxRates, numberFormat, precisionMode],
  );

  // "All units": the current value in every other unit of the category; picking one makes it the
  // target (as the To menu does). Same numbers as the finder's "All units" list.
  const allUnitsTabContent = React.useMemo(() => {
    if (showPlaceholder || !conversionResult || !rhfCategory || rhfCategory === 'SI Prefixes' || !rhfFromUnit) {
      return null;
    }
    const value = Number(rhfValue);
    if (!Number.isFinite(value)) return null;
    const rows = getUnitsForCategory(rhfCategory)
      .filter((unit) => unit.symbol !== rhfFromUnit)
      .map((unit) => ({
        unit,
        text: convertForDisplay(rhfCategory, rhfFromUnit, unit.symbol, value, inputPrecisionHint),
      }))
      .filter((row): row is { unit: (typeof row)['unit']; text: string } => row.text !== null);
    if (rows.length === 0) return null;
    return (
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground">
          {t('{value} {unit} in every other unit. Pick one to convert to it.', {
            value: numbers.text(formatFromValue(value, precisionMode)),
            unit: rhfFromUnit,
          })}
        </p>
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {rows.map(({ unit, text }) => (
            <button
              key={unit.symbol}
              type="button"
              aria-pressed={unit.symbol === rhfToUnit}
              onClick={() => handleToUnitMenuSelect(rhfCategory, unit.symbol)}
              className={cn(
                'flex min-w-0 items-baseline justify-between gap-3 rounded-lg border border-transparent px-3 py-2 text-left text-sm transition hover:border-border/60 hover:bg-primary/5',
                unit.symbol === rhfToUnit && 'border-primary/40 bg-primary/10',
              )}
            >
              <span className="min-w-0 truncate">
                <span className="font-semibold tabular-nums text-foreground">{numbers.text(text)}</span>{' '}
                <span className="text-muted-foreground">{unit.symbol}</span>
              </span>
              <span className="shrink-0 truncate text-xs text-muted-foreground">{names.unit(rhfCategory, unit.symbol, unit.name)}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }, [
    showPlaceholder,
    conversionResult,
    rhfCategory,
    rhfFromUnit,
    rhfToUnit,
    rhfValue,
    convertForDisplay,
    inputPrecisionHint,
    precisionMode,
    handleToUnitMenuSelect,
    t,
    names,
    numbers,
  ]);

  const resultTabs = React.useMemo<AccordionTabItem[]>(() => {
    const tabs: AccordionTabItem[] = [
      {
        id: 'formula',
        label: t('Formula'),
        content: formulaTabContent,
      },
    ];

    if (allUnitsTabContent) {
      tabs.push({
        id: 'all-units',
        label: t('All units'),
        content: allUnitsTabContent,
      });
    }

    if (sourcesTabContent) {
      tabs.push({
        id: 'sources',
        label: t('Sources'),
        content: sourcesTabContent,
      });
    }

    tabs.push({
      id: 'formatting',
      label: t('Formatting'),
      content: formattingTabContent,
    });

    return tabs;
  }, [formulaTabContent, allUnitsTabContent, sourcesTabContent, formattingTabContent, t]);

 const handleSwapClick = React.useCallback(() => {
    const currentFromUnit = getValues("fromUnit");
    const currentToUnit = getValues("toUnit");
    const currentFromValueString = String(getValues("value"));
    let newInputValue: number | undefined;

    if (conversionResult && isFinite(conversionResult.value)) {
      newInputValue =
        roundedResultValue !== undefined && isFinite(roundedResultValue)
          ? roundedResultValue
          : conversionResult.value;
    } else if (currentFromValueString.trim() !== '' && !Number.isNaN(Number(currentFromValueString))) {
      newInputValue = Number(currentFromValueString);
    } else {
      newInputValue = lastValidInputValue;
    }

    const normalizedValue = normalizeNumericInputValue(newInputValue);
    const valueForForm =
      typeof normalizedValue === 'number'
        ? normalizedValue
        : typeof newInputValue === 'number'
          ? newInputValue
          : '';
    setValue("value", valueForForm, { shouldValidate: true, shouldDirty: true });
    if (newInputValue !== undefined) {
      setLastValidInputValue(newInputValue);
    }
    setValue("fromUnit", currentToUnit, { shouldValidate: true });
    setValue("toUnit", currentFromUnit, { shouldValidate: true });

    setIsSwapped((prev) => !prev);
  }, [getValues, conversionResult, roundedResultValue, lastValidInputValue, normalizeNumericInputValue, setValue]);

  React.useEffect(() => {
    if (!hasAppliedHighlightRef.current) {
      hasAppliedHighlightRef.current = true;
      return;
    }
    if (showPlaceholder) {
      return;
    }
    if (resultHighlightTimeoutRef.current) {
      clearTimeout(resultHighlightTimeoutRef.current);
      resultHighlightTimeoutRef.current = null;
    }
    setResultHighlightPulse(true);
    resultHighlightTimeoutRef.current = setTimeout(() => {
      setResultHighlightPulse(false);
      resultHighlightTimeoutRef.current = null;
    }, 1000);
  }, [formattedResultString, rhfFromUnit, rhfToUnit, rhfCategory, showPlaceholder]);

  React.useEffect(() => {
    return () => {
      if (resultHighlightTimeoutRef.current) {
        clearTimeout(resultHighlightTimeoutRef.current);
      }
      if (rateCopyResetRef.current) {
        clearTimeout(rateCopyResetRef.current);
      }
    };
  }, []);

  const handleCopy = React.useCallback(async () => {
    const currentRawFormValue = getValues("value");
    const numericFromValue = Number(currentRawFormValue);

    const textToCopy = showPlaceholder || !conversionResult ? '' : numbers.text(`${formattedResultString} ${rhfToUnit}`);
    if (!textToCopy) return;

    const copied = await copyTextToClipboard(textToCopy);
    if (copied) {
        setResultCopyState('success');
        if (
            rhfCategory &&
            conversionResult &&
            isFinite(numericFromValue) &&
            String(currentRawFormValue).trim() !== '' && String(currentRawFormValue).trim() !== '-'
        ) {
            addHistoryItem({
                category: rhfCategory,
                fromValue: numericFromValue,
                fromUnit: rhfFromUnit,
                toValue: conversionResult.value,
                toUnit: rhfToUnit,
                meta: pairNeedsRates && fxRates
                  ? { kind: 'currency-fx-date', fxDateKey: fxRates.date, isHistorical: isHistoricalMode }
                  : undefined,
            });
        }
    } else {
        toast({
            title: t('Copy Failed'),
            description: t('Clipboard access is blocked. Please copy the text manually.'),
            variant: "destructive",
        });
    }
  }, [showPlaceholder, conversionResult, formattedResultString, rhfToUnit, toast, rhfCategory, rhfFromUnit, getValues, fxRates, isHistoricalMode, t, numbers, pairNeedsRates]);


  const handleSaveToFavoritesInternal = React.useCallback(() => {
    if (!rhfCategory || !rhfFromUnit || !rhfToUnit) {
      toast({
        title: t('Cannot Save Favorite'),
        description: t('Please select a category and both units before saving.'),
        variant: "destructive",
        duration: 2000,
      });
      return;
    }

    if (onSaveFavoriteProp) {
      const currentCategoryUnits = getUnitsForCategory(rhfCategory);
      const fromUnitDetails = currentCategoryUnits.find(u => u.symbol === rhfFromUnit);
      const toUnitDetails = currentCategoryUnits.find(u => u.symbol === rhfToUnit);

      const fromUnitName = fromUnitDetails?.name || rhfFromUnit;
      const toUnitName = toUnitDetails?.name || rhfToUnit;
      const favoriteName = `${fromUnitName} to ${toUnitName}`;

      onSaveFavoriteProp({
        category: rhfCategory,
        fromUnit: rhfFromUnit,
        toUnit: rhfToUnit,
        name: favoriteName,
      });
      toast({
        title: t('Favorite Saved!'),
        description: t('"{name}" added to your favorites.', {
          name: t('{from} to {to}', {
            from: names.unit(rhfCategory, rhfFromUnit, fromUnitName),
            to: names.unit(rhfCategory, rhfToUnit, toUnitName),
          }),
        }),
        variant: "success",
        duration: 2000,
      });
    }
  }, [rhfCategory, rhfFromUnit, rhfToUnit, onSaveFavoriteProp, toast, t, names]);

  const handleToggleFavoriteInternal = React.useCallback(() => {
    if (!onToggleFavorite || !rhfCategory || !rhfFromUnit || !rhfToUnit) {
      handleSaveToFavoritesInternal();
      return;
    }

    const fromName = getUnitDisplayName(rhfCategory, rhfFromUnit);
    const toName = getUnitDisplayName(rhfCategory, rhfToUnit);

    onToggleFavorite({
      category: rhfCategory as UnitCategory,
      fromUnit: rhfFromUnit,
      toUnit: rhfToUnit,
      name: `${fromName} to ${toName}`,
    });
  }, [onToggleFavorite, rhfCategory, rhfFromUnit, rhfToUnit, handleSaveToFavoritesInternal, getUnitDisplayName]);

  const resultBanner = React.useMemo(() => {
    const isCurrencyLoading = pairNeedsRates && (isFetchingFx || !fxRates);

    if (isCurrencyLoading) {
      return (
        <div className="rounded-xl border border-dashed border-border/60 bg-[hsl(var(--control-background))] px-4 py-5 text-sm text-muted-foreground">
          <div className="mb-3 h-3 w-28 animate-pulse rounded bg-border/60" />
          <div className="mb-4 h-6 w-48 animate-pulse rounded bg-border/60" />
          <div className="flex items-center gap-2 text-[11px]">
            <span>{t('Updating FX rates…')}</span>
            <div className="h-1 w-20 overflow-hidden rounded-full bg-border/60">
              <div className="h-full w-1/2 animate-pulse bg-primary/70" />
            </div>
          </div>
        </div>
      );
    }

    if (showPlaceholder || !conversionResult || !rhfCategory || !rhfFromUnit || !rhfToUnit) {
      return (
        <div className="rounded-xl border border-dashed border-border/60 bg-[hsl(var(--control-background))] px-3 py-3 text-sm text-muted-foreground">
          {t('Enter a value and pick both units to see the result.')}
        </div>
      );
    }

    const fromUnitFull = getUnitDisplayName(rhfCategory, rhfFromUnit) ?? rhfFromUnit;
    const toUnitFull = getUnitDisplayName(rhfCategory, rhfToUnit) ?? rhfToUnit;
    const toTitleCase = (val: string) =>
      val.replace(/\b([a-z])/g, (match) => match.toUpperCase());
    // Currency names as names ("US Dollar"), in Currency and among Bitcoin's currencies.
    const isCurrencyName = (symbol: string) => rhfCategory === 'Currency' || (isBtcRatesPair && isCurrencyCode(symbol));
    const fromUnitDisplay =
      isCurrencyName(rhfFromUnit) ? toTitleCase(fromUnitFull) : fromUnitFull;
    const toUnitDisplay =
      isCurrencyName(rhfToUnit) ? toTitleCase(toUnitFull) : toUnitFull;
    const formatUnitLabel = (name: string, symbol: string, count: number) => {
      // Another language: the unit's own form for the amount ("5 kilogramów", "2 stopnie Celsjusza").
      if (locale !== 'en' && name !== symbol) {
        return names.unitForCount(rhfCategory, symbol, getUnitDisplayName(rhfCategory, symbol), count);
      }
      if (isCurrencyName(symbol)) {
        return toTitleCase(name);
      }
      // A symbol standing in for a unit without a name stays as it is.
      if (name === symbol) return name;

      // Temperatures read "degrees Celsius" (Kelvin isn't "degrees"); other units with a degree
      // sign or "kelvin" in them (Δ°F, BTU/(h·ft·°F), the angle's degree) use their own names.
      if (rhfCategory === 'Temperature') {
        return name === 'Kelvin' ? name : `${Math.abs(count) === 1 ? 'degree' : 'degrees'} ${name}`;
      }

      // Default: plural unless it's exactly 1, as it reads mid-sentence ("14,786.7648 cubic
      // millimeters", "1 tablespoon (US)", "3 feet", "2 British thermal units")
      return unitNameInSentence(unitNameForCount(name, count));
    };
    const numericCount = Number(rhfValue ?? 0);
    const fromUnitLabel = `(${rhfFromUnit}) ${formatUnitLabel(fromUnitDisplay || rhfFromUnit, rhfFromUnit, numericCount)}`;
    // The result counted as it's shown: a value displayed as "1" reads "1 meter", not "1 meters"
    const displayedResult = Number(formattedResultString.replace(/,/g, ''));
    const toUnitLabel = `(${rhfToUnit}) ${formatUnitLabel(toUnitDisplay || rhfToUnit, rhfToUnit, displayedResult)}`;
    const textualResultString =
      conversionResult && rhfValue !== undefined
        ? `${formatFromValue(Number(rhfValue), precisionMode)} ${fromUnitLabel} = ${formattedResultString} ${toUnitLabel}`
        : '';

    return (
      <div className="relative">
        {(onSaveFavoriteProp || hasToggleFavorites) && (
          <div className="absolute right-3 top-3 z-[2]">
            <button
              key={`fav-${rhfCategory}-${rhfFromUnit}-${rhfToUnit}-${activeFavorite ? 'active' : 'inactive'}`}
              type="button"
              onClick={hasToggleFavorites ? () => handleToggleFavoriteInternal() : handleSaveToFavoritesInternal}
              disabled={finalSaveDisabled || showPlaceholder}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-full text-amber-500 transition-all duration-300 disabled:text-muted-foreground disabled:hover:bg-transparent group/fav",
              )}
              aria-label={favoriteButtonLabel}
            >
              <Star
                key={activeFavorite ? 'filled' : 'empty'}
                className={cn(
                  'h-4 w-4 flex-shrink-0',
                  activeFavorite
                    ? 'fill-amber-400 text-amber-500'
                    : !finalSaveDisabled && !showPlaceholder
                      ? 'group-hover/fav:fill-amber-300 group-hover/fav:text-amber-500 text-amber-500'
                      : 'text-muted-foreground',
                )}
              />
            </button>
          </div>
        )}

        {currentConversionPairUrl && (
          <Link
            href={currentConversionPairUrl}
            className="group/details absolute right-3 bottom-4 flex h-8 flex-row-reverse items-center gap-1.5 rounded-full px-2 text-[11px] font-medium text-primary-text transition-all duration-400 hover:text-primary-text/80"
            aria-label={t('Open detailed conversion page')}
            style={{ zIndex: 2 }}
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-[11px] text-muted-foreground transition-all duration-400 ease-out group-hover/details:max-w-[72px] group-hover/details:pr-1 md:inline">
              {t('Details')}
            </span>
          </Link>
        )}

        <div
          className={cn(
            "group relative flex flex-wrap items-center gap-5 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-5 py-6 pr-14 transition-colors duration-700 overflow-hidden sm:gap-6 min-h-[112px]",
            resultHighlightPulse &&
              'border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-[hsl(var(--control-background))] dark:text-primary'
          )}
        >
          <div className="flex flex-1 flex-col gap-1 text-left">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span>
                {numbers.text(formatFromValue(Number(rhfValue), precisionMode))} {fromUnitLabel}
                {fromFeetInches && <FeetInches text={numbers.text(fromFeetInches)} />}
              </span>
              <span> {t('equals')}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-2xl font-semibold leading-tight text-primary">
              <span className="text-primary">
                {numbers.text(formattedResultString)}
                <span className="ml-2 text-lg text-foreground">{toUnitLabel}</span>
                {toFeetInches && <FeetInches text={numbers.text(toFeetInches)} className="text-lg" />}
              </span>
              <button
                type="button"
                onClick={handleCopyTextualResult}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition hover:text-primary disabled:text-muted-foreground disabled:hover:bg-transparent"
                aria-label={t('Copy textual result to clipboard')}
                disabled={!textualResultString}
              >
                {textCopyState === 'success' ? (
                  <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {pairNeedsRates && fxRateDateMessage && (
              <div className="flex flex-col gap-3 pb-2 text-xs font-normal text-muted-foreground">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-normal">{fxRateDateMessage}</span>
                  <DatePicker
                    date={selectedFxDate}
                    onDateChange={(date) => {
                      if (!date) {
                        setSelectedFxDate(undefined);
                        setIsHistoricalMode(false);
                        setFxRates(null);
                        fetchFxRates(undefined, true);
                        onDateChange?.(undefined);
                      } else {
                        const todayKey = new Date().toISOString().split('T')[0];
                        const pickedKey = date.toISOString().split('T')[0];
                        if (pickedKey === todayKey) {
                          setSelectedFxDate(undefined);
                          setIsHistoricalMode(false);
                          setFxRates(null);
                          fetchFxRates(undefined, true);
                          onDateChange?.(undefined);
                        } else {
                          setIsHistoricalMode(true);
                          setSelectedFxDate(date);
                          setFxRates(null);
                          fetchFxRates(date, true);
                          onDateChange?.(date);
                        }
                      }
                    }}
                    minDate={firstRateDate(isBtcRatesPair)}
                    maxDate={new Date()}
                    placeholder={t('Pick date')}
                    className="h-7 text-xs"
                  />
                </div>
                {isFetchingFx && (
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>{t('Updating rates…')}</span>
                    <div className="h-1 w-20 overflow-hidden rounded-full bg-border/60">
                      <div className="h-full w-1/2 animate-pulse bg-primary/70" />
                    </div>
                  </div>
                )}
                {rhfFromUnit && rhfToUnit && (
                  <div className="flex flex-wrap items-center gap-2">
                    <FxSparkline
                      key={`${rhfFromUnit}-${rhfToUnit}`}
                      from={rhfFromUnit}
                      to={rhfToUnit}
                      className="h-10"
                      linkUrl={currentConversionPairUrl ? `${currentConversionPairUrl}#converter` : undefined}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
          </div>
        </div>
    );
  }, [
    conversionResult,
    currentConversionPairUrl,
    fromFeetInches,
    toFeetInches,
    formattedResultString,
    handleCopyTextualResult,
    precisionMode,
    resultHighlightPulse,
    activeFavorite,
    favoriteButtonLabel,
    finalSaveDisabled,
    handleSaveToFavoritesInternal,
    handleToggleFavoriteInternal,
    getUnitDisplayName,
    hasToggleFavorites,
    onSaveFavoriteProp,
    rhfCategory,
    rhfFromUnit,
    rhfToUnit,
    rhfValue,
    showPlaceholder,
    textCopyState,
    fetchFxRates,
    fxRateDateMessage,
    fxRates,
    isFetchingFx,
    onDateChange,
    selectedFxDate,
    t,
    names,
    numbers,
    locale,
    isBtcRatesPair,
    pairNeedsRates,
  ]);

  const screenReaderText = showPlaceholder
    ? (rhfValue !== undefined && rhfFromUnit
        ? t('Waiting for conversion of {value} {unit}', { value: numbers.text(formatFromValue(Number(rhfValue), precisionMode)), unit: rhfFromUnit })
        : t('Enter a value and select units to convert'))
    : numbers.text(`${formatFromValue(Number(rhfValue), precisionMode)} ${rhfFromUnit} = ${formattedResultString} ${rhfToUnit}`);

  const handleCalculatorValueSent = (valueFromCalculator: string) => {
    const numericValue = parseFloat(valueFromCalculator);
    if (!isNaN(numericValue)) {
      setValue("value", numericValue, { shouldValidate: true, shouldDirty: true });
      setLastValidInputValue(numericValue);
      const currentFormData = getValues();
      const result = convertUnits({ ...currentFormData, value: numericValue });
      setConversionResult(result);
    }
    setIsCalculatorOpen(false); 
  };

return (
  <>
    <GlobalStyles />
      <div className="w-full max-w-none mx-auto px-2 md:px-6">
      <Card
        id="converter"
        className={cn(
          "relative flex h-full w-full flex-col overflow-visible rounded-2xl",
          "border border-transparent bg-transparent shadow-none",
          "sm:border-border/60 sm:bg-card/90 sm:shadow-lg sm:backdrop-blur-sm",
          className
        )}
        aria-labelledby="unit-converter-title"
      >
        <CardContent className={cn("flex flex-grow flex-col px-2 pt-3 pb-3 bg-transparent sm:px-4 sm:py-5")}>
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            {screenReaderText}
          </div>
          <Form {...form}>
            <form onSubmit={handleFormSubmit} className="flex flex-1 flex-col gap-4 sm:gap-6">
              <div className="flex flex-1 flex-col gap-4 sm:gap-6">
                {!hideFinder && (
                  showQuickstart && (
                    <div className="rounded-2xl border border-primary/30 bg-primary/5 px-3 py-3 sm:px-4 sm:py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2">
                          <p className="text-sm font-semibold text-foreground">{t('Quick start')}</p>
                          <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4">
                            <li>
                              {renderTemplate(t('Type a query like {example} in the finder.'), {
                                example: <span className="font-semibold text-foreground">{t('“100 kg to g”')}</span>,
                              })}
                            </li>
                            <li>{t('Pick units from the dropdowns to refine the result.')}</li>
                            <li>{t('Copy results — your history/favorites stay private in your browser.')}</li>
                            <li>{t('Try the browser extension — select any text on any website to convert units instantly.')}</li>
                            <li>{t('Want this on your site? Use the widget builder to embed it.')}</li>
                          </ul>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowQuickstart(false)}
                          className="text-xs text-muted-foreground transition hover:text-foreground"
                          aria-label={t('Dismiss quick start')}
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="mt-3">
                        <Button size="sm" variant="outline" onClick={() => setShowQuickstart(false)}>
                          {t('Got it')}
                        </Button>
                      </div>
                    </div>
                  )
                )}

                {!hideFinder && (
                  <>
                    <FormField
                      control={form.control}
                      name="category"
                      render={() => (
                        <FormItem>
                          <div className="rounded-2xl border border-primary/25 bg-primary/5 px-2 py-2 shadow-lg shadow-primary/10 sm:px-4 sm:py-4">
                            <div className="mb-2 flex items-center gap-2">
                              <Label
                                htmlFor="conversion-search"
                                className="text-xs font-semibold uppercase tracking-[0.25em] text-primary-text"
                              >
                                {t('Conversion finder')}
                              </Label>
                              <TooltipProvider delayDuration={150}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      type="button"
                                      className="hidden h-5 w-5 items-center justify-center rounded-full border border-primary/50 text-primary transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 lg:inline-flex"
                                      aria-label={t('How the conversion finder understands your input')}
                                    >
                                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="bottom"
                                    align="start"
                                    sideOffset={10}
                                    collisionPadding={{ top: 80, bottom: 16, left: 12, right: 12 }}
                                    className="max-w-[320px] whitespace-normal break-words rounded-xl border border-border/60 bg-card/95 px-3 py-2 text-xs leading-relaxed shadow-lg z-[70]"
                                  >
                                    <div className="space-y-2">
                                      <div>
                                        <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                                          {t('Try conversions eg.')}
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => handleFinderExampleSelect(t(finderExamples.value))}
                                            className="rounded-full bg-border/70 px-2 py-0.5 text-[12px] font-medium text-foreground transition hover:bg-primary/10 hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                            aria-label={t('Use {example} in the conversion finder', { example: t(finderExamples.value) })}
                                          >
                                            {t(finderExamples.value)}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleFinderExampleSelect(t(finderExamples.units))}
                                            className="rounded-full bg-border/70 px-2 py-0.5 text-[12px] font-medium text-foreground transition hover:bg-primary/10 hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                            aria-label={t('Use {example} in the conversion finder', { example: t(finderExamples.units) })}
                                          >
                                            {t(finderExamples.units)}
                                          </button>
                                        </div>
                                      </div>
                                      <div>
                                        <p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                                          {t('Or find category eg.')}
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => handleFinderExampleSelect(t(finderExamples.category))}
                                            className="rounded-full bg-border/70 px-2 py-0.5 text-[12px] font-medium text-foreground transition hover:bg-primary/10 hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                            aria-label={t('Use {example} as the category', { example: t(finderExamples.category) })}
                                          >
                                            {t(finderExamples.category)}
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                            <div className="relative">
                              {ComboboxComponent ? (
                                <ComboboxComponent
                                  key={finderVersion}
                                  value={selectedConversionPairValue}
                                  onChange={() => {
                                    // Selection is handled via onParsedConversion; no-op here.
                                  }}
                                  placeholder={t("Type '100 kg to g', unit(s), or a category")}
                                  inputId="conversion-search"
                                  onParsedConversion={handleParsedConversion}
                                  onParseError={handleParseError}
                                  presetQuery={finderPresetQuery}
                                  autoFocusOnMount={shouldAutoFocusFinder}
                                  onAutoFocusComplete={handleFinderAutoFocusComplete}
                                  onNumericValue={handleFinderNumericValue}
                                  previewConversion={convertForDisplay}
                                  prefixIcon={<Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
                                />
                              ) : (
                                <Button
                                  type="button"
                                  id="conversion-search"
                                  variant="outline"
                                  disabled
                                  className="h-11 w-full justify-between rounded-xl border border-border/60 bg-muted px-3 text-left text-sm font-medium text-muted-foreground"
                                  aria-busy="true"
                                >
                                  {t('Loading conversions…')}
                                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-40" aria-hidden="true" />
                                </Button>
                              )}
                            </div>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="rounded-2xl border border-border/40 bg-transparent px-2 py-2 text-center sm:px-4 sm:py-3">
                      <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        {t('OR')}
                      </div>
                      <p className="text-[13px] text-muted-foreground">
                        {t('Enter a value, choose your units, and copy the result instantly.')}
                      </p>
                    </div>
                  </>
                )}

                {rhfCategory && (
                  <div className="flex flex-col gap-4">
                <div className="order-2 grid w-full gap-3 sm:grid-cols-[minmax(0,2fr)_auto_minmax(0,2fr)] xl:grid-cols-[minmax(0,2.5fr)_auto_minmax(0,2.5fr)]">
                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                          {t('From')}
                        </div>
                        <div
                          ref={fromFieldRef}
                          className="grid min-w-0 grid-cols-[minmax(0,1.5fr)_auto] items-stretch rounded-2xl border border-border/60 bg-[hsl(var(--control-background))] shadow-sm transition focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/25 focus-within:ring-offset-2 focus-within:ring-offset-background"
                        >
                          <div
                            className="flex items-stretch border-r border-border/60"
                            onMouseEnter={() => setFromCalcHover(true)}
                            onMouseLeave={() => setFromCalcHover(false)}
                          >
                            <FormField
                              control={form.control}
                              name="value"
                              render={({ field }) => (
                                <FormItem className="flex flex-1 items-stretch space-y-0">
                                  <FormControl>
                                    <Input
                                      id="value-input"
                                      aria-label={t('Value to convert')}
                                      type="text"
                                      inputMode="decimal"
                                      enterKeyHint="done"
                                      placeholder={t('Enter value')}
                                      {...field}
                                      onFocus={() => setFromFieldFocused(true)}
                                      onBlur={() => setFromFieldFocused(false)}
                                      onKeyDown={(e) => {
                                        if (isTouch && e.key === 'Enter') {
                                          e.preventDefault();
                                          e.currentTarget.blur();
                                        }
                                      }}
                                      onChange={(e) => {
                                        // Typed with the language's decimal comma ("1,5"), stored with a dot.
                                        const rawValue = toInputValue(e.target.value, locale);
                                        if (
                                          rawValue === '' ||
                                          rawValue === '-' ||
                                          /^-?\d*\.?\d*([eE][-+]?\d*)?$/.test(rawValue) ||
                                          /^-?\d{1,8}(\.\d{0,7})?([eE][-+]?\d*)?$/.test(rawValue)
                                        ) {
                                          if (/([eE])/.test(rawValue)) {
                                            field.onChange(rawValue);
                                          } else {
                                            const parts = rawValue.split('.');
                                            if (
                                              parts[0].replace('-', '').length <= 8 &&
                                              (parts[1] === undefined || parts[1].length <= 7)
                                            ) {
                                              field.onChange(rawValue);
                                            } else if (parts[0].replace('-', '').length > 8 && parts[1] === undefined) {
                                              field.onChange(rawValue.slice(0, parts[0][0] === '-' ? 9 : 8));
                                            }
                                          }
                                        }
                                      }}
                                      value={toDisplayInput(field.value === undefined ? '' : String(field.value), locale)}
                                      disabled={!rhfFromUnit || !rhfToUnit}
                                      aria-required="true"
                              className="h-11 w-full rounded-none border-0 bg-transparent px-3 text-[1rem] font-semibold text-foreground shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                  </FormControl>
                                </FormItem>
                              )}
                            />
                            {(fromFieldFocused || fromCalcHover || fromCalcButtonFocused) && (
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={() => setIsCalculatorOpen(true)}
                                onMouseEnter={() => setFromCalcHover(true)}
                                onMouseLeave={() => setFromCalcHover(false)}
                                onMouseDown={() => setFromFieldFocused(true)}
                                onFocus={() => setFromCalcButtonFocused(true)}
                                onBlur={() => setFromCalcButtonFocused(false)}
                                className="h-11 w-9 shrink-0 rounded-none text-foreground transition hover:bg-primary/10 hover:text-primary focus-visible:outline-none disabled:text-muted-foreground disabled:hover:bg-transparent"
                                aria-label={t('Open calculator')}
                              >
                                <Calculator className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          <FormField
                            control={form.control}
                            name="fromUnit"
                            render={() => (
                              <FormItem className="min-w-[112px] max-w-[320px] space-y-0">
                                <FormControl>
                                  <DropdownMenu
                                    open={fromMenuOpen}
                                    onOpenChange={(open) => {
                                      setFromMenuOpen(open);
                                      if (open) {
                                        setFromUnitFilter('');
                                        setFromMenuCategory(
                                          rhfCategory && typeof rhfCategory === 'string'
                                            ? (rhfCategory as UnitCategory)
                                            : null,
                                        );
                                        if (isTouch) {
                                          requestAnimationFrame(() => {
                                            fromFieldRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                          });
                                        }
                                      } else {
                                        setFromMenuCategory(null);
                                        setFromUnitFilter('');
                                      }
                                    }}
                                  >
                                    <DropdownMenuTrigger asChild>
                                      <button
                                        ref={fromTriggerRef}
                                        type="button"
                                        className="inline-flex h-11 items-center justify-between gap-2 border-0 bg-transparent px-3 text-left text-sm font-medium text-foreground shadow-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 whitespace-nowrap"
                                        style={{
                                          width: fromTriggerWidth ? `${fromTriggerWidth}px` : undefined,
                                          maxWidth: '100%',
                                        }}
                                      >
                                        {rhfFromUnit && currentFromUnit ? (
                                          <span
                                            className={cn(
                                              'block',
                                              fromUnitHighlight &&
                                                'rounded-md bg-primary/10 px-1 py-0.5 text-primary-text',
                                            )}
                                            title={`${names.unit(rhfCategory, currentFromUnit.symbol, currentFromUnit.name)} (${currentFromUnit.symbol})`}
                                          >
                                            {abbreviateFromTrigger
                                              ? currentFromUnit.symbol
                                              : `${names.unit(rhfCategory, currentFromUnit.symbol, currentFromUnit.name)} (${currentFromUnit.symbol})`}
                                          </span>
                                        ) : (
                                          <span className="text-muted-foreground">{t('Unit')}</span>
                                        )}
                                        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                                      </button>
                                    </DropdownMenuTrigger>
                                    {renderUnitMenuContent('from')}
                                  </DropdownMenu>
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      <div className="flex w-full items-center justify-center pt-6 sm:w-auto">
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={handleSwapClick}
                          disabled={!rhfFromUnit || !rhfToUnit}
                          className="h-12 w-full rounded-[1.75rem] border-0 p-0 text-primary text-base font-semibold transition hover:bg-primary/5 sm:w-14"
                          aria-label={t('Swap units')}
                        >
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className={cn('transition-transform text-primary', isSwapped && 'rotate-180 scale-x-[-1]')}
                            aria-hidden="true"
                          >
                            <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                              <path d="M21 3v5h-5" />
                              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                              <path d="M8 16H3v5" />
                            </g>
                          </svg>
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                          {t('To')}
                        </div>
                        <div
                          ref={toFieldRef}
                          className="grid min-w-0 grid-cols-[minmax(0,1.5fr)_auto] items-stretch rounded-2xl border border-border/60 bg-[hsl(var(--control-background))] shadow-sm transition focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/25 focus-within:ring-offset-2 focus-within:ring-offset-background"
                        >
                          <div
                            className="flex items-stretch border-r border-border/60"
                            onMouseEnter={() => setToCopyHover(true)}
                            onMouseLeave={() => setToCopyHover(false)}
                          >
                            <Input
                              id="conversion-result"
                              name="conversion-result"
                              ref={resultInputRef}
                              readOnly
                              value={showPlaceholder ? '-' : numbers.text(formattedResultString)}
                              className={cn(
                                'h-12 w-full rounded-none border-0 bg-transparent px-4 text-lg font-semibold text-foreground shadow-none focus-visible:ring-0 focus-visible:ring-offset-0',
                                showPlaceholder && 'text-muted-foreground',
                              )}
                              onFocus={() => setToFieldFocused(true)}
                              onBlur={() => setToFieldFocused(false)}
                              aria-label={t('Conversion result')}
                            />
                            {(toFieldFocused || toCopyHover) && (
                              <Button
                                type="button"
                                variant="ghost"
                                onClick={handleCopy}
                                disabled={showPlaceholder}
                                className="h-12 w-10 shrink-0 rounded-none text-muted-foreground transition hover:bg-primary/10 hover:text-primary disabled:text-muted-foreground disabled:hover:bg-transparent"
                                aria-label={t('Copy numeric result to clipboard')}
                              >
                                {resultCopyState === 'success' ? (
                                  <Check className="h-4 w-4 text-emerald-500" />
                                ) : (
                                  <Copy className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                          </div>
                          <FormField
                            control={form.control}
                            name="toUnit"
                              render={() => (
                                <FormItem className="min-w-[112px] max-w-[320px] space-y-0 border-l border-border/60 pl-2">
                                  <FormControl>
                                  <DropdownMenu
                                    open={toMenuOpen}
                                    onOpenChange={(open) => {
                                      setToMenuOpen(open);
                                      if (open) {
                                        setToUnitFilter('');
                                        setToMenuCategory(
                                          rhfCategory && typeof rhfCategory === 'string'
                                            ? (rhfCategory as UnitCategory)
                                            : null,
                                        );
                                        if (isTouch) {
                                          requestAnimationFrame(() => {
                                            toFieldRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                          });
                                        }
                                      } else {
                                        setToMenuCategory(null);
                                        setToUnitFilter('');
                                      }
                                    }}
                                  >
                                    <DropdownMenuTrigger asChild>
                                      <button
                                        ref={toTriggerRef}
                                        type="button"
                                        className="inline-flex h-11 items-center justify-between gap-2 border-0 bg-transparent px-3 text-left text-sm font-semibold text-foreground shadow-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 whitespace-nowrap"
                                        style={{
                                          width: toTriggerWidth ? `${toTriggerWidth}px` : undefined,
                                          maxWidth: '100%',
                                        }}
                                      >
                                        {rhfToUnit && currentToUnit ? (
                                          <span
                                            className={cn(
                                              'block',
                                              toUnitHighlight &&
                                                'rounded-md bg-primary/10 px-1 py-0.5 text-primary-text',
                                            )}
                                            title={`${names.unit(rhfCategory, currentToUnit.symbol, currentToUnit.name)} (${currentToUnit.symbol})`}
                                          >
                                            {abbreviateToTrigger
                                              ? currentToUnit.symbol
                                              : `${names.unit(rhfCategory, currentToUnit.symbol, currentToUnit.name)} (${currentToUnit.symbol})`}
                                          </span>
                                        ) : (
                                          <span className="text-muted-foreground">{t('Unit')}</span>
                                        )}
                                        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                                      </button>
                                    </DropdownMenuTrigger>
                                    {renderUnitMenuContent('to')}
                                  </DropdownMenu>
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                    </div>
                    {/* End of from/to grid */}
                    </div>

                  </div>
                )}


                 {/* Textual Conversion Result Display */}
                <div className="mt-6">
                  <div className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    {t('Result')}
                  </div>
                  {resultBanner}
                </div>

                {/* Currency Historical Date Input */}
                {/* Rate date picker now lives inside the result banner for currency */}

                {resultTabs.length > 0 && (
                  <AccordionTabs
                    tabs={resultTabs}
                    defaultTabId="formula"
                    initiallyOpen
                    // Active/hovered tab labels are small primary text: use the contrast-safe
                    // token (lighter in dark mode only; identical to --primary in light mode).
                    className="mt-2 [&_button:hover]:text-primary-text [&_button[aria-pressed=true]]:text-primary-text"
                  />
                )}
                {/* Controlled dialog, opened by the "Open calculator" button next to the From value.
                    No DialogTrigger: the old placeholder <div> trigger was invisible and unfocusable,
                    but still carried button-only ARIA (aria-expanded/aria-haspopup) inside the form. */}
                <Dialog open={isCalculatorOpen} onOpenChange={setIsCalculatorOpen}>
                  <DialogContent className="sm:max-w-xs overflow-hidden rounded-2xl border border-border/60 bg-card p-0 shadow-xl">
                    <DialogHeader className="sr-only">
                      <DialogTitle>{t('Calculator')}</DialogTitle>
                    </DialogHeader>
                    <SimpleCalculator onSendValue={handleCalculatorValueSent} onClose={() => setIsCalculatorOpen(false)} />
                  </DialogContent>
                </Dialog>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
     </div>
  </>
  );
}));

UnitConverter.displayName = 'UnitConverter';

// Hide scrollbars for custom dropdowns
function GlobalStyles() {
  return (
    <style jsx global>{`
      .hide-scrollbar::-webkit-scrollbar {
        width: 0px;
        height: 0px;
      }
      .hide-scrollbar {
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
    `}</style>
  );
}
