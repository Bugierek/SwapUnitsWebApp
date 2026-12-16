'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { useFxHistory } from '@/hooks/use-fx-history';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useT, useNumbers, useLocale } from '@/i18n/hooks';
import { msg } from '@/i18n/translate';

const TIMEFRAMES = [
  { label: msg('7D'), days: 7 },
  { label: msg('1M'), days: 30 },
  { label: msg('3M'), days: 90 },
  { label: msg('1Y'), days: 365 },
  { label: msg('5Y'), days: 365 * 5 },
  { label: msg('All'), days: 365 * 8 }, // fallback when date is older than 5y
];

/** How far left of the point the tooltip starts: centred, or aligned to it near the chart's ends. */
const tooltipShiftX = (fraction: number): string => (fraction > 0.75 ? '-100%' : fraction < 0.25 ? '0%' : '-50%');

const formatDate = (dateStr: string, days: number, intlLocale: string): string => {
  const date = new Date(dateStr + 'T00:00:00Z');
  if (days <= 7) {
    return date.toLocaleDateString(intlLocale, { month: 'short', day: 'numeric' });
  } else if (days <= 90) {
    return date.toLocaleDateString(intlLocale, { month: 'short', day: 'numeric' });
  } else {
    return date.toLocaleDateString(intlLocale, { month: 'short', year: 'numeric' });
  }
};

// `decimals` fixed decimals, as currency rates always showed (1.0801), except where that fails:
// from 10,000 whole numbers with grouping (BTC in USD, 50,397), and below 0.01 four significant
// digits (1 USD = 0.00001984 BTC; fixed decimals showed 0.0000).
export const formatChartValue = (value: number, decimals = 4): string => {
  const abs = Math.abs(value);
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  if (abs >= 10_000) return Math.round(value).toLocaleString('en-US');
  if (abs > 0 && abs < 0.01) return value.toFixed(Math.min(20, Math.ceil(-Math.log10(abs)) + 3));
  return value.toFixed(decimals);
};

type FxHistoryChartProps = {
  from: string;
  to: string;
  className?: string;
  highlightDate?: Date | null;
  onDateSelect?: (date: Date) => void;
  inputValue?: number; // The value being converted (e.g., 20 for "20 GBP")
};

