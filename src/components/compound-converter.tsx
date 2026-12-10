'use client';

import * as React from 'react';
import Link from '@/i18n/link';
import { useSearchParams } from 'next/navigation';
import { useLocaleRouter } from '@/i18n/link';
import { ArrowRight, ArrowUpRight, Check, Copy, Info, Lightbulb, TriangleAlert } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getCategoryPath } from '@/lib/category-slugs';
import type { UnitCategory } from '@/types';
import { copyTextToClipboard } from '@/lib/copy-to-clipboard';
import { unitData } from '@/lib/unit-data';
import { useNames, useNumbers, useT } from '@/i18n/hooks';
import { getFinderLocaleVersion, subscribeFinderLocale } from '@/lib/finder-locale';
import {
  COMPOUND_CONVERTER_PATH,
  compoundConverterHref,
  convertCompoundQuery,
  describeAnswerParts,
  describeAtomValue,
  describeWorkingSteps,
  formatCompoundNumber,
  formatCompoundPlain,
  joinTranslated,
  BASE_DIMENSIONS,
  PREFIXED_UNIT_SYMBOLS,
  listCategoryValues,
  renderDimensions,
  renderSay,
  type Say,
  type CompoundAnswer,
  type CompoundAtom,
  type CompoundError,
} from '@/lib/compound-units';

// Hands ?q= to the converter after hydration and on client-side navigation (the examples link
// to ?q=...). The page is pre-rendered without search params; the Suspense boundary around this
// keeps any bailout confined to it, as on the pair pages. `onQuery` must be stable.
function QueryFromUrl({ onQuery }: { onQuery: (query: string) => void }) {
  const query = useSearchParams().get('q');
  React.useEffect(() => {
    if (query !== null) onQuery(query);
  }, [query, onQuery]);
  return null;
}

function CopyButton({ value }: { value: number }) {
  const t = useT();
  const [copied, setCopied] = React.useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="h-9 w-9 shrink-0 rounded-full"
      aria-label={copied ? t('Copied') : t('Copy the result')}
      onClick={async () => {
        if (await copyTextToClipboard(formatCompoundPlain(value))) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        }
      }}
    >
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
    </Button>
  );
}

/** Each unit used, with what was typed for it where that differs ("KN" for kN). */
function readAsRows(answer: CompoundAnswer): Map<CompoundAtom, Set<string>> {
  const rows = new Map<CompoundAtom, Set<string>>();
  [answer.from, answer.to].forEach((side) => {
    if (!side) return;
    side.terms.forEach(({ atom }) => rows.set(atom, rows.get(atom) ?? new Set()));
    side.readings.forEach(({ typed, atoms }) => {
      atoms.forEach((atom) => rows.set(atom, rows.get(atom) ?? new Set()));
      if (atoms.length === 1 && typed !== atoms[0].symbol) rows.get(atoms[0])!.add(typed);
    });
  });
  return rows;
}

/** A sentence from the engine in the chosen language. */
function useSay() {
  const t = useT();
  const numbers = useNumbers();
  return React.useCallback((sentence: Say) => renderSay(sentence, t, numbers.text), [t, numbers]);
}

