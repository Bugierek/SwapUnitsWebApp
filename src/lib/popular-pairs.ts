import type { UnitCategory } from '@/types';

// The homepage's "Popular conversions": the pairs people search for most, each label written the
// way it's searched. Every pair page is also linked from its category page and the unit pages and
// listed in the sitemap, so this list only decides which ones the homepage links directly; it's
// kept short so those links count. Each entry must be a pair page (pair-urls.test.ts checks).
export const HOME_POPULAR_PAIRS: Array<{ category: UnitCategory; from: string; to: string; label: string }> = [
  { category: 'Length', from: 'cm', to: 'in', label: 'Centimeters to Inches' },
  { category: 'Length', from: 'in', to: 'cm', label: 'Inches to Centimeters' },
  { category: 'Length', from: 'm', to: 'ft', label: 'Meters to Feet' },
  { category: 'Length', from: 'ft', to: 'm', label: 'Feet to Meters' },
  { category: 'Length', from: 'km', to: 'mi', label: 'Kilometers to Miles' },
  { category: 'Length', from: 'mi', to: 'km', label: 'Miles to Kilometers' },
  { category: 'Mass', from: 'kg', to: 'lb', label: 'Kilograms to Pounds' },
  { category: 'Mass', from: 'lb', to: 'kg', label: 'Pounds to Kilograms' },
  { category: 'Mass', from: 'g', to: 'oz', label: 'Grams to Ounces' },
  { category: 'Mass', from: 'oz', to: 'g', label: 'Ounces to Grams' },
  { category: 'Mass', from: 'st', to: 'kg', label: 'Stone to Kilograms' },
  { category: 'Temperature', from: '°C', to: '°F', label: 'Celsius to Fahrenheit' },
  { category: 'Temperature', from: '°F', to: '°C', label: 'Fahrenheit to Celsius' },
  { category: 'Area', from: 'm²', to: 'ft²', label: 'Square Meters to Square Feet' },
  { category: 'Area', from: 'ha', to: 'acre', label: 'Hectares to Acres' },
  { category: 'Volume', from: 'L', to: 'gal', label: 'Liters to Gallons' },
  { category: 'Volume', from: 'gal', to: 'L', label: 'Gallons to Liters' },
  { category: 'Volume', from: 'mL', to: 'fl oz', label: 'Milliliters to Fluid Ounces' },
  { category: 'Volume', from: 'cup', to: 'mL', label: 'Cups to Milliliters' },
  { category: 'Speed', from: 'km/h', to: 'mph', label: 'km/h to mph' },
  { category: 'Speed', from: 'mph', to: 'km/h', label: 'mph to km/h' },
  { category: 'Fuel Economy', from: 'MPG (US)', to: 'L/100km', label: 'MPG to L/100 km' },
  { category: 'Fuel Economy', from: 'L/100km', to: 'MPG (US)', label: 'L/100 km to MPG' },
  { category: 'Angle', from: '°', to: 'rad', label: 'Degrees to Radians' },
  { category: 'Pressure', from: 'psi', to: 'bar', label: 'PSI to Bar' },
  { category: 'Pressure', from: 'bar', to: 'psi', label: 'Bar to PSI' },
  { category: 'Pressure', from: 'psi', to: 'kPa', label: 'PSI to Kilopascals' },
  { category: 'Energy', from: 'kJ', to: 'kcal', label: 'Kilojoules to Kilocalories' },
  { category: 'Energy', from: 'kcal', to: 'kJ', label: 'Kilocalories to Kilojoules' },
  { category: 'Power', from: 'kW', to: 'hp', label: 'Kilowatts to Horsepower' },
  { category: 'Power', from: 'hp', to: 'kW', label: 'Horsepower to Kilowatts' },
  { category: 'Torque', from: 'N·m', to: 'lbf·ft', label: 'Newton Meters to Pound-feet' },
  { category: 'Data Storage', from: 'MB', to: 'GB', label: 'Megabytes to Gigabytes' },
  { category: 'Data Storage', from: 'GB', to: 'MB', label: 'Gigabytes to Megabytes' },
  { category: 'Data Transfer Rate', from: 'Mbps', to: 'MB/s', label: 'Mbps to MB/s' },
  { category: 'Typography', from: 'px', to: 'pt', label: 'Pixels to Points' },
];
