// Small flags for the language menu, drawn as SVG (3:2, simplified for ~18 px: no coats of arms;
// the US flag stands for English, as the site's English is en-US). A language without a flag here
// shows none. Decorative: the language's name is always written next to it.

import type { ReactNode } from 'react';

/** A five-pointed star's polygon points, centered at (cx, cy) with outer radius r. */
function star(cx: number, cy: number, r: number, rotation = 0): string {
  return Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? r : r * 0.382;
    const angle = ((rotation - 90 + index * 36) * Math.PI) / 180;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');
}

const horizontal = (colors: string[]) =>
  colors.map((color, index) => (
    <rect key={index} x="0" y={(20 / colors.length) * index} width="30" height={20 / colors.length} fill={color} />
  ));

const vertical = (colors: string[]) =>
  colors.map((color, index) => <rect key={index} x={10 * index} y="0" width="10" height="20" fill={color} />);

const FLAGS: Record<string, ReactNode> = {
  en: (
    <>
      {Array.from({ length: 13 }, (_, index) => (
        <rect key={index} x="0" y={(20 / 13) * index} width="30" height={20 / 13} fill={index % 2 === 0 ? '#B22234' : '#FFFFFF'} />
      ))}
      <rect x="0" y="0" width="12" height={(20 / 13) * 7} fill="#3C3B6E" />
      {[2, 5, 8].map((y) => [2, 6, 10].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" fill="#FFFFFF" />))}
    </>
  ),
  pl: horizontal(['#FFFFFF', '#DC143C']),
  de: horizontal(['#000000', '#DD0000', '#FFCE00']),
  fr: vertical(['#0055A4', '#FFFFFF', '#EF4135']),
  it: vertical(['#009246', '#FFFFFF', '#CE2B37']),
  es: (
    <>
      <rect x="0" y="0" width="30" height="20" fill="#AA151B" />
      <rect x="0" y="5" width="30" height="10" fill="#F1BF00" />
    </>
  ),
  // Brazil (pt is Brazilian Portuguese): the rhombus and the globe, without the stars and motto.
  pt: (
    <>
      <rect x="0" y="0" width="30" height="20" fill="#009739" />
      <polygon points="15,2.2 27.4,10 15,17.8 2.6,10" fill="#FEDD00" />
      <circle cx="15" cy="10" r="4.6" fill="#012169" />
    </>
  ),
  zh: (
    <>
      <rect x="0" y="0" width="30" height="20" fill="#EE1C25" />
      <polygon points={star(5, 5, 3)} fill="#FFFF00" />
      <polygon points={star(10, 2, 1, 23)} fill="#FFFF00" />
      <polygon points={star(12, 4, 1, 45)} fill="#FFFF00" />
      <polygon points={star(12, 7, 1, 70)} fill="#FFFF00" />
      <polygon points={star(10, 9, 1, 21)} fill="#FFFF00" />
    </>
  ),
};

export function LanguageFlag({ locale, className = '' }: { locale: string; className?: string }) {
  const flag = FLAGS[locale];
  if (!flag) return null;
  return (
    <svg
      viewBox="0 0 30 20"
      aria-hidden="true"
      focusable="false"
      className={`h-3 w-[18px] shrink-0 overflow-hidden rounded-[2px] ring-1 ring-border/70 ${className}`}
    >
      {flag}
    </svg>
  );
}
