import type { UnitCategory } from '@/types';
import { msg } from '@/i18n/translate';

// The homepage's "Popular conversions": the pairs people search for most, each label written the
// way it's searched. Every pair page is also linked from its category page and the unit pages and
// listed in the sitemap, so this list only decides which ones the homepage links directly; it's
// kept short so those links count. Each entry must be a pair page (pair-urls.test.ts checks).
export const HOME_POPULAR_PAIRS: Array<{ category: UnitCategory; from: string; to: string; label: string }> = [
  { category: 'Length', from: 'cm', to: 'in', label: msg('Centimeters to Inches') },
  { category: 'Length', from: 'in', to: 'cm', label: msg('Inches to Centimeters') },
  { category: 'Length', from: 'm', to: 'ft', label: msg('Meters to Feet') },
  { category: 'Length', from: 'ft', to: 'm', label: msg('Feet to Meters') },
  { category: 'Length', from: 'km', to: 'mi', label: msg('Kilometers to Miles') },
  { category: 'Length', from: 'mi', to: 'km', label: msg('Miles to Kilometers') },
  { category: 'Mass', from: 'kg', to: 'lb', label: msg('Kilograms to Pounds') },
  { category: 'Mass', from: 'lb', to: 'kg', label: msg('Pounds to Kilograms') },
  { category: 'Mass', from: 'g', to: 'oz', label: msg('Grams to Ounces') },
  { category: 'Mass', from: 'oz', to: 'g', label: msg('Ounces to Grams') },
  { category: 'Mass', from: 'st', to: 'kg', label: msg('Stone to Kilograms') },
  { category: 'Temperature', from: '°C', to: '°F', label: msg('Celsius to Fahrenheit') },
  { category: 'Temperature', from: '°F', to: '°C', label: msg('Fahrenheit to Celsius') },
  { category: 'Area', from: 'm²', to: 'ft²', label: msg('Square Meters to Square Feet') },
  { category: 'Area', from: 'ha', to: 'acre', label: msg('Hectares to Acres') },
  { category: 'Volume', from: 'L', to: 'gal', label: msg('Liters to Gallons') },
  { category: 'Volume', from: 'gal', to: 'L', label: msg('Gallons to Liters') },
  { category: 'Volume', from: 'mL', to: 'fl oz', label: msg('Milliliters to Fluid Ounces') },
  { category: 'Volume', from: 'cup', to: 'mL', label: msg('Cups to Milliliters') },
  { category: 'Speed', from: 'km/h', to: 'mph', label: msg('km/h to mph') },
  { category: 'Speed', from: 'mph', to: 'km/h', label: msg('mph to km/h') },
  { category: 'Fuel Economy', from: 'MPG (US)', to: 'L/100km', label: msg('MPG to L/100 km') },
  { category: 'Fuel Economy', from: 'L/100km', to: 'MPG (US)', label: msg('L/100 km to MPG') },
  { category: 'Angle', from: '°', to: 'rad', label: msg('Degrees to Radians') },
  { category: 'Pressure', from: 'psi', to: 'bar', label: msg('PSI to Bar') },
  { category: 'Pressure', from: 'bar', to: 'psi', label: msg('Bar to PSI') },
  { category: 'Pressure', from: 'psi', to: 'kPa', label: msg('PSI to Kilopascals') },
  { category: 'Energy', from: 'kJ', to: 'kcal', label: msg('Kilojoules to Kilocalories') },
  { category: 'Energy', from: 'kcal', to: 'kJ', label: msg('Kilocalories to Kilojoules') },
  { category: 'Power', from: 'kW', to: 'hp', label: msg('Kilowatts to Horsepower') },
  { category: 'Power', from: 'hp', to: 'kW', label: msg('Horsepower to Kilowatts') },
  { category: 'Torque', from: 'N·m', to: 'lbf·ft', label: msg('Newton Meters to Pound-feet') },
  { category: 'Data Storage', from: 'MB', to: 'GB', label: msg('Megabytes to Gigabytes') },
  { category: 'Data Storage', from: 'GB', to: 'MB', label: msg('Gigabytes to Megabytes') },
  { category: 'Data Transfer Rate', from: 'Mbps', to: 'MB/s', label: msg('Mbps to MB/s') },
  { category: 'Typography', from: 'px', to: 'pt', label: msg('Pixels to Points') },
];
