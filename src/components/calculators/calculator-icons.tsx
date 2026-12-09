import { Box, BrickWall, Cable, Omega, PaintRoller, PersonStanding, Rainbow, Shovel, SquareDashed, TrendingDown, Waves, Zap, type LucideIcon } from 'lucide-react';

import type { CalculatorSlug } from '@/lib/calculators/registry';

export const CALCULATOR_ICONS: Record<CalculatorSlug, LucideIcon> = {
  height: PersonStanding,
  concrete: BrickWall,
  'square-footage': SquareDashed,
  'cubic-feet': Box,
  gravel: Shovel,
  paint: PaintRoller,
  'pool-volume': Waves,
  'watts-to-amps': Zap,
  'voltage-drop': TrendingDown,
  'resistor-color-code': Rainbow,
  'ohms-law': Omega,
  'wire-gauge': Cable,
};
