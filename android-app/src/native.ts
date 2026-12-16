import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';

// What the app does differently from the website, in one place: API calls go to swapunits.com,
// links that leave the app open in a Chrome Custom Tab, and Android's back button closes an open
// menu or dialog, then goes back, then leaves the app.

const API_ORIGIN = 'https://swapunits.com';

/** android/app/src/main/java/com/swapunits/app/AppWindowPlugin.java */
const AppWindow = registerPlugin<{ setBackgroundColor(options: { color: string }): Promise<void> }>('AppWindow');

export const isNativeApp = Capacitor.isNativePlatform();

/**
 * The converter fetches FX rates and BTC prices from /api/fx, /api/fx/historical and
 * /api/fx-history, relative to the page. In the app the page is local, so those calls go to the
 * live site (with CapacitorHttp, native HTTP: the API sends no CORS headers). In a desktop browser
 * under `npm run dev`, Vite's proxy serves them instead.
 */
export function routeApiCallsToSite() {
  if (!isNativeApp) return;
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && input.startsWith('/api/')) {
      return originalFetch(`${API_ORIGIN}${input}`, init);
    }
    return originalFetch(input, init);
  };
}

/** Leaves the app (Android's back button with nothing left to go back to). */
export function exitApp() {
  if (isNativeApp) void App.exitApp();
}

export function openExternal(url: string) {
  if (isNativeApp) {
    void Browser.open({ url });
  } else {
    window.open(url, '_blank', 'noopener');
  }
}

/** Links the components render as plain <a> elements: external ones open outside the app. */
export function interceptExternalLinks(navigate: (href: string) => void) {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!anchor || anchor.hasAttribute('download')) return;
    const href = anchor.getAttribute('href') ?? '';
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    event.preventDefault();
    const url = new URL(anchor.href, window.location.href);
    if (url.origin === window.location.origin) navigate(`${url.pathname}${url.search}${url.hash}`);
    else openExternal(url.href);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}

const OPEN_LAYER_SELECTOR = [
  '[role="dialog"][data-state="open"]',
  '[role="menu"][data-state="open"]',
  '[role="listbox"]',
  '[data-radix-popper-content-wrapper]',
].join(',');

/** Android's back button: close what's open (as Escape does), else `goBack`. */
export function handleBackButton(goBack: () => void) {
  if (!isNativeApp) return () => {};
  const listener = App.addListener('backButton', () => {
    if (document.querySelector(OPEN_LAYER_SELECTOR)) {
      const target = document.activeElement ?? document.body;
      target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      return;
    }
    goBack();
  });
  return () => {
    void listener.then((handle) => handle.remove());
  };
}

/**
 * The status and navigation bars follow the app's theme, which can differ from the phone's when
 * it's chosen in Settings (ThemeProvider sets the `dark` class): light icons on the dark theme, and
 * the strips behind the bars in the page's own background colour.
 */
export function syncSystemBarsWithTheme() {
  if (!isNativeApp) return () => {};
  const root = document.documentElement;
  let dark: boolean | null = null;
  const apply = () => {
    const next = root.classList.contains('dark');
    if (next === dark) return;
    dark = next;
    void SystemBars.setStyle({ style: next ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
    // After the frame, so the body's background is the new theme's.
    requestAnimationFrame(() => {
      const color = toHexColor(getComputedStyle(document.body).backgroundColor);
      if (color) void AppWindow.setBackgroundColor({ color }).catch(() => {});
    });
  };
  apply();
  const observer = new MutationObserver(apply);
  observer.observe(root, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

/** rgb(5, 7, 20) → #050714 (Android's Color.parseColor reads hex only). */
function toHexColor(cssColor: string): string | null {
  const parts = cssColor.match(/\d+(\.\d+)?/g);
  if (!parts || parts.length < 3) return null;
  return `#${parts
    .slice(0, 3)
    .map((part) => Math.round(Number(part)).toString(16).padStart(2, '0'))
    .join('')}`;
}

/**
 * The home screen widget's rows open the app on their pair: swapunits://convert?category=…&from=…&to=…
 * (SwapUnitsWidget.java). A cold start reads the link the app was launched with; a running app
 * gets it as appUrlOpen.
 */
export function listenForConversionLinks(open: (pair: { category: string; fromUnit: string; toUnit: string }) => void) {
  if (!isNativeApp) return () => {};
  const handle = (url: string | undefined) => {
    if (!url) return;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'swapunits:' || parsed.host !== 'convert') return;
      const category = parsed.searchParams.get('category');
      const fromUnit = parsed.searchParams.get('from');
      const toUnit = parsed.searchParams.get('to');
      if (category && fromUnit && toUnit) open({ category, fromUnit, toUnit });
    } catch {
      // Not a link the app knows.
    }
  };
  void App.getLaunchUrl().then((launch) => handle(launch?.url));
  const listener = App.addListener('appUrlOpen', (event) => handle(event.url));
  return () => {
    void listener.then((handle) => handle.remove());
  };
}
