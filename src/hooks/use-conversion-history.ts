'use client';

import { useState, useEffect } from 'react';
import type { ConversionHistoryItem, UnitCategory, ConversionHistoryMeta } from '@/types';

const HISTORY_KEY = 'swapUnitsConversionHistory';
const MAX_HISTORY_ITEMS = 8;
// Fired after every change, so every history list on the page (top bar, sidebar) shows it at once.
const HISTORY_EVENT = 'swapunits-history-change';

function readHistory(): ConversionHistoryItem[] {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error reading conversion history from localStorage:', error);
    return [];
  }
}

function writeHistory(items: ConversionHistoryItem[]) {
  try {
    if (items.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
    else localStorage.removeItem(HISTORY_KEY);
  } catch (error) {
    console.error('Error saving conversion history to localStorage:', error);
  }
  window.dispatchEvent(new Event(HISTORY_EVENT));
}

/** Saves a conversion to the recent list (any converter, any page). SI prefix conversions open the NIST table. */
export function addHistoryItem(itemData: {
  category: UnitCategory;
  fromValue: number;
  fromUnit: string;
  toValue: number;
  toUnit: string;
  meta?: ConversionHistoryMeta;
}) {
  const meta: ConversionHistoryMeta | undefined =
    itemData.category === 'SI Prefixes' && !itemData.meta
      ? {
          kind: 'si-prefix',
          route: '/standards/nist-si-tenfold',
          fromPrefixSymbol: itemData.fromUnit,
          toPrefixSymbol: itemData.toUnit,
          inputText: `${itemData.fromValue} ${itemData.fromUnit} to ${itemData.toUnit}`,
        }
      : itemData.meta;
  const newItem: ConversionHistoryItem = { ...itemData, ...(meta ? { meta } : {}), id: crypto.randomUUID(), timestamp: Date.now() };

  const history = readHistory();
  const last = history[0];
  if (
    last &&
    last.category === newItem.category &&
    last.fromUnit === newItem.fromUnit &&
    last.toUnit === newItem.toUnit &&
    last.fromValue === newItem.fromValue &&
    last.toValue === newItem.toValue
  ) {
    return;
  }
  writeHistory([newItem, ...history].slice(0, MAX_HISTORY_ITEMS));
}

export function clearHistory() {
  writeHistory([]);
}

export function useConversionHistory() {
  const [history, setHistory] = useState<ConversionHistoryItem[]>([]);

  useEffect(() => {
    const load = () => setHistory(readHistory());
    const onStorage = (event: StorageEvent) => {
      if (event.key === HISTORY_KEY || event.key === null) load();
    };
    load();
    window.addEventListener(HISTORY_EVENT, load);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(HISTORY_EVENT, load);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // isLoading: reading localStorage is synchronous, so there is never a loading state to show.
  return { history, addHistoryItem, clearHistory, isLoading: false };
}
