'use client';

// The provider for pages under /fr/: the bundle is imported here, so it loads with those pages
// (in their first JavaScript, before hydration) and on no others.
import * as React from 'react';
import { LocaleProvider } from '@/i18n/locale-provider';
import bundle from './index';

export default function Provider({ children }: { children: React.ReactNode }) {
  return <LocaleProvider initialBundle={bundle}>{children}</LocaleProvider>;
}

// Rendered by next/dynamic in locale-providers.tsx only so that the server HTML tells the browser
// to download this module's chunk early. It renders nothing.
export function Preload() {
  return null;
}
