'use client';

// The provider for pages under /pl/: the bundle is imported here, so it loads with those pages
// (in their first JavaScript, before hydration) and on no others.
import * as React from 'react';
import { LocaleProvider } from '@/i18n/locale-provider';
import bundle from './index';

export default function Provider({ children }: { children: React.ReactNode }) {
  return <LocaleProvider initialBundle={bundle}>{children}</LocaleProvider>;
}
