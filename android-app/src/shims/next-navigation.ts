import { useMemo } from 'react';
import { useAppRouter } from '../router';

// Stands in for next/navigation (vite.config.ts aliases it). The shared components the app
// renders read the query (the compound converter's ?q=) and the path; Next's router itself is
// replaced by the useLocaleRouter shim in link.tsx.

export function useSearchParams(): URLSearchParams {
  const { search } = useAppRouter().location;
  // One object per query string, like Next's, so effects that depend on it don't rerun every render.
  return useMemo(() => new URLSearchParams(search), [search]);
}

export function usePathname(): string {
  return useAppRouter().location.pathname;
}

export function notFound(): never {
  throw new Error('Not found');
}
