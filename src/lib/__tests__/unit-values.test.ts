import { describe, expect, it } from 'vitest';

import { convertNumericValue } from '@/lib/conversion-math';
import type { UnitCategory } from '@/types';

// Conversion factors checked against values computed independently from the exact definitions
// (1 lb = 0.45359237 kg, standard gravity 9.80665 m/s², US gallon = 231 in³, imperial gallon =
// 4.54609 L, IT BTU = 1055.05585262 J, conventional mmHg = 133.322387415 Pa) and against NIST
// SP 811 Appendix B. Expected values are the exact results, so they must match to 1e-9 relative.
// [category, value, from, to, expected]
const CASES: [string, number, string, string, number][] = [
  ['Power', 1, 'mW', 'W', 0.001], ['Power', 250, 'mW', 'hp', 0.000335255522398757], ['Power', 1, 'hp', 'W', 745.69987158227022], ['Power', 1, 'PS', 'W', 735.49875], ['Power', 1, 'kW', 'hp', 1.3410220895950278],
  ['Power', 100, 'PS', 'hp', 98.63200706], ['Power', 12000, 'BTU/h', 'kW', 3.516852842], ['Power', 1, 'BTU/h', 'W', 0.29307107017222],
  ['Force', 1, 'lbf', 'N', 4.4482216152605], ['Force', 1, 'kN', 'lbf', 224.80894309971], ['Force', 1, 'kgf', 'N', 9.80665], ['Force', 1, 'kip', 'kN', 4.4482216152605], ['Force', 1, 'N', 'dyn', 1e5],
  ['Force', 22, 'kN', 'kgf', 2243.3756685514421], ['Torque', 1, 'lbf·ft', 'N·m', 1.3558179483314004], ['Torque', 1, 'N·m', 'lbf·ft', 0.7375621492772654],
  ['Torque', 1, 'lbf·in', 'N·m', 0.1129848290276167], ['Torque', 120, 'lbf·in', 'lbf·ft', 10], ['Torque', 1, 'ozf·in', 'N·m', 0.00706155181422604], ['Torque', 25, 'kgf·m', 'N·m', 245.16625], ['Torque', 1, 'kgf·cm', 'N·cm', 9.80665],
  ['Density', 1, 'g/cm³', 'kg/m³', 1000], ['Density', 1, 'lb/ft³', 'kg/m³', 16.018463373960138], ['Density', 1, 'lb/in³', 'kg/m³', 27679.904710203125], ['Density', 1, 'lb/gal', 'kg/m³', 119.82642731689663],
  ['Density', 1000, 'kg/m³', 'lb/ft³', 62.42796057614462], ['Density', 1, 'g/mL', 'kg/L', 1], ['Density', 1, 'lb/ft³', 'lb/in³', 1/1728],
  ['Volume', 1, 'cup', 'mL', 236.5882365], ['Volume', 1, 'fl oz', 'mL', 29.5735295625], ['Volume', 1, 'tbsp', 'tsp', 3], ['Volume', 1, 'tbsp', 'mL', 14.78676478125], ['Volume', 1, 'tsp', 'mL', 4.92892159375],
  ['Volume', 1, 'pt', 'mL', 473.176473], ['Volume', 1, 'qt', 'L', 0.946352946], ['Volume', 1, 'gal', 'qt', 4], ['Volume', 1, 'cup', 'fl oz', 8],
  ['Volume', 1, 'gal (UK)', 'L', 4.54609], ['Volume', 1, 'pt (UK)', 'mL', 568.26125], ['Volume', 1, 'fl oz (UK)', 'mL', 28.4130625], ['Volume', 1, 'pt (UK)', 'fl oz (UK)', 20], ['Volume', 1, 'gal (UK)', 'gal', 1.2009499255],
  ['Volume', 1, 'in³', 'cm³', 16.387064], ['Volume', 1, 'yd³', 'm³', 0.764554857984], ['Volume', 1, 'gal', 'in³', 231], ['Volume', 1, 'yd³', 'ft³', 27],
  ['Mass', 1, 'st', 'lb', 14], ['Mass', 1, 'st', 'kg', 6.35029318], ['Mass', 1, 'ton (US)', 'lb', 2000], ['Mass', 1, 'ton (UK)', 'lb', 2240], ['Mass', 1, 'ton (UK)', 'kg', 1016.0469088],
  ['Pressure', 1, 'hPa', 'mbar', 1], ['Pressure', 1013.25, 'hPa', 'inHg', 29.921255579748476], ['Pressure', 1, 'atm', 'Torr', 760], ['Pressure', 1, 'atm', 'mmHg', 759.9998917], ['Pressure', 1, 'mmHg', 'Pa', 133.322387415],
  ['Pressure', 1, 'inHg', 'Pa', 3386.388640341], ['Pressure', 1, 'MPa', 'psi', 145.03773773], ['Pressure', 1, 'bar', 'hPa', 1000],
  ['Energy', 1, 'kWh', 'Wh', 1000], ['Energy', 1, 'Wh', 'J', 3600], ['Energy', 1, 'MJ', 'kWh', 0.2777777778], ['Energy', 1, 'eV', 'J', 1.602176634e-19], ['Energy', 1, 'thm', 'BTU', 100000], ['Energy', 1, 'thm', 'kWh', 29.30710701722],
  ['Speed', 1, 'ft/s', 'm/s', 0.3048], ['Speed', 88, 'ft/s', 'mph', 60],
  ['Data Storage', 1, 'GB', 'MB', 1000], ['Data Storage', 1, 'TB', 'GiB', 931.3225746154785], ['Data Storage', 1, 'GiB', 'MiB', 1024], ['Data Storage', 1, 'KiB', 'B', 1024], ['Data Storage', 1, 'KB', 'B', 1000], ['Data Storage', 1, 'GiB', 'GB', 1.073741824], ['Data Storage', 1, 'TiB', 'TB', 1.099511627776],
  // Angle to typography: exact values from the definitions (π for angles, 0.3048 m ft, 0.45359237 kg lb,
  // 231 in³ US gallon, 4.54609 L imperial gallon, 42-gallon barrel, CSS 1 in = 96 px = 72 pt).
  ['Angle', 180, '°', 'rad', Math.PI], ['Angle', 1, '°', 'arcmin', 60], ['Angle', 1, '°', 'arcsec', 3600], ['Angle', 1, 'turn', 'gon', 400],
  ['Angle', 1, 'turn', 'mil (NATO)', 6400], ['Angle', 1, 'turn', '°', 360], ['Angle', 1, 'mil (NATO)', '°', 0.05625], ['Angle', 1, 'gon', '°', 0.9], ['Angle', 1, 'rad', 'mrad', 1000],
  ['Acceleration', 1, 'g₀', 'm/s²', 9.80665], ['Acceleration', 1, 'g₀', 'ft/s²', 32.17404855643045], ['Acceleration', 1, 'cm/s²', 'mm/s²', 10],
  ['Acceleration', 20, 'km/h/s', 'm/s²', 50 / 9], ['Acceleration', 15, 'mph/s', 'm/s²', 6.7056],
  ['Angular Velocity', 60, 'rpm', 'rev/s', 1], ['Angular Velocity', 1, 'rpm', '°/s', 6], ['Angular Velocity', 30, 'rpm', 'rad/s', Math.PI], ['Angular Velocity', 1, 'rad/s', 'rad/min', 60],
  ['Frequency', 3000, 'rpm', 'Hz', 50], ['Frequency', 1, 'GHz', 'kHz', 1e6], ['Frequency', 1, 'THz', 'MHz', 1e6],
  ['Flow Rate', 1, 'gal/min', 'L/min', 3.785411784], ['Flow Rate', 1, 'gal (UK)/min', 'L/min', 4.54609], ['Flow Rate', 1, 'ft³/min', 'L/min', 28.316846592],
  ['Flow Rate', 1, 'm³/h', 'L/min', 50 / 3], ['Flow Rate', 1, 'bbl/d', 'L/h', 158.987294928 / 24], ['Flow Rate', 1, 'gal/h', 'gal/min', 1 / 60], ['Flow Rate', 1, 'ft³/s', 'ft³/min', 60],
  ['Flow Rate', 1, 'L/s', 'mL/min', 60000],
  ['Mass Flow Rate', 1, 'lb/h', 'kg/h', 0.45359237], ['Mass Flow Rate', 1, 't/h', 'kg/s', 5 / 18], ['Mass Flow Rate', 20, 'g/s', 'kg/h', 72], ['Mass Flow Rate', 1, 'lb/s', 'lb/h', 3600],
  ['Illuminance', 1, 'fc', 'lx', 10.763910416709722], ['Illuminance', 1, 'klx', 'lx', 1000],
  ['Ratio', 1, '%', 'ppm', 1e4], ['Ratio', 1, '%', 'bp', 100], ['Ratio', 1, '%', '‰', 10], ['Ratio', 1, 'ppm', 'ppb', 1000],
  ['Typography', 12, 'pt', 'px', 16], ['Typography', 1, 'pc', 'pt', 12], ['Typography', 1, 'in', 'px', 96], ['Typography', 1, 'pt', 'mm', 0.35277777777777775],
  ['Typography', 4, 'Q', 'mm', 1], ['Typography', 72, 'pt', 'cm', 2.54],
  // Viscosity to surface density: from the exact definitions above, the thermochemical calorie
  // (4.184 J), the Fahrenheit (and Rankine) degree as 5/9 K, 1 tog = 0.1 m²·K/W and NIST SP 811 B.9.
  ['Dynamic Viscosity', 1, 'P', 'cP', 100], ['Dynamic Viscosity', 1, 'cP', 'mPa·s', 1], ['Dynamic Viscosity', 1, 'Pa·s', 'cP', 1000],
  ['Dynamic Viscosity', 1, 'lb/(ft·s)', 'Pa·s', 0.45359237 / 0.3048], ['Dynamic Viscosity', 1, 'lbf·s/ft²', 'Pa·s', 4.4482216152605 / 0.09290304],
  ['Dynamic Viscosity', 1, 'reyn', 'Pa·s', 4.4482216152605 / 0.00064516], ['Dynamic Viscosity', 1, 'reyn', 'lbf·s/ft²', 144],
  ['Kinematic Viscosity', 1, 'St', 'cSt', 100], ['Kinematic Viscosity', 1, 'cSt', 'mm²/s', 1], ['Kinematic Viscosity', 1, 'cm²/s', 'St', 1], ['Kinematic Viscosity', 1, 'm²/s', 'cSt', 1e6],
  ['Kinematic Viscosity', 1, 'ft²/s', 'cSt', 92903.04], ['Kinematic Viscosity', 1, 'in²/s', 'cSt', 645.16], ['Kinematic Viscosity', 1, 'ft²/s', 'in²/s', 144],
  ['Temperature Difference', 10, 'Δ°C', 'Δ°F', 18], ['Temperature Difference', 1, 'ΔK', 'Δ°C', 1], ['Temperature Difference', 9, 'Δ°F', 'ΔK', 5],
  ['Temperature Difference', 1, 'Δ°R', 'Δ°F', 1], ['Temperature Difference', -5, 'Δ°C', 'Δ°F', -9],
  ['Heat Flux', 1, 'BTU/(h·ft²)', 'W/m²', 1055.05585262 / 3600 / 0.09290304], ['Heat Flux', 1, 'kW/m²', 'W/m²', 1000], ['Heat Flux', 1, 'W/cm²', 'kW/m²', 10],
  ['Heat Flux', 1, 'kcal/(h·m²)', 'W/m²', 4184 / 3600], ['Heat Flux', 1, 'cal/(s·cm²)', 'W/m²', 41840],
  ['Thermal Conductivity', 1, 'BTU/(h·ft·°F)', 'W/(m·K)', (1055.05585262 * 1.8) / 3600 / 0.3048], ['Thermal Conductivity', 1, 'BTU/(h·ft·°F)', 'BTU·in/(h·ft²·°F)', 12],
  ['Thermal Conductivity', 1, 'BTU·in/(h·ft²·°F)', 'W/(m·K)', (1055.05585262 * 1.8 * 0.0254) / 3600 / 0.09290304], ['Thermal Conductivity', 35, 'mW/(m·K)', 'W/(m·K)', 0.035],
  ['Thermal Conductivity', 1, 'kcal/(h·m·°C)', 'W/(m·K)', 4184 / 3600], ['Thermal Conductivity', 1, 'cal/(s·cm·°C)', 'W/(m·K)', 418.4],
  ['Heat Transfer Coefficient', 1, 'BTU/(h·ft²·°F)', 'W/(m²·K)', (1055.05585262 * 1.8) / 3600 / 0.09290304],
  ['Heat Transfer Coefficient', 1, 'kcal/(h·m²·°C)', 'W/(m²·K)', 4184 / 3600], ['Heat Transfer Coefficient', 1, 'cal/(s·cm²·°C)', 'W/(m²·K)', 41840],
  ['Thermal Insulance', 1, 'ft²·°F·h/BTU', 'm²·K/W', (0.09290304 * 3600) / 1.8 / 1055.05585262], ['Thermal Insulance', 1, 'clo', 'tog', 1.55],
  ['Thermal Insulance', 13.5, 'tog', 'm²·K/W', 1.35], ['Thermal Insulance', 1, 'clo', 'm²·K/W', 0.155],
  ['Specific Heat Capacity', 1, 'BTU/(lb·°F)', 'J/(kg·K)', 4186.8], ['Specific Heat Capacity', 1, 'cal/(g·°C)', 'kJ/(kg·K)', 4.184], ['Specific Heat Capacity', 1, 'kJ/(kg·K)', 'J/(kg·K)', 1000],
  ['Specific Energy', 1, 'BTU/lb', 'kJ/kg', 2.326], ['Specific Energy', 1, 'kWh/kg', 'MJ/kg', 3.6], ['Specific Energy', 1, 'Wh/kg', 'J/kg', 3600],
  ['Specific Energy', 1, 'kcal/kg', 'kJ/kg', 4.184], ['Specific Energy', 1, 'MJ/kg', 'kJ/kg', 1000],
  ['Energy Density', 1, 'BTU/ft³', 'J/m³', 1055.05585262 / 0.028316846592], ['Energy Density', 1, 'BTU/gal', 'J/m³', 1055.05585262 / 0.003785411784],
  ['Energy Density', 1, 'BTU/gal', 'BTU/ft³', 1728 / 231], ['Energy Density', 1, 'kWh/m³', 'MJ/m³', 3.6], ['Energy Density', 1, 'MJ/L', 'MJ/m³', 1000], ['Energy Density', 1, 'kWh/L', 'MJ/L', 3.6],
  ['Linear Density', 1, 'tex', 'den', 9], ['Linear Density', 1, 'tex', 'dtex', 10], ['Linear Density', 1, 'den', 'dtex', 10 / 9], ['Linear Density', 1, 'g/m', 'tex', 1000],
  ['Linear Density', 1, 'lb/ft', 'kg/m', 0.45359237 / 0.3048], ['Linear Density', 1, 'lb/in', 'lb/ft', 12], ['Linear Density', 1, 'kg/m', 'g/m', 1000],
  ['Surface Density', 1, 'oz/yd²', 'g/m²', 28.349523125 / 0.83612736], ['Surface Density', 1, 'oz/ft²', 'oz/yd²', 9], ['Surface Density', 1, 'lb/ft²', 'kg/m²', 0.45359237 / 0.09290304],
  ['Surface Density', 1, 'lb/ft²', 'oz/ft²', 16], ['Surface Density', 1, 'kg/m²', 'g/m²', 1000],
  ['Electric Current', 1, 'A', 'mA', 1000], ['Electric Current', 1, 'kA', 'A', 1000], ['Electric Current', 1, 'mA', 'µA', 1000], ['Electric Current', 1, 'µA', 'nA', 1000],
  ['Voltage', 1, 'kV', 'V', 1000], ['Voltage', 1, 'MV', 'kV', 1000], ['Voltage', 1, 'V', 'mV', 1000], ['Voltage', 1, 'mV', 'µV', 1000],
  ['Resistance', 1, 'kΩ', 'Ω', 1000], ['Resistance', 1, 'MΩ', 'kΩ', 1000], ['Resistance', 1, 'GΩ', 'MΩ', 1000], ['Resistance', 1, 'Ω', 'mΩ', 1000], ['Resistance', 1, 'mΩ', 'µΩ', 1000],
  ['Electric Charge', 1, 'Ah', 'C', 3600], ['Electric Charge', 1, 'mAh', 'C', 3.6], ['Electric Charge', 1, 'Ah', 'mAh', 1000], ['Electric Charge', 1, 'C', 'mC', 1000],
  ['Electric Charge', 1, 'mC', 'µC', 1000], ['Electric Charge', 1, 'µC', 'nC', 1000], ['Electric Charge', 1, 'nC', 'pC', 1000],
  ['Capacitance', 1, 'F', 'mF', 1000], ['Capacitance', 1, 'mF', 'µF', 1000], ['Capacitance', 1, 'µF', 'nF', 1000], ['Capacitance', 1, 'nF', 'pF', 1000],
  ['Inductance', 1, 'H', 'mH', 1000], ['Inductance', 1, 'mH', 'µH', 1000], ['Inductance', 1, 'µH', 'nH', 1000],
  ['Conductance', 1, 'S', 'mS', 1000], ['Conductance', 1, 'mS', 'µS', 1000], ['Conductance', 1, 'µS', 'nS', 1000],
  ['Electrical Conductivity', 1, 'mS/cm', 'µS/cm', 1000], ['Electrical Conductivity', 1, 'dS/m', 'mS/cm', 1], ['Electrical Conductivity', 1, 'S/m', 'mS/cm', 10],
  ['Electrical Conductivity', 1, 'mS/m', 'µS/cm', 10], ['Electrical Conductivity', 1, 'S/m', 'µS/cm', 10000],
  ['Magnetic Flux Density', 1, 'T', 'G', 10000], ['Magnetic Flux Density', 1, 'mT', 'G', 10], ['Magnetic Flux Density', 1, 'kG', 'T', 0.1],
  ['Magnetic Flux Density', 1, 'µT', 'mG', 10], ['Magnetic Flux Density', 1, 'µT', 'nT', 1000], ['Magnetic Flux Density', 1, 'G', 'mG', 1000],
  ['Magnetic Field Strength', 1, 'Oe', 'A/m', 1000 / (4 * Math.PI)], ['Magnetic Field Strength', 1, 'kA/m', 'Oe', 4 * Math.PI], ['Magnetic Field Strength', 1, 'kA/m', 'A/m', 1000],
  ['Magnetic Flux', 1, 'Wb', 'Mx', 1e8], ['Magnetic Flux', 1, 'µWb', 'Mx', 100], ['Magnetic Flux', 1, 'mWb', 'µWb', 1000], ['Magnetic Flux', 1, 'Wb', 'mWb', 1000],
  ['Luminance', 1, 'cd/ft²', 'cd/m²', 1 / 0.09290304], ['Luminance', 1, 'cd/in²', 'cd/m²', 1 / 0.00064516], ['Luminance', 1, 'cd/in²', 'cd/ft²', 144],
  ['Luminance', 1, 'fL', 'cd/m²', 1 / (Math.PI * 0.09290304)], ['Luminance', Math.PI, 'fL', 'cd/ft²', 1], ['Luminance', 1, 'La', 'cd/m²', 1e4 / Math.PI],
  ['Luminance', 1, 'sb', 'cd/m²', 1e4], ['Luminance', 1, 'sb', 'La', Math.PI],
  ['Radioactivity', 1, 'Ci', 'Bq', 3.7e10], ['Radioactivity', 1, 'mCi', 'MBq', 37], ['Radioactivity', 1, 'µCi', 'kBq', 37], ['Radioactivity', 1, 'nCi', 'Bq', 37],
  ['Radioactivity', 1, 'pCi', 'dpm', 2.22], ['Radioactivity', 1, 'Bq', 'dpm', 60], ['Radioactivity', 1, 'GBq', 'MBq', 1000], ['Radioactivity', 1, 'TBq', 'GBq', 1000],
  ['Radioactivity', 1, 'Ci', 'GBq', 37], ['Radioactivity', 1, 'kBq', 'Bq', 1000],
  ['Absorbed Dose', 1, 'Gy', 'rad', 100], ['Absorbed Dose', 1, 'rad', 'cGy', 1], ['Absorbed Dose', 1, 'mGy', 'mrad', 100], ['Absorbed Dose', 1, 'mGy', 'µGy', 1000], ['Absorbed Dose', 1, 'Gy', 'cGy', 100],
  ['Equivalent Dose', 1, 'Sv', 'rem', 100], ['Equivalent Dose', 1, 'mSv', 'mrem', 100], ['Equivalent Dose', 1, 'mrem', 'µSv', 10], ['Equivalent Dose', 1, 'Sv', 'mSv', 1000],
  ['Radiation Exposure', 1, 'R', 'C/kg', 2.58e-4], ['Radiation Exposure', 1, 'R', 'mR', 1000], ['Radiation Exposure', 1, 'mR', 'µR', 1000], ['Radiation Exposure', 1, 'C/kg', 'mC/kg', 1000],
  ['Dose Rate', 1, 'mrem/h', 'µSv/h', 10], ['Dose Rate', 1, 'mSv/h', 'µSv/h', 1000], ['Dose Rate', 1, 'rem/h', 'mrem/h', 1000], ['Dose Rate', 1, 'Sv/h', 'rem/h', 100],
  ['Amount of Substance', 1, 'lb-mol', 'mol', 453.59237], ['Amount of Substance', 1, 'kmol', 'mol', 1000], ['Amount of Substance', 1, 'mol', 'mmol', 1000],
  ['Amount of Substance', 1, 'mmol', 'µmol', 1000], ['Amount of Substance', 1, 'µmol', 'nmol', 1000],
  ['Molar Concentration', 1, 'mol/L', 'mmol/L', 1000], ['Molar Concentration', 1, 'mmol/L', 'mol/m³', 1], ['Molar Concentration', 1, 'mmol/L', 'µmol/L', 1000],
  ['Molar Concentration', 1, 'µmol/L', 'nmol/L', 1000],
  ['Mass Concentration', 1, 'g/dL', 'g/L', 10], ['Mass Concentration', 1, 'mg/dL', 'mg/L', 10], ['Mass Concentration', 1, 'g/L', 'mg/L', 1000],
  ['Mass Concentration', 1, 'ng/mL', 'µg/L', 1], ['Mass Concentration', 1, 'mg/L', 'µg/L', 1000],
  // unchanged existing units, for regression
  ['Length', 1, 'mi', 'km', 1.609344], ['Mass', 1, 'kg', 'lb', 2.2046226218], ['Volume', 1, 'gal', 'L', 3.785411784], ['Energy', 1, 'kWh', 'BTU', 3412.1416331], ['Pressure', 1, 'psi', 'kPa', 6.894757293168],
];

describe('unit conversion values', () => {
  it.each(CASES)('%s: %d %s to %s', (category, value, from, to, expected) => {
    const result = convertNumericValue(category as UnitCategory, from, to, value);
    expect(result).not.toBeNull();
    const relativeError = Math.abs((result as number) - expected) / Math.abs(expected);
    expect(relativeError).toBeLessThan(1e-9);
  });
});
