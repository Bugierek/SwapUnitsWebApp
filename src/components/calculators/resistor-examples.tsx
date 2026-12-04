'use client';

import * as React from 'react';

import { useNumbers, useT } from '@/i18n/hooks';
import { BAND_COLORS, bandRoles, decodeBands, describeBand, formatOhms, type BandColor, type BandCount } from '@/lib/calculators/resistor';

// One band's color as a small square.
export function Swatch({ color }: { color: BandColor }) {
  return (
    <span
      className="inline-block h-4 w-4 shrink-0 rounded-sm border border-black/15 align-middle"
      style={{ backgroundColor: BAND_COLORS[color].swatch }}
      aria-hidden="true"
    />
  );
}

// "4 bands: 7, 5, ×10k, ±5 %".
function useBandsDescription() {
  const t = useT();
  const numbers = useNumbers();
  return (bands: BandColor[]) => {
    const roles = bandRoles(bands.length as BandCount);
    const parts = numbers.text(bands.map((color, index) => describeBand(color, roles[index])).join(', '));
    return roles.includes('tolerance')
      ? t.plural(bands.length, '{count} band: {parts}', '{count} bands: {parts}', { parts })
      : t.plural(bands.length, '{count} band: {parts}, no tolerance band', '{count} bands: {parts}, no tolerance band', { parts });
  };
}

// The standard's own examples, each drawn as its colors with the value they mark.
export function ResistorExamples({ examples }: { examples: BandColor[][] }) {
  const t = useT();
  const numbers = useNumbers();
  const describeBands = useBandsDescription();
  return (
    <ul className="space-y-2">
      {examples.map((bands) => {
        const decoded = decodeBands(bands)!;
        return (
          <li key={bands.join('-')} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex gap-1">
              {bands.map((color, index) => (
                <Swatch key={index} color={color} />
              ))}
            </span>
            <span>
              {bands.map((color) => t(BAND_COLORS[color].name)).join(', ')} ({describeBands(bands)}) ={' '}
              <span className="font-semibold text-foreground">
                {numbers.text(`${formatOhms(decoded.ohms)} ±${decoded.tolerancePercent} %`)}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
