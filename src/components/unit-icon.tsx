import * as React from 'react';
import {
  Thermometer,
  Weight,
  Ruler,
  Clock,
  Gauge,
  AreaChart,
  Waves,
  CloudLightning,
  HelpCircle,
  GaugeCircle,
  Fuel,
  HardDrive,
  Network,
  Bitcoin,
  ArrowLeftRight,
  DollarSign,
  Zap,
  ArrowBigRightDash,
  Wrench,
  FlaskConical,
  TriangleRight,
  Rocket,
  RotateCw,
  AudioWaveform,
  Droplets,
  Scale,
  Sun,
  Percent,
  Type,
  type LucideIcon,
} from 'lucide-react';
import type { UnitCategory } from '@/types';

interface UnitIconProps extends React.SVGProps<SVGSVGElement> {
  category: UnitCategory | string;
}

// One icon per category (lucide-react only). A Record over UnitCategory, so a new category without
// an icon fails the type check.
const CATEGORY_ICONS: Record<UnitCategory, LucideIcon> = {
  Length: Ruler,
  Mass: Weight,
  Temperature: Thermometer,
  Time: Clock,
  Pressure: Gauge,
  Area: AreaChart,
  Volume: Waves,
  Energy: CloudLightning,
  Speed: GaugeCircle,
  Power: Zap,
  Force: ArrowBigRightDash,
  Torque: Wrench,
  Density: FlaskConical,
  'Fuel Economy': Fuel,
  'Data Storage': HardDrive,
  'Data Transfer Rate': Network,
  Bitcoin: Bitcoin,
  Currency: DollarSign,
  'SI Prefixes': ArrowLeftRight,
  Angle: TriangleRight,
  Acceleration: Rocket,
  'Angular Velocity': RotateCw,
  Frequency: AudioWaveform,
  'Flow Rate': Droplets,
  'Mass Flow Rate': Scale,
  Illuminance: Sun,
  Ratio: Percent,
  Typography: Type,
};

export const UnitIcon = React.memo(function UnitIconComponent({ category, ...props }: UnitIconProps) {
  const Icon = CATEGORY_ICONS[category as UnitCategory] ?? HelpCircle;
  return <Icon {...props} />;
});

UnitIcon.displayName = 'UnitIcon';
