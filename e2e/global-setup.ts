import type { FullConfig } from '@playwright/test';
import { ALL_URLS } from './pages';

// `next dev` compiles a page on its first request, and pages compiling at the same time can write
// its build manifests over each other (a corrupt prerender-manifest.json, then a 500 on every page).
// So every page is requested once, one at a time, before the tests run in parallel. A deployed site
// (SMOKE_BASE_URL) needs no warming.
export default async function globalSetup(config: FullConfig) {
  if (process.env.SMOKE_BASE_URL) return;
  const baseURL = config.projects[0].use.baseURL!;
  for (const url of ALL_URLS) {
    const res = await fetch(baseURL + url);
    await res.arrayBuffer();
    if (res.status >= 500) throw new Error(`${url}: ${res.status} while warming the dev server`);
  }
}
