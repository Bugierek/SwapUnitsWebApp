'use client';

import * as React from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';

import { BOTTOM_NOTICE_CLASS, NOTICE_PRIMARY_BUTTON_CLASS } from '@/components/bottom-notice';
// From the provider, not '@/i18n/hooks', which would tie the root layout to the unit data.
import { useT } from '@/i18n/locale-provider';
import { consentRequired } from '@/lib/consent-region';

/**
 * Google Analytics cookies, asked first only where the law requires consent: the EU/EEA, the UK and
 * Switzerland, told apart by the device's time zone (no request, no middleware; an unknown zone
 * asks). Elsewhere analytics start on and "Cookie settings" in the footer turns them off. The answer
 * is kept in localStorage, read after hydration, so the static HTML is the same for everyone. The
 * embeddable widget never shows the banner; browsers keep an iframe's storage apart from
 * swapunits.com's, so there it's simply off where consent is needed and on elsewhere.
 */

const CONSENT_KEY = 'swapunits-analytics-consent';
const DEFAULT_GA_ID = 'G-BTT0H5FGMD';
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || DEFAULT_GA_ID;
export const PRIVACY_POLICY_PATH = '/privacy.html';

type Choice = 'granted' | 'denied';
type ConsentState = { choice: Choice | null; open: boolean };

// The server and the hydration render: no answer, no banner.
const SERVER_STATE: ConsentState = { choice: null, open: false };
let state: ConsentState | null = null;
const listeners = new Set<() => void>();

/** The stored answer; with none, "on" where no consent is needed. */
function readChoice(): Choice | null {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(CONSENT_KEY);
  } catch {
    // Storage blocked: treated as no answer.
  }
  if (stored === 'granted' || stored === 'denied') return stored;
  return consentRequired(Intl.DateTimeFormat().resolvedOptions().timeZone) ? null : 'granted';
}

function getState(): ConsentState {
  if (!state) {
    const choice = readChoice();
    state = { choice, open: choice === null };
  }
  return state;
}

function setState(next: ConsentState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Google Analytics' cookies, on this host and the parent domain. */
function clearGaCookies() {
  const host = window.location.hostname;
  const domains = ['', host, `.${host.split('.').slice(-2).join('.')}`];
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim();
    if (name !== '_ga' && !name.startsWith('_ga_')) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
    }
  }
}

function saveChoice(choice: Choice) {
  try {
    window.localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // Storage blocked: the choice holds for this page view only.
  }
  // Google Analytics' own switch: a script already loaded stops sending.
  (window as unknown as Record<string, boolean>)[`ga-disable-${GA_MEASUREMENT_ID}`] = choice === 'denied';
  if (choice === 'denied') clearGaCookies();
  setState({ choice, open: false });
}

/** Shows the banner again (the footer's "Cookie settings"). */
export function openCookieSettings() {
  setState({ ...getState(), open: true });
}

const isWidgetPath = (pathname: string) => /^\/widget(?:\/|$)/.test(pathname);

/** The answer, and whether the banner is on screen (never in the widget, never before hydration). */
export function useAnalyticsConsent(): ConsentState {
  const current = React.useSyncExternalStore(subscribe, getState, () => SERVER_STATE);
  const inWidget = isWidgetPath(usePathname() ?? '/');
  return inWidget && current.open ? { ...current, open: false } : current;
}

/** gtag, loaded lazily. In development only with another ID or NEXT_PUBLIC_FORCE_GA_DEV. */
function GoogleAnalytics() {
  if (process.env.NODE_ENV !== 'production' && GA_MEASUREMENT_ID === DEFAULT_GA_ID && !process.env.NEXT_PUBLIC_FORCE_GA_DEV) {
    return null;
  }
  return (
    <>
      <Script strategy="lazyOnload" src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />
      <Script
        id="google-analytics"
        strategy="lazyOnload"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}', {
              page_path: window.location.pathname,
            });
          `,
        }}
      />
    </>
  );
}

export function AnalyticsConsent() {
  const t = useT();
  const { choice, open } = useAnalyticsConsent();

  return (
    <>
      {choice === 'granted' && <GoogleAnalytics />}
      {open && (
        <div role="region" aria-label={t('Cookie consent')} className={BOTTOM_NOTICE_CLASS}>
          <p>
            {t('We use Google Analytics cookies to see which pages and conversions people use. You can change your choice any time in Cookie settings.')}{' '}
            <a href={PRIVACY_POLICY_PATH} className="font-medium text-primary underline-offset-2 hover:underline">
              {t('Privacy policy')}
            </a>
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => saveChoice('denied')}
              className="inline-flex h-9 flex-1 items-center justify-center rounded-full border border-border bg-background px-4 font-semibold text-foreground transition hover:bg-muted"
            >
              {t('Reject')}
            </button>
            <button type="button" onClick={() => saveChoice('granted')} className={`${NOTICE_PRIMARY_BUTTON_CLASS} flex-1`}>
              {t('Accept')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