function AnswerCard({ answer }: { answer: CompoundAnswer }) {
  const t = useT();
  const names = useNames();
  const numbers = useNumbers();
  const sayIt = useSay();
  const working = describeWorkingSteps(answer).map((line) => (typeof line === 'string' ? numbers.text(line) : sayIt(line)));
  const rows = Array.from(readAsRows(answer));
  const categoryValues = answer.to ? [] : listCategoryValues(answer);
  const { left, right } = describeAnswerParts(answer);

  return (
    <div className="space-y-5 rounded-2xl border border-border/60 bg-card px-5 py-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          <span className="text-muted-foreground">{numbers.text(left)}</span>
          {right && (
            <>
              {' = '}
              <span className="break-words">{numbers.text(right)}</span>
            </>
          )}
        </p>
        {right && <CopyButton value={answer.result ?? answer.siValue} />}
      </div>

      <div className="space-y-2 text-sm text-muted-foreground">
        <p>
          <span className="font-medium text-foreground">{t('Dimension:')} </span>
          {answer.quantity ? t(answer.quantity.name) : t('no common name')}
          {renderDimensions(answer.from.dims) && <> · {renderDimensions(answer.from.dims)}</>}
        </p>
        {answer.categories.length > 0 && (
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            {answer.categories.map((category) => (
              <Link
                key={category}
                href={getCategoryPath(category)}
                className="inline-flex items-center gap-1 font-semibold text-primary-text transition hover:text-primary-text/80"
              >
                {t('{category} converter', { category: names.category(category, unitData[category].name) })}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ))}
          </p>
        )}
      </div>

      {answer.notes.length > 0 && (
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          {answer.notes.map((note, index) => (
            <li key={note} className="flex gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
              <span>{answer.noteSays[index] ? sayIt(answer.noteSays[index]) : note}</span>
            </li>
          ))}
        </ul>
      )}

      {categoryValues.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">{t('In {category} units', { category: names.categoryInSentence(answer.categories[0], unitData[answer.categories[0]].name) })}</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {categoryValues.map((row) => (
              <li key={row.symbol}>
                <Link
                  href={compoundConverterHref(`${formatCompoundPlain(answer.value)} ${answer.from.display} to ${row.symbol}`)}
                  scroll={false}
                  className="flex items-baseline justify-between gap-3 rounded-xl border border-border/60 px-3 py-2 text-sm transition hover:border-primary/60 hover:bg-primary/5"
                >
                  <span className="font-medium text-foreground">
                    {numbers.text(formatCompoundNumber(row.value))} {row.symbol}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">{names.unit(answer.categories[0], row.symbol, row.name)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {working.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">{t("How it's worked out")}</h3>
          <ol className="space-y-1 rounded-xl bg-[hsl(var(--control-background))] px-4 py-3 text-sm text-foreground">
            {working.map((line) => (
              <li key={line} className="break-words tabular-nums">
                {line}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-foreground">{t('Read as')}</h3>
        <ul className="divide-y divide-border/60 rounded-xl border border-border/60 text-sm">
          {rows.map(([atom, typed]) => (
            <li key={atom.symbol} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3 py-2">
              <span>
                <span className="font-semibold text-foreground">{atom.symbol}</span>{' '}
                <span className="text-muted-foreground">
                  {atom.category ? names.unit(atom.category, atom.symbol, atom.name) : atom.name}
                  {typed.size > 0 && <> ({t('typed as {typed}', { typed: Array.from(typed).join(', ') })})</>}
                </span>
              </span>
              <span className="tabular-nums text-muted-foreground">{numbers.text(t(describeAtomValue(atom)))}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ErrorCard({ error }: { error: CompoundError }) {
  const t = useT();
  const names = useNames();
  const sayIt = useSay();
  const { suggestion } = error;
  const numbers = useNumbers();
  return (
    <div className="space-y-4 rounded-2xl border border-destructive/40 bg-card px-5 py-5 shadow-sm">
      <p className="flex gap-2 text-sm text-foreground">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
        <span>{error.say ? sayIt(error.say) : error.message}</span>
      </p>
      {error.category && (
        <Link
          href={getCategoryPath(error.category)}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text transition hover:text-primary-text/80"
        >
          {t('{category} converter', { category: names.category(error.category, unitData[error.category].name) })}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
      {suggestion && (
        <div className="space-y-1 rounded-xl bg-primary/5 px-4 py-3 text-sm">
          <p className="flex gap-2 text-muted-foreground">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
            <span>{suggestion.reasonSay ? sayIt(suggestion.reasonSay) : suggestion.reason}</span>
          </p>
          <Link
            href={compoundConverterHref(suggestion.query)}
            scroll={false}
            className="inline-flex items-center gap-1 pl-6 font-semibold text-primary-text transition hover:text-primary-text/80"
          >
            {numbers.text(suggestion.preview)}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}

export function CompoundConverter() {
  const t = useT();
  const sayIt = useSay();
  const router = useLocaleRouter();
  const [input, setInput] = React.useState('');
  const [submitted, setSubmitted] = React.useState<string | null>(null);

  const trimmed = input.trim();
  // Read again when the language's finder words arrive (after hydration, so a ?q= link is read
  // before them at first): the engine follows its connectors ("para", "na") and decimal comma.
  const finderLocaleVersion = React.useSyncExternalStore(subscribeFinderLocale, getFinderLocaleVersion, () => 0);
  const result = React.useMemo(() => (trimmed ? convertCompoundQuery(trimmed) : null), [trimmed, finderLocaleVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  // Errors wait for Enter (or a ?q= link), so half-typed text doesn't flash a warning.
  const showError = submitted !== null && submitted.trim() === trimmed;

  const applyQuery = React.useCallback((query: string) => {
    setInput(query);
    setSubmitted(query);
  }, []);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(trimmed);
    router.replace(trimmed ? compoundConverterHref(trimmed) : COMPOUND_CONVERTER_PATH, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <React.Suspense fallback={null}>
        <QueryFromUrl onQuery={applyQuery} />
      </React.Suspense>

      <form onSubmit={handleSubmit} className="space-y-2 rounded-3xl border border-border/60 bg-card px-5 py-5 shadow-lg">
        <label htmlFor="compound-query" className="text-sm font-semibold text-foreground">
          {t('Unit expression')}
        </label>
        <div className="flex gap-2">
          <Input
            id="compound-query"
            name="q"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('3 kN/cm² to MPa')}
            // Case changes the unit (mW vs MW), so phones mustn't capitalise or correct it.
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            className="h-11 rounded-xl border border-border/60 bg-[hsl(var(--control-background))] px-3 text-base font-medium text-foreground placeholder:text-muted-foreground focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary/20 sm:text-sm"
          />
          <Button type="submit" className="h-11 shrink-0 rounded-xl px-4">
            {t('Convert')}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {t('Multiply with · * or a space, divide with / or "per", powers as m2, m^2 or m². Leave out "to …" to see the value in SI and related units.')}
        </p>
      </form>

      <div aria-live="polite" className="space-y-4">
        {result?.ok && (
          <>
            {result.ambiguity && (
              <p className="flex gap-2 rounded-2xl border border-border/60 bg-primary/5 px-4 py-3 text-sm text-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
                <span>
                  {result.ambiguitySay ? sayIt(result.ambiguitySay) : result.ambiguity}{' '}
                  {t('Both readings are worked out below; type the symbol in its exact case to pick one.')}
                </span>
              </p>
            )}
            {result.answers.map((answer) => (
              <AnswerCard key={`${answer.from.display}:${answer.to?.display ?? ''}:${answer.siValue}`} answer={answer} />
            ))}
          </>
        )}
        {result && !result.ok && showError && <ErrorCard error={result.error} />}
        {result && !result.ok && !showError && (
          <p className="px-1 text-sm text-muted-foreground">{t('Press Enter to check this expression.')}</p>
        )}
      </div>

    </div>
  );
}

// Pieces of the page's server-rendered sentences that need the chosen language.

/** "length, mass, ... and amount of substance". */
export function BaseQuantities() {
  const t = useT();
  return <>{joinTranslated(BASE_DIMENSIONS.map((dimension) => t(dimension.quantity)), t)}</>;
}

/** "metre, kilogram, second, ...". */
export function BaseUnitNames() {
  const t = useT();
  return <>{BASE_DIMENSIONS.map((dimension) => t(dimension.unit)).join(', ')}</>;
}

/** Links to category converters in a sentence: "A, B and C". */
export function CategoryLinkList({ categories }: { categories: UnitCategory[] }) {
  const t = useT();
  const names = useNames();
  return (
    <>
      {categories.map((category, index) => (
        <React.Fragment key={category}>
          {index > 0 && (index === categories.length - 1 ? ` ${t('and')} ` : ', ')}
          <Link href={getCategoryPath(category)} className="font-semibold text-primary-text transition hover:text-primary-text/80">
            {names.categoryInSentence(category, unitData[category].name)}
          </Link>
        </React.Fragment>
      ))}
    </>
  );
}

/** The units that take SI prefixes: "m, g, s ... and mol". */
export function PrefixableUnits() {
  const t = useT();
  return <>{joinTranslated(PREFIXED_UNIT_SYMBOLS, t)}</>;
}
