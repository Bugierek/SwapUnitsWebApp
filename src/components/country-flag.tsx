// The business days calculator's country flags: the language flags (language-flag.tsx) and the
// other countries with holidays, drawn the same way.

import type { ReactNode } from 'react';

import { FlagSvg, LANGUAGE_FLAGS, horizontal, vertical } from '@/components/language-flag';

/** A five-pointed star's polygon points, centered at (cx, cy) with outer radius r. */
function star(cx: number, cy: number, r: number, rotation = 0): string {
  return Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? r : r * 0.382;
    const angle = ((rotation - 90 + index * 36) * Math.PI) / 180;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');
}

const UNION_JACK = (
  <>
    <rect x="0" y="0" width="30" height="20" fill="#012169" />
    <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="4" />
    <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="1.4" />
    <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="6" />
    <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.6" />
  </>
);

// The maple leaf's right half (x from the centre line, y down), mirrored for the left.
const LEAF_HALF = [
  [0, 3.4], [1.1, 5.6], [2.3, 5], [1.9, 8], [3.9, 6.4], [4.4, 7.6], [5.6, 7.3], [5, 9.4], [5.8, 9.9], [3, 12], [3.3, 13], [0.3, 12.6], [0.3, 15.2],
];
const MAPLE_LEAF = [...LEAF_HALF, ...[...LEAF_HALF].reverse().map(([x, y]) => [-x, y])].map(([x, y]) => `${15 + x},${y}`).join(' ');

const FLAGS: Record<string, ReactNode> = {
  ...LANGUAGE_FLAGS,
  GB: UNION_JACK,
  DE: horizontal(['#000000', '#DD0000', '#FFCE00']),
  IT: vertical(['#009246', '#FFFFFF', '#CE2B37']),
  BE: vertical(['#000000', '#FDDA24', '#EF3340']),
  NL: horizontal(['#AE1C28', '#FFFFFF', '#21468B']),
  // Green, white and red with the arms as a brown disc.
  MX: (
    <>
      {vertical(['#006847', '#FFFFFF', '#CE1126'])}
      <circle cx="15" cy="10" r="2.4" fill="#8C5A2B" />
    </>
  ),
  CO: (
    <>
      <rect x="0" y="0" width="30" height="10" fill="#FCD116" />
      <rect x="0" y="10" width="30" height="5" fill="#003893" />
      <rect x="0" y="15" width="30" height="5" fill="#CE1126" />
    </>
  ),
  // Green and red (2:3) with the armillary sphere and shield as simple marks on the line.
  PT: (
    <>
      <rect x="0" y="0" width="12" height="20" fill="#006600" />
      <rect x="12" y="0" width="18" height="20" fill="#FF0000" />
      <circle cx="12" cy="10" r="3.8" fill="none" stroke="#FFCC00" strokeWidth="1.3" />
      <rect x="10.7" y="8.4" width="2.6" height="3.2" fill="#FFFFFF" />
      <rect x="11.3" y="9" width="1.4" height="2" fill="#003399" />
    </>
  ),
  CA: (
    <>
      <rect x="0" y="0" width="30" height="20" fill="#FFFFFF" />
      <rect x="0" y="0" width="7.5" height="20" fill="#D80621" />
      <rect x="22.5" y="0" width="7.5" height="20" fill="#D80621" />
      <polygon points={MAPLE_LEAF} fill="#D80621" />
    </>
  ),
  // The Union Jack in the canton, the Commonwealth Star below it and the Southern Cross.
  AU: (
    <>
      <rect x="0" y="0" width="30" height="20" fill="#012169" />
      <svg x="0" y="0" width="15" height="10" viewBox="0 0 30 20">
        {UNION_JACK}
      </svg>
      <polygon points={star(7.5, 15, 2.6)} fill="#FFFFFF" />
      <polygon points={star(22.5, 16.4, 1.3)} fill="#FFFFFF" />
      <polygon points={star(22.5, 4.2, 1.3)} fill="#FFFFFF" />
      <polygon points={star(18.6, 9, 1.2)} fill="#FFFFFF" />
      <polygon points={star(26.4, 8, 1.2)} fill="#FFFFFF" />
      <polygon points={star(24.4, 11, 0.7)} fill="#FFFFFF" />
    </>
  ),
  // Saffron, white and green with the chakra as a navy ring.
  IN: (
    <>
      {horizontal(['#FF9933', '#FFFFFF', '#138808'])}
      <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth="0.7" />
      <circle cx="15" cy="10" r="0.6" fill="#000080" />
    </>
  ),
};

/** The flag of an ISO 3166 country code; nothing for a country without one here. */
export function CountryFlag({ country, className }: { country: string; className?: string }) {
  const flag = FLAGS[country];
  return flag ? <FlagSvg flag={flag} className={className} /> : null;
}
