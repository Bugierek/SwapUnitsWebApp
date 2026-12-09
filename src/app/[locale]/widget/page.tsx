"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { unitData, CATEGORY_ORDER, isCurrencyCode, pairUsesBtcPrice, pairUsesLiveRates, usesBtcPrice, usesLiveRates } from "@/lib/unit-data";
import type { UnitCategory } from "@/types";
import { convertUnitsDetailed } from "@/lib/conversion-math";
import { feetInchesSuffix } from "@/lib/feet-inches";
import { formatConversionValue } from "@/lib/number-format";
import { useT, useNames, useNumbers, useLocale } from "@/i18n/hooks";
import { msg } from "@/i18n/translate";
import { renderTemplate } from "@/i18n/render-template";
import { isLocale, LOCALE_INFO, type Locale } from "@/i18n/config";
import { toDisplayInput, toInputValue } from "@/i18n/numbers";
import { firstRateDate, type FxRatesResponse, type CurrencyCode } from "@/lib/fx";
import { describeBtcRates } from "@/lib/conversion-formula";
import { Copy as CopyIcon, Check as CheckIcon, RefreshCw, ChevronDown } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";
import { UnitIcon } from "@/components/unit-icon";
import { FxHistoryChart } from "@/components/fx-history-chart";
import { FxSparkline } from "@/components/fx-sparkline";

type AllowedUnitsMap = Record<UnitCategory, { symbol: string; name: string }[]>;
type UnitLookup = { symbol: string; name: string; category: UnitCategory };

type UnitFilters = {
  byCategory?: Map<UnitCategory, Set<string>>;
  legacy?: Set<string> | null;
};

const parseParams = (search: URLSearchParams) => {
  const catParam = search.get("categories");
  const unitParam = search.get("units");
  const finder = false;
  const fxHistoryEnabled = search.get("fxHistory") === "1";
  const fxChartEnabled = search.get("fxChart") === "1";
  const fxSparklineEnabled = search.get("fxSparkline") === "1";
  const fxChartPosition = (search.get("fxChartPosition") as "above" | "below") ?? "below";
  const fxSparklinePosition = (search.get("fxSparklinePosition") as "above" | "below") ?? "below";
  const fxDateParam = search.get("fxDate");
  const width = search.get("width") ?? "";
  const height = search.get("height") ?? "";

  const categories = (catParam ? catParam.split(",") : CATEGORY_ORDER)
    .map((c) => c.trim())
    .filter((c): c is UnitCategory => c in unitData);

  const byCategory = new Map<UnitCategory, Set<string>>();
  const legacyUnits = new Set<string>();
  if (unitParam) {
    unitParam.split(",").forEach((raw) => {
      const u = raw.trim();
      if (!u) return;
      const colonIndex = u.indexOf(":");
      if (colonIndex > 0) {
        const cat = u.slice(0, colonIndex) as UnitCategory;
        const sym = u.slice(colonIndex + 1);
        if (cat && sym && (cat in unitData)) {
          if (!byCategory.has(cat)) byCategory.set(cat, new Set());
          byCategory.get(cat)?.add(sym);
          return;
        }
      }
      legacyUnits.add(u);
    });
  }

  return {
    categories,
    unitFilters: {
      byCategory: byCategory.size ? byCategory : undefined,
      legacy: legacyUnits.size ? legacyUnits : null,
    } as UnitFilters,
    finder,
    width,
    height,
    fxHistoryEnabled,
    fxChartEnabled,
    fxSparklineEnabled,
    fxChartPosition,
    fxSparklinePosition,
    fxDateParam,
  };
};

const buildAllowedUnits = (cats: UnitCategory[], filters: UnitFilters): AllowedUnitsMap => {
  const map: AllowedUnitsMap = {} as AllowedUnitsMap;
  cats.forEach((cat) => {
    const all = unitData[cat]?.units ?? [];
    let filtered = all;
    const catUnits = filters.byCategory?.get(cat);
    if (catUnits) {
      filtered = all.filter((u) => catUnits.has(u.symbol));
    } else if (filters.legacy) {
      filtered = all.filter((u) => filters.legacy?.has(u.symbol));
    }
    if (filtered.length > 0) {
      map[cat] = filtered;
    }
  });
  return map;
};

