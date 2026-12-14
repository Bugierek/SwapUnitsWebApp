import { Box, BrickWall, BriefcaseBusiness, Cake, CalendarClock, CalendarPlus, CalendarRange, Clock, Cable, Omega, PaintRoller, Palmtree, PersonStanding, Rainbow, Shovel, SquareDashed, TrendingDown, Waves, Zap, type LucideIcon } from 'lucide-react';

import type { CalculatorSlug } from '@/lib/calculators/registry';

export const CALCULATOR_ICONS: Record<CalculatorSlug, LucideIcon> = {
  height: PersonStanding,
  time: Clock,
  hours: CalendarClock,
  date: CalendarPlus,
  'days-between-dates': CalendarRange,
  age: Cake,
  'business-days': BriefcaseBusiness,
  'vacation-planner': Palmtree,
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
