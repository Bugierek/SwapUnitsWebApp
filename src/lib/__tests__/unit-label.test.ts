import { describe, expect, it } from 'vitest';

import { unitNameForCount, unitNameInSentence } from '@/lib/unit-label';
import { unitData } from '@/lib/unit-data';
import type { UnitCategory } from '@/types';

// Unit names in result sentences ("1 tablespoon (US) equals 14,786.7648 cubic millimeters").

describe('unit names for a count', () => {
  it('counts the electrical and magnetic units as NIST writes them', () => {
    expect(unitNameForCount('Henry', 2)).toBe('Henries');
    expect(unitNameForCount('Millihenry', 5)).toBe('Millihenries');
    expect(unitNameForCount('Siemens', 2)).toBe('Siemens');
    expect(unitNameForCount('Gauss', 3)).toBe('Gauss');
    expect(unitNameForCount('Ampere-hour', 2)).toBe('Ampere-hours');
    expect(unitNameForCount('Foot-lambert', 14)).toBe('Foot-lamberts');
    expect(unitNameForCount('Ohm', 2)).toBe('Ohms');
  });

  it.each([
    ['Cubic Millimeter', 'Cubic Millimeters'],
    ['Tablespoon (US)', 'Tablespoons (US)'],
    ['Foot', 'Feet'],
    ['Square Foot', 'Square Feet'],
    ['Cubic Inch', 'Cubic Inches'],
    ['Inch of mercury', 'Inches of mercury'],
    ['Millimeter of mercury', 'Millimeters of mercury'],
    ['Mile per Gallon (US)', 'Miles per Gallon (US)'],
    ['Mile per gallon equivalent', 'Miles per gallon equivalent'],
    ['Foot per second', 'Feet per second'],
    ['Pound per square inch', 'Pounds per square inch'],
    ['Liter per 100 km', 'Liters per 100 km'],
    ['Watt-hour per kilometer', 'Watt-hours per kilometer'],
    ['Pound-force', 'Pounds-force'],
    ['Kilogram-force', 'Kilograms-force'],
    ['Pound-force Foot', 'Pound-force Feet'],
    ['Ounce-force Inch', 'Ounce-force Inches'],
    ['Kilocalorie (food)', 'Kilocalories (food)'],
    ['Short Ton (US)', 'Short Tons (US)'],
    ['BTU per hour', 'BTUs per hour'],
    ['Day', 'Days'],
    ['Satoshi', 'Satoshis'],
    ['Pascal second', 'Pascal seconds'],
    ['Pound-force second per square foot', 'Pound-force seconds per square foot'],
    ['Celsius degree (difference)', 'Celsius degrees (difference)'],
    ['BTU per hour square foot', 'BTUs per hour square foot'],
    ['Watt-hour per kilogram', 'Watt-hours per kilogram'],
    // No separate plural, or a symbol as the first word
    ['Stone', 'Stone'],
    ['Torr', 'Torr'],
    ['Horsepower (mechanical)', 'Horsepower (mechanical)'],
    ['Metric Horsepower (PS)', 'Metric Horsepower (PS)'],
    ['kWh per 100 km', 'kWh per 100 km'],
    ['Centipoise', 'Centipoise'],
    ['Centistokes', 'Centistokes'],
    ['Decitex', 'Decitex'],
    ['Denier', 'Denier'],
    ['Tog', 'Tog'],
    // Already plural
    ['Bits per second', 'Bits per second'],
    ['Kilobytes per second', 'Kilobytes per second'],
  ])('%s, 2 of them: %s', (name, plural) => {
    expect(unitNameForCount(name, 2)).toBe(plural);
    expect(unitNameForCount(name, 0.5)).toBe(plural);
  });

  it('keeps the singular for exactly 1, and makes plural names singular', () => {
    expect(unitNameForCount('Cubic Millimeter', 1)).toBe('Cubic Millimeter');
    expect(unitNameForCount('Foot', -1)).toBe('Foot');
    expect(unitNameForCount('Bits per second', 1)).toBe('Bit per second');
    expect(unitNameForCount('Megabytes per second', 1)).toBe('Megabyte per second');
  });

  it('gives every unit a plural (or keeps a name with none) and leaves 1 as written', () => {
    const unchanged = new Set([
      'Stone', 'Torr', 'Horsepower (mechanical)', 'Metric Horsepower (PS)', 'kWh per 100 km', 'kWh per 100 miles',
      'Hertz', 'Kilohertz', 'Megahertz', 'Gigahertz', 'Terahertz', 'Lux', 'Kilolux', 'Percent', 'Per mille',
      'Poise', 'Centipoise', 'Stokes', 'Centistokes', 'Clo', 'Tog', 'Tex', 'Decitex', 'Denier',
      'Nanosiemens', 'Microsiemens', 'Millisiemens', 'Siemens', 'Microsiemens per centimeter', 'Millisiemens per meter',
      'Decisiemens per meter', 'Millisiemens per centimeter', 'Siemens per meter', 'Milligauss', 'Gauss', 'Kilogauss',
      'Rem', 'Millirem', 'Rem per hour', 'Millirem per hour',
    ]);
    (Object.keys(unitData) as UnitCategory[])
      .filter((category) => !['Currency', 'Temperature', 'SI Prefixes'].includes(category))
      .forEach((category) =>
        unitData[category].units.forEach(({ name }) => {
          const plural = unitNameForCount(name, 2);
          if (/(bits|bytes) per/i.test(name)) {
            expect(unitNameForCount(name, 1), name).not.toBe(name);
            expect(plural, name).toBe(name);
          } else {
            expect(unitNameForCount(name, 1), name).toBe(name);
            expect(plural === name, name).toBe(unchanged.has(name));
          }
        }),
      );
  });
});

describe('unit names mid-sentence', () => {
  it.each([
    ['Tablespoon (US)', 'tablespoon (US)'],
    ['Mile per Gallon (UK)', 'mile per gallon (UK)'],
    ['Metric Horsepower (PS)', 'metric horsepower (PS)'],
    ['Kilocalorie (food)', 'kilocalorie (food)'],
    ['British Thermal Unit', 'British thermal unit'],
    ['BTU per hour', 'BTU per hour'],
    ['kWh per 100 km', 'kWh per 100 km'],
    ['Kilometer per kWh', 'kilometer per kWh'],
    ['Kilogram-force Meter', 'kilogram-force meter'],
    ['Cubic Millimeter', 'cubic millimeter'],
    ['Celsius', 'Celsius'],
    ['Fahrenheit degree (difference)', 'Fahrenheit degree (difference)'],
    ['BTU per hour foot °F', 'BTU per hour foot °F'],
  ])('%s -> %s', (name, inSentence) => {
    expect(unitNameInSentence(name)).toBe(inSentence);
  });
});