const buildUnitLookup = (allowed: AllowedUnitsMap): UnitLookup[] => {
  const out: UnitLookup[] = [];
  Object.entries(allowed).forEach(([cat, units]) => {
    units.forEach((u) => out.push({ ...u, category: cat as UnitCategory }));
  });
  return out;
};

const normalizeUnitTerm = (term: string) => {
  return term
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/\^2|\*\*2/g, "²")
    .replace(/\^3|\*\*3/g, "³");
};

const parseDimension = (input: string) => {
  const trimmed = input.trim();
  if (!trimmed) return undefined;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return trimmed;
};

// The widget's result formatting (module level so hooks can use it without it as a dependency).
// In another language the number is written in English here and rewritten by numbers.text, so it
// mustn't come out in the browser's own format first.
function formatWidgetNumber(num: number | null, isMoney: boolean, locale: Locale): string {
  if (num === null) return "";
  // Very small or very large results in scientific notation, decided by the formatter the rest
  // of the site uses (1 eV = 1.60218E-19 J; fixed decimals showed 0). Never for pairs priced with
  // live rates (currencies, bitcoin against a currency), like the pair pages.
  if (!isMoney) {
    const scientific = formatConversionValue(num, { scientificStyle: "e" });
    if (scientific.usedScientificNotation) return scientific.formatted;
  }
  const abs = Math.abs(num);
  // Two decimals for values >= 1, and at least two significant digits below 1 (down to the
  // formatter's scientific bound, 1e-7, which needs 9 decimals; the cap of 6 rounded 1e-7 to 0).
  const maximumFractionDigits = abs >= 1 ? 2 : Math.min(9, Math.max(3, Math.ceil(-Math.log10(abs)) + 2));
  return num.toLocaleString(locale === 'en' ? undefined : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  });
}

// The result as the widget shows it (2 decimals from 1 up), so a value shown as "1" reads singular.
const displayedWidgetCount = (value: number) => (Math.abs(value) >= 1 ? Math.round(value * 100) / 100 : value);

