// Small flags drawn as SVG (3:2, simplified for about 20 × 14 px: emblems become simple marks, the
// colours and layout stay right). Decorative: the name is always written next to them. This file
// has the flags of the languages' countries (their Intl locale's region: the US for English, as the
// site's English is en-US, Brazil for Portuguese); country-flag.tsx adds the others for the
// business days calculator, so the header, on every page, loads only these.

import type { ReactNode } from 'react';

import { isLocale, localeCountry } from '@/i18n/config';
import { cn } from '@/lib/utils';

export const horizontal = (colors: string[]) =>
  colors.map((color, index) => <rect key={index} x="0" y={(20 / colors.length) * index} width="30" height={20 / colors.length} fill={color} />);

export const vertical = (colors: string[]) => colors.map((color, index) => <rect key={index} x={10 * index} y="0" width="10" height="20" fill={color} />);

export const LANGUAGE_FLAGS: Record<string, ReactNode> = {
  US: (
    <>
      {Array.from({ length: 13 }, (_, index) => (
        <rect key={index} x="0" y={(20 / 13) * index} width="30" height={20 / 13} fill={index % 2 === 0 ? '#B22234' : '#FFFFFF'} />
      ))}
      <rect x="0" y="0" width="12" height={(20 / 13) * 7} fill="#3C3B6E" />
      {[2, 5, 8].map((y) => [2, 6, 10].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" fill="#FFFFFF" />))}
    </>
  ),
  PL: horizontal(['#FFFFFF', '#DC143C']),
  FR: vertical(['#0055A4', '#FFFFFF', '#EF4135']),
  ES: (
    <>
      <rect x="0" y="0" width="30" height="20" fill="#AA151B" />
      <rect x="0" y="5" width="30" height="10" fill="#F1BF00" />
    </>
  ),
  // The rhombus and the globe, without the stars and motto.
  BR: (
    <>
      <rect x="0" y="0" width="30" height="20" fill="#009739" />
      <polygon points="15,2.2 27.4,10 15,17.8 2.6,10" fill="#FEDD00" />
      <circle cx="15" cy="10" r="4.6" fill="#012169" />
    </>
  ),
};

export function FlagSvg({ flag, className }: { flag: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 30 20" aria-hidden="true" focusable="false" className={cn('h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-border/70', className)}>
      {flag}
    </svg>
  );
}

export function LanguageFlag({ locale, className }: { locale: string; className?: string }) {
  const flag = isLocale(locale) ? LANGUAGE_FLAGS[localeCountry(locale)] : undefined;
  return flag ? <FlagSvg flag={flag} className={cn('h-3 w-[18px]', className)} /> : null;
}
