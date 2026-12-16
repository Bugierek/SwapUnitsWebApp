import * as React from 'react';
import { flushSync } from 'react-dom';

import { UnitConverter, type UnitConverterHandle } from '@/components/unit-converter';
import { useT } from '@/i18n/hooks';
import { unitData } from '@/lib/unit-data';
import type { FavoriteItem, Preset } from '@/types';

import { useAppRouter, type ConverterPair } from '../router';

type ConvertScreenProps = {
  converterRef: React.RefObject<UnitConverterHandle>;
  /** A pair to open: a category link (its usual pair) or a unit page's link (the unit and its usual target). */
  pair?: ConverterPair;
  favorites: FavoriteItem[];
  onToggleFavorite: (favorite: Omit<FavoriteItem, 'id'>) => void;
  disableAddFavoriteButton: boolean;
};

/** A pair as a preset for the converter. */
export const pairPreset = (pair: ConverterPair): Preset => ({ ...pair, name: unitData[pair.category].name });

export function ConvertScreen({ converterRef, pair, favorites, onToggleFavorite, disableAddFavoriteButton }: ConvertScreenProps) {
  const t = useT();
  const { navigate } = useAppRouter();

  // A category or unit link opens its pair here, then the address goes back to '/'. Rendered as a
  // tap would (flushSync, after the effect): otherwise the converter's category effect resets the
  // units to the category's default pair.
  React.useEffect(() => {
    if (!pair) return;
    queueMicrotask(() => flushSync(() => converterRef.current?.handlePresetSelect(pairPreset(pair))));
    navigate('/', { replace: true });
  }, [pair, converterRef, navigate]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-0.5 pt-4 sm:px-3">
      <h1 className="sr-only">{t('SwapUnits – free online unit converter')}</h1>
      <UnitConverter
        ref={converterRef}
        className="min-h-[560px]"
        onToggleFavorite={onToggleFavorite}
        favorites={favorites}
        disableAddFavoriteButton={disableAddFavoriteButton}
      />
    </div>
  );
}
