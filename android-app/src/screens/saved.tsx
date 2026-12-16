import * as React from 'react';

import { HistoryList } from '@/components/history-list';
import { PresetList } from '@/components/preset-list';
import type { ConversionHistoryItem, FavoriteItem, Preset } from '@/types';

import { useAppStrings } from '../strings';

type SavedScreenProps = {
  history: ConversionHistoryItem[];
  isLoadingHistory: boolean;
  onHistorySelect: (item: ConversionHistoryItem) => void;
  onClearHistory: () => void;
  favorites: FavoriteItem[];
  isLoadingFavorites: boolean;
  onFavoriteSelect: (preset: Preset | FavoriteItem) => void;
  onRemoveFavorite: (id: string) => void;
  onClearAllFavorites: () => void;
};

/** History and favorites: the website's own lists (its desktop sidebar), full width, recent conversions first. */
export function SavedScreen(props: SavedScreenProps) {
  const s = useAppStrings();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-2 pt-4 sm:px-3">
      <h1 className="px-2 text-2xl font-semibold tracking-tight text-foreground">{s('Saved')}</h1>
      <HistoryList
        items={props.history}
        onHistorySelect={props.onHistorySelect}
        onClearHistory={props.onClearHistory}
        className="flex-col"
        isLoading={props.isLoadingHistory}
      />
      <PresetList
        favorites={props.favorites}
        onFavoriteSelect={props.onFavoriteSelect}
        onRemoveFavorite={props.onRemoveFavorite}
        onClearAllFavorites={props.onClearAllFavorites}
        className="flex-col"
        isLoadingFavorites={props.isLoadingFavorites}
      />
      <p className="px-2 text-center text-xs text-muted-foreground">{s('Your history and favorites stay on this device.')}</p>
    </div>
  );
}
