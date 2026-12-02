import type { UnitCategory } from '@/types';

export type CategoryDefaultPair = {
  fromUnit: string;
  toUnit: string;
};

const CATEGORY_DEFAULT_PAIRS: Partial<Record<UnitCategory, CategoryDefaultPair>> = {
  Length: { fromUnit: 'm', toUnit: 'ft' },
  Mass: { fromUnit: 'kg', toUnit: 'g' },
  Temperature: { fromUnit: '°C', toUnit: '°F' },
  Time: { fromUnit: 's', toUnit: 'ms' },
  Pressure: { fromUnit: 'Pa', toUnit: 'atm' },
  Area: { fromUnit: 'm²', toUnit: 'ft²' },
  Volume: { fromUnit: 'L', toUnit: 'mL' },
  Energy: { fromUnit: 'J', toUnit: 'kJ' },
  Speed: { fromUnit: 'm/s', toUnit: 'km/h' },
  Power: { fromUnit: 'kW', toUnit: 'hp' },
  Force: { fromUnit: 'N', toUnit: 'lbf' },
  Torque: { fromUnit: 'N·m', toUnit: 'lbf·ft' },
  Density: { fromUnit: 'g/cm³', toUnit: 'kg/m³' },
  'Fuel Economy': { fromUnit: 'km/L', toUnit: 'MPG (US)' },
  'Data Storage': { fromUnit: 'GB', toUnit: 'MB' },
  'Data Transfer Rate': { fromUnit: 'Mbps', toUnit: 'MB/s' },
  Bitcoin: { fromUnit: 'BTC', toUnit: 'sat' },
  Currency: { fromUnit: 'EUR', toUnit: 'USD' },
  Angle: { fromUnit: '°', toUnit: 'rad' },
  Acceleration: { fromUnit: 'g₀', toUnit: 'm/s²' },
  'Angular Velocity': { fromUnit: 'rpm', toUnit: 'rad/s' },
  Frequency: { fromUnit: 'Hz', toUnit: 'rpm' },
  'Flow Rate': { fromUnit: 'L/min', toUnit: 'gal/min' },
  'Mass Flow Rate': { fromUnit: 'kg/h', toUnit: 'lb/h' },
  Illuminance: { fromUnit: 'lx', toUnit: 'fc' },
  Ratio: { fromUnit: '%', toUnit: 'ppm' },
  Typography: { fromUnit: 'px', toUnit: 'pt' },
  'Dynamic Viscosity': { fromUnit: 'Pa·s', toUnit: 'cP' },
  'Kinematic Viscosity': { fromUnit: 'cSt', toUnit: 'm²/s' },
  'Temperature Difference': { fromUnit: 'Δ°C', toUnit: 'Δ°F' },
  'Heat Flux': { fromUnit: 'W/m²', toUnit: 'BTU/(h·ft²)' },
  'Thermal Conductivity': { fromUnit: 'W/(m·K)', toUnit: 'BTU/(h·ft·°F)' },
  'Heat Transfer Coefficient': { fromUnit: 'W/(m²·K)', toUnit: 'BTU/(h·ft²·°F)' },
  'Thermal Insulance': { fromUnit: 'ft²·°F·h/BTU', toUnit: 'm²·K/W' },
  'Specific Heat Capacity': { fromUnit: 'kJ/(kg·K)', toUnit: 'BTU/(lb·°F)' },
  'Specific Energy': { fromUnit: 'MJ/kg', toUnit: 'BTU/lb' },
  'Energy Density': { fromUnit: 'MJ/m³', toUnit: 'BTU/ft³' },
  'Linear Density': { fromUnit: 'den', toUnit: 'dtex' },
  'Surface Density': { fromUnit: 'g/m²', toUnit: 'oz/yd²' },
  'Electric Current': { fromUnit: 'A', toUnit: 'mA' },
  'Voltage': { fromUnit: 'kV', toUnit: 'V' },
  'Resistance': { fromUnit: 'kΩ', toUnit: 'Ω' },
  'Electric Charge': { fromUnit: 'mAh', toUnit: 'Ah' },
  'Capacitance': { fromUnit: 'µF', toUnit: 'nF' },
  'Inductance': { fromUnit: 'mH', toUnit: 'µH' },
  'Conductance': { fromUnit: 'S', toUnit: 'mS' },
  'Electrical Conductivity': { fromUnit: 'µS/cm', toUnit: 'mS/cm' },
  'Magnetic Flux Density': { fromUnit: 'T', toUnit: 'G' },
  'Magnetic Field Strength': { fromUnit: 'Oe', toUnit: 'A/m' },
  'Magnetic Flux': { fromUnit: 'Wb', toUnit: 'Mx' },
  'Luminance': { fromUnit: 'cd/m²', toUnit: 'fL' },
};

export function getCategoryDefaultPair(category: UnitCategory): CategoryDefaultPair | null {
  return CATEGORY_DEFAULT_PAIRS[category] ?? null;
}
