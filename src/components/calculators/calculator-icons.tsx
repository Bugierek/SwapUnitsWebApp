import { Cable, Omega, Rainbow, TrendingDown, Zap, type LucideIcon } from 'lucide-react';

import type { CalculatorSlug } from '@/lib/calculators/registry';

export const CALCULATOR_ICONS: Record<CalculatorSlug, LucideIcon> = {
  'watts-to-amps': Zap,
  'voltage-drop': TrendingDown,
  'resistor-color-code': Rainbow,
  'ohms-law': Omega,
  'wire-gauge': Cable,
};