export function FxHistoryChart({ from, to, className, highlightDate, onDateSelect, inputValue = 1 }: FxHistoryChartProps) {
  const { toast } = useToast();
  const t = useT();
  const numbers = useNumbers();
  const { locale, intlLocale } = useLocale();
  // English keeps the day-month order it has always used here (en-GB).
  const longDateLocale = locale === 'en' ? 'en-GB' : intlLocale;
  const [days, setDays] = React.useState(365);
  const userSelectedRangeRef = React.useRef(false);
  const lastHighlightDateRef = React.useRef<Date | null>(null);
  
  // Expand chart range if selected date is older than current range
  React.useEffect(() => {
    if (highlightDate) {
      const now = new Date();
      const daysDiff = Math.ceil((now.getTime() - highlightDate.getTime()) / (1000 * 60 * 60 * 24));
      
      // Check if this is a new date selection (not just a re-render)
      const isNewDate = lastHighlightDateRef.current?.getTime() !== highlightDate.getTime();
      
      // Reset user selection flag when a new date is picked
      if (isNewDate) {
        userSelectedRangeRef.current = false;
      }
      
      lastHighlightDateRef.current = highlightDate;
      
      // Only auto-expand if it's a new date and user hasn't manually selected a range
      if (isNewDate && !userSelectedRangeRef.current && daysDiff > days) {
        // Expand to next level: 7 -> 30 -> 90 -> 365 -> all
        if (days < 30) {
          setDays(30);
        } else if (days < 90) {
          setDays(90);
        } else if (days < 365) {
          setDays(365);
        } else {
          setDays(Math.min(daysDiff + 30, 9999));
        }
      }
    }
  }, [highlightDate, days]);
  
  const { data, loading, error } = useFxHistory(from, to, days);
  const [lastHighlightKey, setLastHighlightKey] = React.useState<string>('');

  const values = data.map((d) => d.value);
  const minRaw = values.length ? Math.min(...values) : 0;
  const maxRaw = values.length ? Math.max(...values) : 1;
  const baseRange = maxRaw - minRaw || 1;
  const pad = baseRange * 0.08; // Slightly more padding
  // Rates are positive: the padding never takes the scale below 0 (BTC's history starts near 200 EUR).
  const min = minRaw >= 0 ? Math.max(0, minRaw - pad) : minRaw - pad;
  const max = maxRaw + pad;
  const range = max - min || 1;
  const width = 700;
  const marginLeft = 8;
  const marginRight = 50; // For price scale (reduced for tighter spacing)
  const plotWidth = width - marginLeft - marginRight;
  const height = 300;
  const points = data.map((d, idx) => {
    const x = marginLeft + (idx / Math.max(1, data.length - 1)) * plotWidth;
    const y = height - ((d.value - min) / range) * height;
    return { x, y, ...d };
  });
  const highlightIdx = React.useMemo(() => {
    if (!highlightDate || !points.length) return null;
    const targetTs = highlightDate.getTime();
    
    // Check if highlightDate is within the visible range
    const oldestPointDate = new Date(`${points[0].date}T00:00:00Z`).getTime();
    const newestPointDate = new Date(`${points[points.length - 1].date}T00:00:00Z`).getTime();
    
    // If the selected date is outside the visible range, don't show highlight
    if (targetTs < oldestPointDate || targetTs > newestPointDate) {
      return null;
    }
    
    return points.reduce(
      (acc, p, idx) => {
        const ts = new Date(`${p.date}T00:00:00Z`).getTime();
        const dist = Math.abs(ts - targetTs);
        return dist < acc.dist ? { idx, dist } : acc;
      },
      { idx: points.length - 1, dist: Infinity }
    ).idx;
  }, [highlightDate, points]);

  // X-axis tick positions: every point up to a week, every 10th up to 90 days, every 20th
  // beyond, and always the last point.
  const buildTicks = (): number[] => {
    if (!data.length) return [];
    const step = days <= 7 ? 1 : days <= 90 ? 10 : 20;
    const ticks: number[] = [];
    for (let i = 0; i < data.length; i += step) ticks.push(i);
    if (ticks[ticks.length - 1] !== data.length - 1) ticks.push(data.length - 1);
    return ticks;
  };
  const majorTicks = buildTicks();

  // Enhanced tooltip with crosshair
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);
  const [mouseX, setMouseX] = React.useState<number | null>(null);
  const activePoint = hoverIndex !== null ? points[hoverIndex] : points[points.length - 1] ?? null;
  
  // Track last tapped point for double-tap behavior on mobile
  const lastTapRef = React.useRef<{ idx: number; timestamp: number } | null>(null);
  const isTouchDeviceRef = React.useRef(false);

  const handleDateClick = React.useCallback(async (point: typeof activePoint, pointIdx: number, isMobile = false) => {
    if (!point || !onDateSelect) return;
    
    const selectedDate = new Date(point.date + 'T00:00:00Z');
    const convertedValue = inputValue * point.value;
    
    // Format numbers to avoid scientific notation and use proper decimal places
    const fromValue = inputValue.toLocaleString('en-US', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
    const toValue = convertedValue.toLocaleString('en-US', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
    const fullResult = numbers.text(`${fromValue} ${from} = ${toValue} ${to}`);
    
    // Detect mobile: check explicit flag OR screen width (< 1024px = mobile/tablet)
    const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 1024;
    const isMobileDevice = isMobile || isTouchDeviceRef.current || isSmallScreen;
    
    // On mobile: require double-tap to copy
    if (isMobileDevice) {
      const now = Date.now();
      const lastTap = lastTapRef.current;
      
      // Check if this is a double-tap (same point within 500ms)
      if (lastTap && lastTap.idx === pointIdx && now - lastTap.timestamp < 500) {
        // Double-tap: copy to clipboard
        try {
          await navigator.clipboard.writeText(fullResult);
          toast({ 
            description: (
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-500" />
                <span>{t('Copied "{result}"', { result: fullResult })}</span>
              </div>
            ), 
            duration: 2500,
            className: 'border-emerald-500/50'
          });
        } catch {
          toast({ 
            description: t('Could not copy to clipboard'), 
            duration: 2000 
          });
        }
        lastTapRef.current = null; // Reset after successful double-tap
      } else {
        // First tap: just select the date (no copy)
        lastTapRef.current = { idx: pointIdx, timestamp: now };
        onDateSelect(selectedDate);
      }
    } else {
      // Desktop: copy immediately on click
      try {
        await navigator.clipboard.writeText(fullResult);
        toast({ 
          description: (
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-500" />
              <span>{t('Copied "{result}" • Converting at rate from {date}', { result: fullResult, date: point.date })}</span>
            </div>
          ), 
          duration: 2500,
          className: 'border-emerald-500/50'
        });
      } catch {
        toast({ 
          description: t('Converting at rate from {date}', { date: point.date }), 
          duration: 2000 
        });
      }
      onDateSelect(selectedDate);
    }
  }, [onDateSelect, toast, inputValue, from, to, t, numbers]);

  // When data loads, select the nearest point to the highlighted date (or the last point)
  React.useEffect(() => {
    if (!data.length) return;

    const highlightKey = highlightDate ? highlightDate.toISOString().slice(0, 10) : '';
    if (highlightKey && highlightKey !== lastHighlightKey && highlightIdx !== null) {
      setHoverIndex(highlightIdx);
      setLastHighlightKey(highlightKey);
    } else if (!highlightKey && hoverIndex === null) {
      setHoverIndex(points.length - 1);
    }
  }, [data.length, highlightDate, points, lastHighlightKey, hoverIndex, highlightIdx]);

  // data-fx-chart and data-fx-plot let the Android app draw the chart edge to edge (android-app/src/app.css).
  return (
    <div data-fx-chart className={cn('space-y-3 rounded-2xl border border-border/60 bg-card/70 p-4', className)}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {TIMEFRAMES.map((tf) => (
          <button
            key={tf.days}
            onClick={() => {
              userSelectedRangeRef.current = true;
              setDays(tf.days);
            }}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-semibold transition',
              days === tf.days
                ? 'border-primary/70 bg-primary/10 text-primary'
                : 'border-border/60 text-muted-foreground hover:text-foreground'
            )}
          >
            {t(tf.label)}
          </button>
        ))}
      </div>

      {loading && (
        <div className="space-y-2">
          <div className="h-64 rounded-lg bg-muted/50 animate-pulse" />
          <div className="h-1 w-full overflow-hidden rounded-full bg-border/60">
            <div className="h-full w-1/2 animate-[pulse_1s_ease-in-out_infinite] bg-primary/70" />
          </div>
        </div>
      )}
      {error && <div className="text-sm text-destructive">{locale === 'en' ? error : t('Couldn’t load the rate history.')}</div>}

      {!loading && !error && data.length > 1 && (
        <div data-fx-plot className="overflow-hidden rounded-xl border border-border/50 bg-zinc-50 dark:bg-black shadow-sm">
          <div className="relative">
            {/* Y-axis price labels overlay */}
            {Array.from({ length: 5 }).map((_, idx) => {
              const y = (idx / 4) * 100;
              const value = max - (range / 4) * idx;
              return (
                <div
                  key={`price-label-${idx}`}
                  className="pointer-events-none absolute right-1 text-xs text-muted-foreground"
                  style={{
                    top: `${y}%`,
                    transform: 'translateY(-50%)',
                  }}
                >
                  {numbers.text(formatChartValue(value))}
                </div>
              );
            })}
            <svg
              width="100%"
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              className="block w-full touch-pan-y"
              onMouseLeave={() => {
                setHoverIndex(null);
                setMouseX(null);
              }}
              onMouseMove={(e) => {
                const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
                const xRel = ((e.clientX - rect.left) / rect.width) * width;
                setMouseX(xRel);
                const closest = points.reduce(
                  (acc, p, idx) => {
                    const dist = Math.abs(p.x - xRel);
                    return dist < acc.dist ? { idx, dist } : acc;
                  },
                  { idx: 0, dist: Infinity },
                );
                setHoverIndex(closest.idx);
              }}
              onClick={(e) => {
                // Prevent onClick from firing on touch devices (touch events handle it)
                if (isTouchDeviceRef.current) return;
                
                const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
                const xRel = ((e.clientX - rect.left) / rect.width) * width;
                const closest = points.reduce(
                  (acc, p, idx) => {
                    const dist = Math.abs(p.x - xRel);
                    return dist < acc.dist ? { idx, dist } : acc;
                  },
                  { idx: 0, dist: Infinity },
                );
                setHoverIndex(closest.idx);
                handleDateClick(points[closest.idx], closest.idx, false);
              }}
              onTouchStart={(e) => {
                isTouchDeviceRef.current = true; // Mark as touch device
                const touch = e.touches[0];
                if (!touch) return;
                const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
                const xRel = ((touch.clientX - rect.left) / rect.width) * width;
                const closest = points.reduce(
                  (acc, p, idx) => {
                    const dist = Math.abs(p.x - xRel);
                    return dist < acc.dist ? { idx, dist } : acc;
                  },
                  { idx: 0, dist: Infinity },
                );
                setHoverIndex(closest.idx);
              }}
              onTouchMove={(e) => {
                const touch = e.touches[0];
                if (!touch) return;
                const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
                const xRel = ((touch.clientX - rect.left) / rect.width) * width;
                const closest = points.reduce(
                  (acc, p, idx) => {
                    const dist = Math.abs(p.x - xRel);
                    return dist < acc.dist ? { idx, dist } : acc;
                  },
                  { idx: 0, dist: Infinity },
                );
                setHoverIndex(closest.idx);
              }}
              onTouchEnd={() => {
                if (hoverIndex !== null) {
                  handleDateClick(points[hoverIndex], hoverIndex, true);
                }
                setMouseX(null);
              }}
            >
            {/* Gradient definition for area fill */}
            <defs>
              <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.3" />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {/* Horizontal grid lines */}
            {Array.from({ length: 5 }).map((_, idx) => {
              const y = (height / 4) * idx;
              return (
                <g key={`h-grid-${idx}`}>
                  <line 
                    x1={marginLeft} 
                    x2={width - marginRight} 
                    y1={y} 
                    y2={y} 
                    stroke="hsl(var(--border))" 
                    strokeOpacity="0.3" 
                    strokeWidth="1" 
                    strokeDasharray="3 3"
                  />
                </g>
              );
            })}

            {/* Vertical grid - Major ticks only */}
            {majorTicks.map((idx) => {
              const x = marginLeft + (idx / Math.max(1, data.length - 1)) * plotWidth;
              return (
                <line 
                  key={`v-grid-${idx}`} 
                  x1={x} 
                  x2={x} 
                  y1={0} 
                  y2={height} 
                  stroke="hsl(var(--border))" 
                  strokeOpacity="0.2" 
                  strokeWidth="1" 
                  strokeDasharray="3 3"
                />
              );
            })}

            {/* Highlight vertical line for selected date */}
            {highlightIdx !== null && points[highlightIdx] && (
              <line
                x1={points[highlightIdx].x}
                x2={points[highlightIdx].x}
                y1={0}
                y2={height}
                stroke="#10b981"
                strokeOpacity="0.5"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            )}

            {/* Area fill under the line */}
            <polygon
              fill="url(#chartGradient)"
              points={`
                ${marginLeft},${height} 
                ${points.map((p) => `${p.x},${p.y}`).join(' ')} 
                ${width - marginRight},${height}
              `}
            />

            {/* Main line chart */}
            <polyline
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="2.5"
              points={points.map((p) => `${p.x},${p.y}`).join(' ')}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ filter: 'drop-shadow(0 1px 2px rgb(0 0 0 / 0.1))' }}
            />

            {/* Crosshair on hover */}
            {activePoint && hoverIndex !== null && (
              <g>
                {/* Vertical crosshair */}
                <line
                  x1={activePoint.x}
                  x2={activePoint.x}
                  y1={0}
                  y2={height}
                  stroke="hsl(var(--foreground))"
                  strokeOpacity="0.2"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                {/* Horizontal crosshair - snaps to data point */}
                <line
                  x1={marginLeft}
                  x2={width - marginRight}
                  y1={activePoint.y}
                  y2={activePoint.y}
                  stroke="hsl(var(--foreground))"
                  strokeOpacity="0.2"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                {/* Active point dot */}
                <circle 
                  cx={activePoint.x} 
                  cy={activePoint.y} 
                  r={5} 
                  fill="hsl(var(--background))" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth="2.5"
                />
              </g>
            )}

            {/* Highlighted date marker and horizontal line */}
            {highlightIdx !== null && points[highlightIdx] && (
              <g>
                {/* Horizontal green dashed line at selected point */}
                <line
                  x1={marginLeft}
                  x2={width - marginRight}
                  y1={points[highlightIdx].y}
                  y2={points[highlightIdx].y}
                  stroke="#10b981"
                  strokeOpacity="0.5"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                {/* Green marker dot */}
                <circle 
                  cx={points[highlightIdx].x} 
                  cy={points[highlightIdx].y} 
                  r={4} 
                  fill="#10b981"
                  style={{ filter: 'drop-shadow(0 0 4px rgb(16 185 129 / 0.6))' }}
                />
              </g>
            )}



            </svg>
            
            {/* Hover price indicator (HTML overlay) */}
            {activePoint && hoverIndex !== null && (
              <div
                className="absolute rounded bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground shadow-sm pointer-events-none"
                style={{
                  right: '2px',
                  top: `${(activePoint.y / height) * 100}%`,
                  transform: 'translateY(-50%)',
                  zIndex: 40,
                }}
              >
                {numbers.text(formatChartValue(activePoint.value))}
              </div>
            )}

            {/* Green price indicator for highlighted date (HTML overlay) */}
            {highlightIdx !== null && points[highlightIdx] && (
              <div
                className="absolute rounded bg-emerald-500 px-2 py-0.5 text-xs font-semibold text-white shadow-sm pointer-events-none"
                style={{
                  right: '2px',
                  top: `${(points[highlightIdx].y / height) * 100}%`,
                  transform: 'translateY(-50%)',
                  zIndex: 40,
                }}
              >
                {numbers.text(formatChartValue(points[highlightIdx].value))}
              </div>
            )}
            
            {/* Green date indicator on X-axis for highlighted date (HTML overlay) */}
            {highlightIdx !== null && points[highlightIdx] && (() => {
              const dateText = new Date(points[highlightIdx].date + 'T00:00:00Z').toLocaleDateString(longDateLocale, { 
                day: 'numeric', 
                month: 'short',
                year: days > 365 ? 'numeric' : undefined
              });
              return (
                <div
                  className="absolute rounded bg-emerald-500 px-2 py-0.5 text-xs font-semibold text-white shadow-sm pointer-events-none"
                  style={{
                    left: `${(points[highlightIdx].x / width) * 100}%`,
                    bottom: '4px',
                    transform: 'translateX(-50%)',
                    zIndex: 40,
                  }}
                >
                  {dateText}
                </div>
              );
            })()}
            {activePoint && hoverIndex !== null && (
              <div
                className="absolute flex flex-col items-center gap-0.5 whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-popover-foreground shadow-lg backdrop-blur-sm"
                style={{
                  left: `${(activePoint.x / width) * 100}%`,
                  top: `${(activePoint.y / height) * 100}%`,
                  // Centred on the point, but kept inside the chart near its ends (the last point is
                  // the default, and on a phone a centred box ran off the right edge).
                  transform: `translate(${tooltipShiftX(activePoint.x / width)}, ${activePoint.y < height / 2 ? '10px' : '-100%'})`,
                  pointerEvents: 'none',
                  zIndex: 50,
                }}
              >
                <span className="font-mono text-xs font-semibold">{numbers.text(formatChartValue(activePoint.value, 6))}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {numbers.text(`${formatChartValue(inputValue, 2)} ${from} = ${formatChartValue(inputValue * activePoint.value, 2)} ${to}`)}
                </span>
                {onDateSelect && (
                  <span className="text-[10px] text-muted-foreground/70">{t('Click to copy & convert')}</span>
                )}
              </div>
            )}
          </div>
          {/* Date labels at bottom */}
          <div className="relative flex justify-between border-t border-border/30 px-3 py-2 text-xs text-muted-foreground">
            <span className="min-w-[80px]">{formatDate(data[0]?.date || '', days, intlLocale)}</span>
            <span className="text-center text-[10px] min-w-[60px]">{from}/{to}</span>
            <span className="min-w-[80px] text-right">{formatDate(data[data.length - 1]?.date || '', days, intlLocale)}</span>
            
            {/* X-axis date tooltip (TradingView style) */}
            {activePoint && hoverIndex !== null && mouseX !== null && (
              <div
                className="absolute -top-1 rounded border border-border bg-popover px-2 py-0.5 text-[10px] font-medium text-popover-foreground shadow-md"
                style={{
                  left: `${(activePoint.x / width) * 100}%`,
                  transform: 'translate(-50%, -100%)',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                {new Date(activePoint.date + 'T00:00:00Z').toLocaleDateString(longDateLocale, { 
                  day: 'numeric', 
                  month: 'short', 
                  year: 'numeric' 
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {!loading && !error && data.length <= 1 && (
        <div className="text-sm text-muted-foreground">{t('Not enough data for this range.')}</div>
      )}
    </div>
  );
}