export default function WidgetPage() {
  const search = useSearchParams();
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const { locale, setLocale } = useLocale();
  // The embed's language comes from its lang= parameter.
  const langParam = search.get("lang");
  React.useEffect(() => {
    if (isLocale(langParam)) setLocale(langParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const parsedParams = React.useMemo(() => parseParams(search), [search]);
  const {
    categories,
    unitFilters,
    width: widthParam,
    height: heightParam,
    fxHistoryEnabled,
    fxChartEnabled,
    fxSparklineEnabled,
    fxChartPosition,
    fxSparklinePosition,
    fxDateParam,
  } = parsedParams;
  const allowedUnits = React.useMemo(
    () => buildAllowedUnits(categories, unitFilters),
    [categories, unitFilters],
  );
  const unitLookup = React.useMemo(() => buildUnitLookup(allowedUnits), [allowedUnits]);

  const availableCategories = React.useMemo(
    () => categories.filter((cat) => allowedUnits[cat]?.length),
    [categories, allowedUnits],
  );

  const initialCategory = availableCategories[0] ?? null;
  const initialUnits = initialCategory ? allowedUnits[initialCategory] ?? [] : [];
  const [category, setCategory] = React.useState<UnitCategory | null>(initialCategory);
  const categoryUnits = React.useMemo(() => {
    const unitsForCategory = category ? allowedUnits[category] ?? [] : [];
    if (unitsForCategory.length) return unitsForCategory;
    // Fallback to the first available category units to avoid empty dropdowns.
    const firstCat = availableCategories[0];
    return firstCat ? allowedUnits[firstCat] ?? [] : [];
  }, [allowedUnits, category, availableCategories]);
  const [fromUnit, setFromUnit] = React.useState<string>(initialUnits[0]?.symbol ?? "");
  const [toUnit, setToUnit] = React.useState<string>(initialUnits[1]?.symbol ?? initialUnits[0]?.symbol ?? "");
  const [value, setValue] = React.useState("1");
  const [copyStateValue, setCopyStateValue] = React.useState<"idle" | "success">("idle");
  const [copyStateFull, setCopyStateFull] = React.useState<"idle" | "success">("idle");
  const widthStyle = React.useMemo(() => parseDimension(widthParam), [widthParam]);
  const heightStyle = React.useMemo(() => parseDimension(heightParam), [heightParam]);
  
  // Calculate dynamic minimum height based on enabled features
  const minHeightStyle = React.useMemo(() => {
    if (heightStyle) return heightStyle; // Use explicit height if provided
    let baseHeight = 550; // Default base height
    if (category && usesLiveRates(category)) {
      if (fxChartEnabled) baseHeight += 400; // Chart adds ~400px
      if (fxSparklineEnabled) baseHeight += 80; // Sparkline adds ~80px
    }
    return `${baseHeight}px`;
  }, [heightStyle, category, fxChartEnabled, fxSparklineEnabled]);
  
  const [fxRates, setFxRates] = React.useState<FxRatesResponse | null>(null);
  const [fxStatus, setFxStatus] = React.useState<string | null>(null);
  const [fxLoading, setFxLoading] = React.useState(false);
  const todayKey = React.useMemo(() => new Date().toISOString().split("T")[0], []);
  const [selectedFxDate, setSelectedFxDate] = React.useState<Date | undefined>(() => {
    if (!fxDateParam) return undefined;
    const d = new Date(fxDateParam + "T00:00:00Z");
    return Number.isNaN(d.getTime()) ? undefined : d;
  });
  const [isHistoricalMode, setIsHistoricalMode] = React.useState<boolean>(() => {
    if (!fxDateParam) return false;
    return fxDateParam !== todayKey;
  });

  React.useEffect(() => {
    if (category && !availableCategories.includes(category)) {
      setCategory(availableCategories[0] ?? null);
    }
  }, [category, availableCategories]);

  const fetchFxRates = React.useCallback(
    async (date?: Date) => {
      if (!availableCategories.some(usesLiveRates) || fxLoading) return;
      const nextKey = date ? date.toISOString().split("T")[0] : "";
      const currentKey = fxRates?.date ?? "";
      if (nextKey && currentKey === nextKey) return;
      const isHistoricalTarget = Boolean(date) && nextKey !== todayKey;

      setFxLoading(true);
      setFxStatus(isHistoricalTarget ? msg("Loading historical FX rates…") : msg("Loading live FX rates…"));
      // The currencies of Currency and Bitcoin the widget allows; with Bitcoin, also the BTC price.
      const symbolsList = [
        ...new Set(
          availableCategories
            .filter(usesLiveRates)
            .flatMap((cat) => allowedUnits[cat]?.map((u) => u.symbol) ?? [])
            .filter((s) => isCurrencyCode(s) && s !== "EUR"),
        ),
      ];
      const withBtc = availableCategories.some(usesBtcPrice);
      const symbolsParam = `${symbolsList.length ? `&symbols=${symbolsList.join(",")}` : ""}${withBtc ? "&btc=1" : ""}`;
      const url = isHistoricalTarget
        ? `/api/fx/historical?date=${nextKey}${symbolsParam}`
        : `/api/fx?base=EUR${symbolsParam}`;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("Failed FX fetch");
        const data: FxRatesResponse = await res.json();
        setFxRates(data);
        const responseKey = data.date ?? "";
        const responseDate = responseKey ? new Date(`${responseKey}T00:00:00Z`) : undefined;
        const isHist = Boolean(date) && responseKey !== todayKey;
        setSelectedFxDate(isHist ? responseDate ?? date ?? undefined : undefined);
        setIsHistoricalMode(isHist);
        setFxStatus(null);
      } catch (err) {
        console.error("FX fetch error (widget):", err);
        setFxStatus(isHistoricalTarget ? msg("Historical FX rates unavailable") : msg("Live FX rates unavailable"));
      } finally {
        setFxLoading(false);
      }
    },
    [allowedUnits, availableCategories, fxLoading, fxRates, todayKey],
  );

  // Fetch FX rates when needed (currency conversions)
  React.useEffect(() => {
    if (!availableCategories.some(usesLiveRates)) return;
    if (fxLoading) return;
    const selectedKey = selectedFxDate ? selectedFxDate.toISOString().split("T")[0] : "";
    const currentKey = fxRates?.date ?? "";
    if (selectedFxDate) {
      if (selectedKey === todayKey) {
        setSelectedFxDate(undefined);
        setIsHistoricalMode(false);
        if (!fxRates || currentKey !== todayKey) {
          fetchFxRates();
        }
        return;
      }
      if (currentKey === selectedKey && fxRates) return;
      fetchFxRates(selectedFxDate);
    } else if (!fxRates) {
      setIsHistoricalMode(false);
      fetchFxRates();
    }
  }, [availableCategories, fxRates, selectedFxDate, fetchFxRates, fxLoading, todayKey]);

  React.useEffect(() => {
    const units = category ? allowedUnits[category] ?? [] : [];
    if (units.length) {
      setFromUnit((prev) => (prev && units.some((u) => u.symbol === prev) ? prev : units[0].symbol));
      setToUnit((prev) => (prev && units.some((u) => u.symbol === prev) ? prev : units[1]?.symbol ?? units[0].symbol));
    } else {
      setFromUnit("");
      setToUnit("");
    }
  }, [category, allowedUnits]);

  // Currency pairs and Bitcoin's pairs with a currency (BTC price × ECB rates); BTC to sat needs none.
  const usesRates = category ? pairUsesLiveRates(category, fromUnit, toUnit) : false;
  const isBtcPair = category ? pairUsesBtcPrice(category, fromUnit, toUnit) : false;

  const result = React.useMemo(() => {
    const numeric = Number(value);
    if (!category || !fromUnit || !toUnit || !Number.isFinite(numeric)) return null;
    // Only pairs at live rates read it (conversion-math).
    const fxContext = fxRates ? { base: fxRates.base as CurrencyCode, rates: fxRates.rates } : undefined;
    return convertUnitsDetailed({
      category,
      fromUnit,
      toUnit,
      value: numeric,
      fxContext,
    });
  }, [category, fromUnit, toUnit, value, fxRates]);

  const fxRateDateMessage = React.useMemo<React.ReactNode>(() => {
    if (!usesRates || !fxRates) return null;
    const dateLabel = new Date(`${fxRates.date}T00:00:00Z`).toLocaleDateString(locale === "en" ? undefined : LOCALE_INFO[locale].intlLocale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    if (isBtcPair) {
      const about = describeBtcRates(fxRates);
      return t(about.text, { ...about.vars, date: dateLabel });
    }
    const usingHistorical = isHistoricalMode;
    return usingHistorical
      ? renderTemplate(t("Using {historical} ECB rates ({date})"), {
          historical: <span className="font-semibold text-foreground">{t("historical")}</span>,
          date: dateLabel,
        })
      : t("Using latest ECB rates ({date})", { date: dateLabel });
  }, [usesRates, isBtcPair, fxRates, isHistoricalMode, locale, t]);

  const handleCopyValue = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(`${numbers.text(formatWidgetNumber(result.value, usesRates, locale))} ${toUnit}`);
      setCopyStateValue("success");
      setTimeout(() => setCopyStateValue("idle"), 1200);
    } catch {
      // ignore
    }
  };

  const handleCopyFull = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(resultSentence);
      setCopyStateFull("success");
      setTimeout(() => setCopyStateFull("idle"), 1200);
    } catch {
      // ignore
    }
  };

  React.useEffect(() => {
    setCopyStateValue("idle");
    setCopyStateFull("idle");
  }, [value, fromUnit, toUnit, category]);

  // Left in place for potential future search use; suppress lint by memoizing no-op usage.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const findUnit = (term: string) => {
    const normalized = normalizeUnitTerm(term);
    if (!normalized) return null;
    return unitLookup.find((u) => normalizeUnitTerm(u.symbol) === normalized || normalizeUnitTerm(u.name) === normalized) ?? null;
  };

  const fromUnitName = React.useMemo(() => {
    const scoped = category ? allowedUnits[category]?.find((u) => u.symbol === fromUnit)?.name : undefined;
    if (scoped) return scoped;
    return unitLookup.find((u) => u.symbol === fromUnit)?.name ?? fromUnit;
  }, [category, allowedUnits, fromUnit, unitLookup]);

  const toUnitName = React.useMemo(() => {
    const scoped = category ? allowedUnits[category]?.find((u) => u.symbol === toUnit)?.name : undefined;
    if (scoped) return scoped;
    return unitLookup.find((u) => u.symbol === toUnit)?.name ?? toUnit;
  }, [category, allowedUnits, toUnit, unitLookup]);
  const fromValueDisplay = React.useMemo(() => {
    const n = Number(value);
    return Number.isFinite(n) ? formatWidgetNumber(n, usesRates, locale) : "";
  }, [value, usesRates, locale]);

  // "1 Joule = 6.24151E+18 Electronvolts": unit names in the number form of their amount
  // (currencies, also Bitcoin's, and temperatures read as they are, as in the main converter).
  const nameForCount = (name: string, symbol: string, count: number) =>
    category && !(usesRates && isCurrencyCode(symbol)) && category !== "Temperature" && name !== symbol
      ? names.unitForCount(category, symbol, name, count)
      : category
        ? names.unit(category, symbol, name)
        : name;
  // Feet and inches beside an amount in ft or in: "74.8 inches (6 ft 2.8 in)".
  const feetInches = (symbol: string, amount: number) => numbers.text(feetInchesSuffix(category, symbol, amount));
  const resultSentence = result
    ? `${numbers.text(fromValueDisplay)} ${nameForCount(fromUnitName, fromUnit, Number(value))}${feetInches(fromUnit, Number(value))} = ${numbers.text(formatWidgetNumber(result.value, usesRates, locale))} ${nameForCount(toUnitName, toUnit, displayedWidgetCount(result.value))}${feetInches(toUnit, result.value)}`
    : "";

  return (
    <div className="min-h-screen bg-background px-4 py-5 text-foreground">
      <div
        className="mx-auto w-full space-y-4 overflow-hidden rounded-2xl border border-border/60 bg-card/90 p-5 shadow-sm"
        style={{
          width: widthStyle ?? undefined,
          maxWidth: widthStyle ?? "640px",
          minHeight: minHeightStyle,
          height: heightStyle ?? undefined,
        }}
      >
        <div className="flex items-center justify-end gap-3">
          <RefreshCw className="h-4 w-4 text-primary" aria-hidden="true" />
          <a
            href="https://swapunits.com"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-semibold text-primary hover:underline"
          >
            {t("Powered by SwapUnits")}
          </a>
        </div>

        {/* FX Sparkline Above Converter */}
        {usesRates && fxSparklineEnabled && fxSparklinePosition === "above" && fromUnit && toUnit && (
          <FxSparkline
            from={fromUnit}
            to={toUnit}
          />
        )}

        {/* FX Chart Above Converter */}
        {usesRates && fxChartEnabled && fxChartPosition === "above" && fromUnit && toUnit && (
          <FxHistoryChart
            from={fromUnit}
            to={toUnit}
            inputValue={parseFloat(value) || 1}
            highlightDate={
              selectedFxDate
                ? selectedFxDate
                : isHistoricalMode && fxRates
                  ? new Date(`${fxRates.date}T00:00:00Z`)
                  : null
            }
            onDateSelect={(date) => {
              setIsHistoricalMode(true);
              setSelectedFxDate(date);
              setFxRates(null);
            }}
            className="border-0 p-0 bg-transparent"
          />
        )}

        <div className="space-y-4 rounded-xl border border-border/60 bg-[hsl(var(--control-background))] px-4 py-4">
          {availableCategories.length > 1 && (
            <div className="flex flex-col gap-1">
              <label className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{t("Category")}</label>
              <div className="relative">
                <div className="flex items-center gap-2 rounded-md border border-border/60 bg-card px-3 pr-10">
                  <UnitIcon category={(category ?? availableCategories[0]) as UnitCategory} className="h-4 w-4 text-muted-foreground" />
                  <select
                    value={category ?? ""}
                    onChange={(e) => setCategory(e.target.value as UnitCategory)}
                    className="h-11 w-full appearance-none border-0 bg-transparent text-sm focus-visible:outline-none"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {names.category(cat, unitData[cat].name)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{t("From")}</label>
            <div className="flex overflow-hidden rounded-xl border border-border/60 bg-card pr-1">
              <Input
                value={toDisplayInput(value, locale)}
                onChange={(e) => setValue(toInputValue(e.target.value, locale))}
                className="h-11 flex-1 rounded-none border-0 bg-transparent px-4 text-base focus-visible:ring-0 focus-visible:ring-offset-0"
                placeholder={t("Value")}
              />
              <select
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="h-11 min-w-[104px] max-w-[168px] border-l border-border/60 bg-card px-3 pr-8 text-sm"
              >
                {categoryUnits.map((u) => (
                  <option key={u.symbol} value={u.symbol}>
                    {u.symbol}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-center">
            <Button
              type="button"
              variant="ghost"
              className="h-11 w-11 rounded-full border border-border/60 text-primary transition-transform duration-400 hover:border-primary/60 hover:bg-primary/10 hover:-rotate-90"
              onClick={() => {
                setFromUnit(toUnit);
                setToUnit(fromUnit);
              }}
              aria-label={t("Swap units")}
            >
              <RefreshCw className="h-4 w-4 transition-transform duration-400" aria-hidden="true" />
            </Button>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{t("To")}</label>
            <div className="flex overflow-hidden rounded-xl border border-border/60 bg-card pr-1">
              <Input
                value={result ? numbers.text(formatWidgetNumber(result.value, usesRates, locale)) : ""}
                readOnly
                className="h-11 flex-1 rounded-none border-0 bg-transparent px-4 text-base font-semibold text-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
                placeholder={t("Result")}
              />
              <button
                type="button"
                onClick={handleCopyValue}
                disabled={!result}
                className="flex h-11 items-center border-l border-border/60 px-3 text-primary transition hover:bg-primary/10 disabled:opacity-50"
                aria-label={t("Copy result value")}
              >
                {copyStateValue === "success" ? (
                  <CheckIcon className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                ) : (
                  <CopyIcon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <select
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="h-11 min-w-[104px] max-w-[168px] rounded-none border-l border-border/60 bg-card px-3 pr-8 text-sm"
              >
                {categoryUnits.map((u) => (
                  <option key={u.symbol} value={u.symbol}>
                    {u.symbol}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-primary/60 bg-primary/5 px-4 py-3 text-sm text-foreground">
          {result ? (
            <span className="font-semibold">
              {resultSentence}
            </span>
          ) : (
            <span className="text-muted-foreground">{t("Enter a value to see the full result.")}</span>
          )}
          {usesRates && fxRateDateMessage && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span>{fxRateDateMessage}</span>
              {fxHistoryEnabled && (
                <DatePicker
                  date={selectedFxDate}
                  onDateChange={(date) => {
                    if (!date) {
                      setSelectedFxDate(undefined);
                      setIsHistoricalMode(false);
                      setFxRates(null);
                    } else {
                      const todayKey = new Date().toISOString().split("T")[0];
                      const pickedKey = date.toISOString().split("T")[0];
                      if (pickedKey === todayKey) {
                        setSelectedFxDate(undefined);
                        setIsHistoricalMode(false);
                        setFxRates(null);
                      } else {
                        setSelectedFxDate(date);
                        setIsHistoricalMode(true);
                        setFxRates(null);
                      }
                    }
                  }}
                  minDate={firstRateDate(isBtcPair)}
                  maxDate={new Date()}
                  placeholder={t("Pick date")}
                  className="h-6 text-[11px]"
                />
              )}
            </div>
          )}
        </div>

        {/* FX Sparkline Below Converter */}
        {usesRates && fxSparklineEnabled && fxSparklinePosition === "below" && fromUnit && toUnit && (
          <FxSparkline
            from={fromUnit}
            to={toUnit}
          />
        )}

        {/* FX Chart Below Converter */}
        {usesRates && fxChartEnabled && fxChartPosition === "below" && fromUnit && toUnit && (
          <FxHistoryChart
            from={fromUnit}
            to={toUnit}
            inputValue={parseFloat(value) || 1}
            highlightDate={
              selectedFxDate
                ? selectedFxDate
                : isHistoricalMode && fxRates
                  ? new Date(`${fxRates.date}T00:00:00Z`)
                  : null
            }
            onDateSelect={(date) => {
              setIsHistoricalMode(true);
              setSelectedFxDate(date);
              setFxRates(null);
            }}
            className="border-0 p-0 bg-transparent"
          />
        )}

        <Button
          variant="outline"
          className="w-full rounded-full border-primary/50 px-4 py-3 text-primary hover:border-primary hover:bg-primary/10"
          onClick={handleCopyFull}
          disabled={!result}
        >
          {copyStateFull === "success" ? (
            <>
              <CheckIcon className="h-4 w-4 text-emerald-500" /> {t("Copied!")}
            </>
          ) : (
            <>
              <CopyIcon className="h-4 w-4" /> {t("Copy")}
            </>
          )}
        </Button>
        {fxStatus && <div className="text-center text-xs text-muted-foreground">{t(fxStatus)}</div>}
      </div>
    </div>
  );
}
