// next.config.ts loads this file (through category-slugs.ts) and its loader doesn't resolve '@/':
// keep any runtime import here relative. Type-only imports are erased, so '@/' is fine for those.
import type { UnitCategory, UnitData, Preset, Unit, FavoriteItem, UnitNotation } from '@/types';
import type { CurrencyCode } from '@/lib/fx';

// Each category's base unit is its unit with factor 1, the one the others are defined in (the SI
// unit, or the SI unit in everyday size: litre, km/L). Special cases:
// Temperature: °C, °F and K by formula (conversion-math.ts), factors unused.
// Fuel Economy: km/L for fuel, kWh/100km for the EV units (unitType 'inverse_consumption').
// Data Storage: Byte (B). KB/MB/GB/TB are decimal (10³ steps, the SI meaning and what drive
//   makers use); KiB/MiB/GiB/TiB are the IEC binary units (2¹⁰ steps).
// Currency: factors are placeholders; live rates come through fxContext.
// Typography: Millimeter (mm); CSS fixes 1 in = 96 px = 72 pt = 6 pc = 25.4 mm.
// Two factor-1 units in one category (ΔK and Δ°C, mol/m³ and mmol/L): the first is the base.
//
// Factors for the US customary, imperial and gravitational units follow NIST SP 811 Appendix B
// and are computed from the exact definitions below rather than from its rounded table values.

const EPA_MPGE_WH_PER_GALLON = 33705; // EPA consumer-label MPGe constant (fueleconomy.gov / 40 CFR 600.116)
const US_GALLON_TO_LITER = 3.785411784; // 231 in³, exact; matches the Volume category's 'gal' factor below
const IMPERIAL_GALLON_TO_LITER = 4.54609; // exact (UK Weights and Measures Act 1985)
const POUND_TO_KG = 0.45359237; // exact (international avoirdupois pound)
const STANDARD_GRAVITY = 9.80665; // m/s², exact; defines the kilogram-force and pound-force
const POUND_FORCE_TO_NEWTON = POUND_TO_KG * STANDARD_GRAVITY; // 4.4482216152605 N
const BTU_IT_TO_JOULE = 1055.05585262; // International Table BTU, exact; same BTU as the Energy category
const MMHG_TO_PASCAL = 133.322387415; // conventional mmHg: 13.5951 g/cm³ × 1 mm × standard gravity
const LITER_GASOLINE_KWH_EQUIVALENCE = (EPA_MPGE_WH_PER_GALLON / 1000) / US_GALLON_TO_LITER; // ≈ 8.9039 kWh/L
const WH_PER_KM_FACTOR = LITER_GASOLINE_KWH_EQUIVALENCE * 1000; // converts Wh/km to km/L via inverse relationship
const MILES_TO_KILOMETERS = 1.609344;
const CUBIC_FOOT_TO_M3 = 0.028316846592; // 0.3048³, exact
const FOOT_TO_M = 0.3048; // exact (international foot)
const INCH_TO_M = 0.0254; // exact
const YARD_TO_M = 0.9144; // exact
const OUNCE_TO_KG = 0.028349523125; // exact, 1/16 lb
const KCAL_TO_JOULE = 4184; // thermochemical kilocalorie, exact
const FAHRENHEIT_DEGREE_TO_KELVIN = 5 / 9; // size of a °F (or °R) step in kelvin, exact
// km/L per mile per US gallon (1.609344 km ÷ 3.785411784 L).
const MPG_US_FACTOR = 0.425143707430272;

const fuelEconomyUnits: Unit[] = [
  { name: 'Kilometer per Liter', symbol: 'km/L', factor: 1, unitType: 'direct_efficiency' },
  { name: 'Liter per 100 km', symbol: 'L/100km', factor: 100, unitType: 'inverse_consumption' },
  { name: 'Liter per 100 miles', symbol: 'L/100mi', factor: 100 * MILES_TO_KILOMETERS, unitType: 'inverse_consumption' },
  { name: 'Mile per Gallon (US)', symbol: 'MPG (US)', factor: MPG_US_FACTOR, unitType: 'direct_efficiency' },
  { name: 'Mile per Gallon (UK)', symbol: 'MPG (UK)', factor: 0.3540061899346471, unitType: 'direct_efficiency' },
  // EPA's MPGe is miles per 33,705 Wh, the energy-equivalent of one US gallon of gasoline. The
  // EV units in this category already convert through that same constant, so 1 MPGe is exactly
  // 1 MPG (US) here: 120 MPGe = 33.705 kWh ÷ 1.2 = 28.0875 kWh/100mi.
  { name: 'Mile per gallon equivalent', symbol: 'MPGe', factor: MPG_US_FACTOR, unitType: 'direct_efficiency' },
  { name: 'Kilometer per kWh', symbol: 'km/kWh', factor: LITER_GASOLINE_KWH_EQUIVALENCE, unitType: 'direct_efficiency' }, 
  { name: 'Mile per kWh', symbol: 'mi/kWh', factor: 1.609344 * LITER_GASOLINE_KWH_EQUIVALENCE, unitType: 'direct_efficiency' }, 
  { name: 'kWh per 100 km', symbol: 'kWh/100km', factor: 100 * LITER_GASOLINE_KWH_EQUIVALENCE, unitType: 'inverse_consumption' }, 
  { name: 'kWh per 100 miles', symbol: 'kWh/100mi', factor: 100 * LITER_GASOLINE_KWH_EQUIVALENCE * MILES_TO_KILOMETERS, unitType: 'inverse_consumption' },
  { name: 'Watt-hour per kilometer', symbol: 'Wh/km', factor: WH_PER_KM_FACTOR, unitType: 'inverse_consumption' },
  { name: 'Watt-hour per mile', symbol: 'Wh/mi', factor: WH_PER_KM_FACTOR * MILES_TO_KILOMETERS, unitType: 'inverse_consumption' },
];

// Also the display order of the EV units, after the liquid-fuel ones. MPGe comes first so it sits
// next to MPG (US) / MPG (UK) in unit lists.
export const EV_FUEL_ECONOMY_UNIT_SYMBOLS = ['MPGe', 'km/kWh', 'mi/kWh', 'kWh/100km', 'kWh/100mi', 'Wh/km', 'Wh/mi'] as const;

export const isEvFuelEconomyUnit = (symbol: string): boolean =>
  (EV_FUEL_ECONOMY_UNIT_SYMBOLS as readonly string[]).includes(symbol);

export const isEvInvolvingFuelEconomyPair = (fromSymbol: string, toSymbol: string): boolean =>
  isEvFuelEconomyUnit(fromSymbol) || isEvFuelEconomyUnit(toSymbol);

fuelEconomyUnits.sort((a, b) => {
  const preferredOrderICE = ['km/L', 'L/100km', 'L/100mi', 'MPG (US)', 'MPG (UK)'];
  const preferredOrderEV: readonly string[] = EV_FUEL_ECONOMY_UNIT_SYMBOLS;

  const getUnitRank = (unit: Unit) => {
    let rank = 100;
    let index = -1;

    if (preferredOrderICE.includes(unit.symbol)) {
      index = preferredOrderICE.indexOf(unit.symbol);
      if (index !== -1) rank = index;
    } else if (preferredOrderEV.includes(unit.symbol)) {
      index = preferredOrderEV.indexOf(unit.symbol);
      if (index !== -1) rank = index + preferredOrderICE.length;
    }
    return rank;
  };

  const rankA = getUnitRank(a);
  const rankB = getUnitRank(b);
  if (rankA !== rankB) return rankA - rankB;
  return a.name.localeCompare(b.name);
});

// The fiat currencies (ECB reference rates via Frankfurter; factor 1 is a placeholder, rates arrive
// as fxContext). The Bitcoin category lists them too, as unitType 'currency', priced at the live BTC
// rate crossed with these ECB rates (conversion-math.ts).
const CURRENCY_UNITS: Unit[] = [
  { name: 'Euro', symbol: 'EUR', factor: 1 },
  { name: 'US Dollar', symbol: 'USD', factor: 1 },
  { name: 'British Pound', symbol: 'GBP', factor: 1 },
  { name: 'Swiss Franc', symbol: 'CHF', factor: 1 },
  { name: 'Japanese Yen', symbol: 'JPY', factor: 1 },
  { name: 'Polish Zloty', symbol: 'PLN', factor: 1 },
  { name: 'Canadian Dollar', symbol: 'CAD', factor: 1 },
  { name: 'Australian Dollar', symbol: 'AUD', factor: 1 },
  { name: 'New Zealand Dollar', symbol: 'NZD', factor: 1 },
  { name: 'Swedish Krona', symbol: 'SEK', factor: 1 },
  { name: 'Norwegian Krone', symbol: 'NOK', factor: 1 },
  { name: 'Danish Krone', symbol: 'DKK', factor: 1 },
  { name: 'Brazilian Real', symbol: 'BRL', factor: 1 },
  { name: 'Chinese Yuan', symbol: 'CNY', factor: 1 },
  { name: 'Czech Koruna', symbol: 'CZK', factor: 1 },
  { name: 'Hong Kong Dollar', symbol: 'HKD', factor: 1 },
  { name: 'Hungarian Forint', symbol: 'HUF', factor: 1 },
  { name: 'Indonesian Rupiah', symbol: 'IDR', factor: 1 },
  { name: 'Israeli Shekel', symbol: 'ILS', factor: 1 },
  { name: 'Indian Rupee', symbol: 'INR', factor: 1 },
  { name: 'Icelandic Krona', symbol: 'ISK', factor: 1 },
  { name: 'South Korean Won', symbol: 'KRW', factor: 1 },
  { name: 'Mexican Peso', symbol: 'MXN', factor: 1 },
  { name: 'Malaysian Ringgit', symbol: 'MYR', factor: 1 },
  { name: 'Philippine Peso', symbol: 'PHP', factor: 1 },
  { name: 'Romanian Leu', symbol: 'RON', factor: 1 },
  { name: 'Singapore Dollar', symbol: 'SGD', factor: 1 },
  { name: 'Thai Baht', symbol: 'THB', factor: 1 },
  { name: 'Turkish Lira', symbol: 'TRY', factor: 1 },
  { name: 'South African Rand', symbol: 'ZAR', factor: 1 },
];

export const unitData: Record<UnitCategory, UnitData> = {
  Currency: {
    name: 'Currency',
    units: CURRENCY_UNITS,
  },
  Length: {
    name: 'Length',
    units: [
      { name: 'Meter', symbol: 'm', factor: 1 },
      { name: 'Kilometer', symbol: 'km', factor: 1000 },
      { name: 'Centimeter', symbol: 'cm', factor: 0.01 },
      { name: 'Millimeter', symbol: 'mm', factor: 0.001 },
      { name: 'Micrometer', symbol: 'µm', factor: 1e-6 },
      { name: 'Nanometer', symbol: 'nm', factor: 1e-9 },
      { name: 'Mile', symbol: 'mi', factor: 1609.344 },
      { name: 'Foot', symbol: 'ft', factor: FOOT_TO_M },
      { name: 'Yard', symbol: 'yd', factor: YARD_TO_M },
      { name: 'Inch', symbol: 'in', factor: INCH_TO_M },
    ].sort((a,b) => a.factor - b.factor),
  },
  Mass: {
    name: 'Mass',
    units: [
      { name: 'Kilogram', symbol: 'kg', factor: 1 },
      { name: 'Gram', symbol: 'g', factor: 0.001 },
      { name: 'Milligram', symbol: 'mg', factor: 0.000001 },
      { name: 'Metric Ton', symbol: 't', factor: 1000 },
      { name: 'Pound', symbol: 'lb', factor: POUND_TO_KG },
      { name: 'Ounce', symbol: 'oz', factor: OUNCE_TO_KG },
      { name: 'Stone', symbol: 'st', factor: 6.35029318 }, // 14 lb
      { name: 'Short Ton (US)', symbol: 'ton (US)', factor: 907.18474 }, // 2000 lb
      { name: 'Long Ton (UK)', symbol: 'ton (UK)', factor: 1016.0469088 }, // 2240 lb
    ].sort((a,b) => a.factor - b.factor),
  },
  Temperature: {
    name: 'Temperature',
    units: [
      { name: 'Celsius', symbol: '°C', factor: 1 }, 
      { name: 'Fahrenheit', symbol: '°F', factor: 1 }, 
      { name: 'Kelvin', symbol: 'K', factor: 1 }, 
    ],
  },
  Time: {
    name: 'Time',
    units: [
      { name: 'Femtosecond', symbol: 'fs', factor: 1e-15 },
      { name: 'Picosecond', symbol: 'ps', factor: 1e-12 },
      { name: 'Nanosecond', symbol: 'ns', factor: 1e-9 },
      { name: 'Microsecond', symbol: 'µs', factor: 1e-6 },
      { name: 'Millisecond', symbol: 'ms', factor: 0.001 },
      { name: 'Second', symbol: 's', factor: 1 },
      { name: 'Minute', symbol: 'min', factor: 60 },
      { name: 'Hour', symbol: 'h', factor: 3600 },
      { name: 'Day', symbol: 'd', factor: 86400 },
      { name: 'Year', symbol: 'a', factor: 31557600 }, 
    ].sort((a, b) => a.factor - b.factor),
  },
   Pressure: {
    name: 'Pressure',
    units: [
      { name: 'Pascal', symbol: 'Pa', factor: 1 },
      { name: 'Kilopascal', symbol: 'kPa', factor: 1000 },
      { name: 'Bar', symbol: 'bar', factor: 100000 },
      { name: 'Atmosphere', symbol: 'atm', factor: 101325 },
      { name: 'Pound per square inch', symbol: 'psi', factor: 6894.757293168 },
      { name: 'Hectopascal', symbol: 'hPa', factor: 100 },
      // Same size as the hectopascal; weather reports use both.
      { name: 'Millibar', symbol: 'mbar', factor: 100 },
      { name: 'Megapascal', symbol: 'MPa', factor: 1e6 },
      { name: 'Millimeter of mercury', symbol: 'mmHg', factor: MMHG_TO_PASCAL },
      { name: 'Inch of mercury', symbol: 'inHg', factor: 25.4 * MMHG_TO_PASCAL },
      // Exactly 1/760 atm; differs from the conventional mmHg by about 1 part in 7 million.
      { name: 'Torr', symbol: 'Torr', factor: 101325 / 760 },
    ].sort((a,b) => a.factor - b.factor),
  },
  Area: {
    name: 'Area',
    units: [
        { name: 'Square Meter', symbol: 'm²', factor: 1 },
        { name: 'Square Kilometer', symbol: 'km²', factor: 1e6 },
        { name: 'Square Centimeter', symbol: 'cm²', factor: 0.0001 },
        { name: 'Square Millimeter', symbol: 'mm²', factor: 1e-6 },
        { name: 'Square Mile', symbol: 'mi²', factor: 2589988.110336 },
        { name: 'Square Yard', symbol: 'yd²', factor: 0.83612736 },
        { name: 'Square Foot', symbol: 'ft²', factor: 0.09290304 },
        { name: 'Square Inch', symbol: 'in²', factor: 0.00064516 },
        { name: 'Hectare', symbol: 'ha', factor: 10000 },
        { name: 'Acre', symbol: 'acre', factor: 4046.8564224 },
    ].sort((a,b) => a.factor - b.factor),
   },
    Volume: { 
        name: 'Volume',
        units: [ // Base unit is Liter (L)
            { name: 'Liter', symbol: 'L', factor: 1 },
            { name: 'Milliliter', symbol: 'mL', factor: 0.001 },
            { name: 'Cubic Meter', symbol: 'm³', factor: 1000 }, // 1 m³ = 1000 L
            { name: 'Cubic Centimeter', symbol: 'cm³', factor: 0.001 }, // Same as Milliliter
            { name: 'Cubic Millimeter', symbol: 'mm³', factor: 0.000001 },
            { name: 'Gallon (US)', symbol: 'gal', factor: 3.785411784 }, // US Gallon to L
            { name: 'Cubic Foot', symbol: 'ft³', factor: 28.316846592 }, // Cubic Foot to L
            { name: 'Cubic Inch', symbol: 'in³', factor: 0.016387064 }, // 2.54³ cm³, exact
            { name: 'Cubic Yard', symbol: 'yd³', factor: 764.554857984 }, // 0.9144³ m³, exact
            // US customary kitchen and liquid measures, all fractions of the 231 in³ US gallon.
            { name: 'Teaspoon (US)', symbol: 'tsp', factor: US_GALLON_TO_LITER / 768 },
            { name: 'Tablespoon (US)', symbol: 'tbsp', factor: US_GALLON_TO_LITER / 256 },
            { name: 'Fluid Ounce (US)', symbol: 'fl oz', factor: US_GALLON_TO_LITER / 128 },
            { name: 'Cup (US)', symbol: 'cup', factor: US_GALLON_TO_LITER / 16 },
            { name: 'Pint (US)', symbol: 'pt', factor: US_GALLON_TO_LITER / 8 },
            { name: 'Quart (US)', symbol: 'qt', factor: US_GALLON_TO_LITER / 4 },
            // Imperial measures. Named "Imperial ..." rather than "... (UK)" so the finder's
            // plain "fluid ounce" / "pint" / "gallon" keep meaning the US units, as "gallon" does now.
            { name: 'Imperial Fluid Ounce', symbol: 'fl oz (UK)', factor: IMPERIAL_GALLON_TO_LITER / 160 },
            { name: 'Imperial Pint', symbol: 'pt (UK)', factor: IMPERIAL_GALLON_TO_LITER / 8 },
            { name: 'Imperial Gallon', symbol: 'gal (UK)', factor: IMPERIAL_GALLON_TO_LITER },
        ].sort((a,b) => a.factor - b.factor),
    },
    Energy: {
        name: 'Energy',
        units: [
            { name: 'Joule', symbol: 'J', factor: 1 },
            { name: 'Kilojoule', symbol: 'kJ', factor: 1000 },
            // "Small" because the word "calorie" on its own means the food Calorie (kcal) in the
            // finder; this is the thermochemical calorie, 4.184 J exactly.
            { name: 'Small Calorie', symbol: 'cal', factor: 4.184 },
            { name: 'Kilocalorie (food)', symbol: 'kcal', factor: KCAL_TO_JOULE },
            { name: 'Kilowatt Hour', symbol: 'kWh', factor: 3.6e6 },
            { name: 'British Thermal Unit', symbol: 'BTU', factor: BTU_IT_TO_JOULE },
            { name: 'Watt Hour', symbol: 'Wh', factor: 3600 },
            { name: 'Megajoule', symbol: 'MJ', factor: 1e6 },
            // Exact since the 2019 SI redefinition fixed the elementary charge.
            { name: 'Electronvolt', symbol: 'eV', factor: 1.602176634e-19 },
            // 100,000 BTU (IT), the "therm (EC)" in NIST SP 811; the U.S. therm there is 0.02% smaller.
            { name: 'Therm', symbol: 'thm', factor: 100000 * BTU_IT_TO_JOULE },
        ].sort((a,b) => a.factor - b.factor),
    },
    Speed: {
        name: 'Speed',
        units: [
            { name: 'Meter per second', symbol: 'm/s', factor: 1 },
            { name: 'Kilometer per hour', symbol: 'km/h', factor: 1 / 3.6 },
            { name: 'Mile per hour', symbol: 'mph', factor: 0.44704 },
            // International knot: exactly 1 nautical mile (1852 m) per hour.
            { name: 'Knot', symbol: 'kn', factor: 1852 / 3600 },
            { name: 'Foot per second', symbol: 'ft/s', factor: 0.3048 },
        ].sort((a,b) => a.factor - b.factor),
    },
    'Fuel Economy': { 
        name: 'Fuel Economy',
        units: fuelEconomyUnits,
    },
    'Data Storage': {
        name: 'Data Storage',
        units: [
            { name: 'Byte', symbol: 'B', factor: 1 },
            // Decimal (SI) units, as NIST, IEC 80000-13 and drive makers define them. The symbol
            // stays "KB" rather than SI "kB": pair URLs are built from symbols.
            { name: 'Kilobyte', symbol: 'KB', factor: 1e3 },
            { name: 'Megabyte', symbol: 'MB', factor: 1e6 },
            { name: 'Gigabyte', symbol: 'GB', factor: 1e9 },
            { name: 'Terabyte', symbol: 'TB', factor: 1e12 },
            // IEC binary units: what Windows and RAM sizes report while labelling them "GB".
            { name: 'Kibibyte', symbol: 'KiB', factor: 1024 },
            { name: 'Mebibyte', symbol: 'MiB', factor: 1024 ** 2 },
            { name: 'Gibibyte', symbol: 'GiB', factor: 1024 ** 3 },
            { name: 'Tebibyte', symbol: 'TiB', factor: 1024 ** 4 },
        ].sort((a,b) => a.factor - b.factor),
    },
    'Data Transfer Rate': {
        name: 'Data Transfer Rate',
        units: [
            { name: 'Bits per second', symbol: 'bps', factor: 1 },
            { name: 'Kilobits per second', symbol: 'Kbps', factor: 1000 },
            { name: 'Megabits per second', symbol: 'Mbps', factor: 1e6 },
            { name: 'Gigabits per second', symbol: 'Gbps', factor: 1e9 },
            { name: 'Bytes per second', symbol: 'B/s', factor: 8 },
            { name: 'Kilobytes per second', symbol: 'KB/s', factor: 8 * 1000 },
            { name: 'Megabytes per second', symbol: 'MB/s', factor: 8 * 1e6 },
        ].sort((a,b) => a.factor - b.factor),
    },
    'SI Prefixes': {
    name: 'SI Unit Prefixes',
    units: [
      { name: 'Yocto (10⁻²⁴)', symbol: 'y', factor: 1e-24 },
      { name: 'Zepto (10⁻²¹)', symbol: 'z', factor: 1e-21 },
      { name: 'Atto (10⁻¹⁸)', symbol: 'a', factor: 1e-18 },
      { name: 'Femto (10⁻¹⁵)', symbol: 'f', factor: 1e-15 },
      { name: 'Pico (10⁻¹²)', symbol: 'p', factor: 1e-12 },
      { name: 'Nano (10⁻⁹)', symbol: 'n', factor: 1e-9 },
      { name: 'Micro (10⁻⁶)', symbol: 'µ', factor: 1e-6 },
      { name: 'Milli (10⁻³)', symbol: 'm', factor: 1e-3 },
      { name: 'Centi (10⁻²)', symbol: 'c', factor: 1e-2 },
      { name: 'Deci (10⁻¹)', symbol: 'd', factor: 1e-1 },
      { name: 'Deca (10¹)', symbol: 'da', factor: 10 },
      { name: 'Hecto (10²)', symbol: 'h', factor: 1e2 },
      { name: 'Kilo (10³)', symbol: 'k', factor: 1e3 },
      { name: 'Mega (10⁶)', symbol: 'M', factor: 1e6 },
      { name: 'Giga (10⁹)', symbol: 'G', factor: 1e9 },
      { name: 'Tera (10¹²)', symbol: 'T', factor: 1e12 },
      { name: 'Peta (10¹⁵)', symbol: 'P', factor: 1e15 },
      { name: 'Exa (10¹⁸)', symbol: 'E', factor: 1e18 },
      { name: 'Zetta (10²¹)', symbol: 'Z', factor: 1e21 },
      { name: 'Yotta (10²⁴)', symbol: 'Y', factor: 1e24 },
    ],
  },
  Bitcoin: {
    name: 'Bitcoin',
    units: [
      { name: 'Satoshi', symbol: 'sat', factor: 1e-8 },
      { name: 'Bitcoin', symbol: 'BTC', factor: 1 },
      // BTC and sat in each fiat currency, at the live price. Pairs of two currencies stay
      // Currency's (the same units, listed before Bitcoin in categoryDisplayOrder: getPairOwnerCategory).
      ...CURRENCY_UNITS.map((unit): Unit => ({ ...unit, unitType: 'currency' })),
    ],
  },
  // The categories below come last on purpose: the finder's alias index follows this object's
  // order, so where a symbol here matches an older one case-insensitively (kN/kn, PS/ps, Nm/nm)
  // the older unit stays the default and the parser picks the new one from context or exact case.
  Power: {
    name: 'Power',
    units: [
      // Milliwatt sorts first (by factor), so the alias index reads an all-lowercase "mw" as
      // milliwatts ("5mw laser"); "MW" typed in capitals is still the megawatt.
      { name: 'Milliwatt', symbol: 'mW', factor: 1e-3 },
      { name: 'Watt', symbol: 'W', factor: 1 },
      { name: 'Kilowatt', symbol: 'kW', factor: 1e3 },
      { name: 'Megawatt', symbol: 'MW', factor: 1e6 },
      { name: 'Gigawatt', symbol: 'GW', factor: 1e9 },
      // 550 ft·lbf/s ≈ 745.70 W.
      { name: 'Horsepower (mechanical)', symbol: 'hp', factor: 550 * 0.3048 * POUND_FORCE_TO_NEWTON },
      // 75 kgf·m/s = 735.49875 W (PS / CV / pk).
      { name: 'Metric Horsepower (PS)', symbol: 'PS', factor: 75 * STANDARD_GRAVITY },
      { name: 'BTU per hour', symbol: 'BTU/h', factor: BTU_IT_TO_JOULE / 3600 },
    ].sort((a, b) => a.factor - b.factor),
  },
  Force: {
    name: 'Force',
    units: [
      { name: 'Newton', symbol: 'N', factor: 1 },
      { name: 'Kilonewton', symbol: 'kN', factor: 1e3 },
      { name: 'Dyne', symbol: 'dyn', factor: 1e-5 },
      { name: 'Kilogram-force', symbol: 'kgf', factor: STANDARD_GRAVITY },
      { name: 'Pound-force', symbol: 'lbf', factor: POUND_FORCE_TO_NEWTON },
      { name: 'Kip', symbol: 'kip', factor: 1000 * POUND_FORCE_TO_NEWTON }, // 1,000 lbf
    ].sort((a, b) => a.factor - b.factor),
  },
  Torque: {
    name: 'Torque',
    units: [
      { name: 'Newton Meter', symbol: 'N·m', factor: 1 },
      { name: 'Newton Centimeter', symbol: 'N·cm', factor: 0.01 },
      { name: 'Kilogram-force Meter', symbol: 'kgf·m', factor: STANDARD_GRAVITY },
      { name: 'Kilogram-force Centimeter', symbol: 'kgf·cm', factor: STANDARD_GRAVITY / 100 },
      { name: 'Pound-force Foot', symbol: 'lbf·ft', factor: POUND_FORCE_TO_NEWTON * 0.3048 },
      { name: 'Pound-force Inch', symbol: 'lbf·in', factor: POUND_FORCE_TO_NEWTON * 0.0254 },
      { name: 'Ounce-force Inch', symbol: 'ozf·in', factor: (POUND_FORCE_TO_NEWTON / 16) * 0.0254 },
    ].sort((a, b) => a.factor - b.factor),
  },
  Density: {
    name: 'Density',
    units: [
      { name: 'Kilogram per cubic meter', symbol: 'kg/m³', factor: 1 },
      { name: 'Gram per cubic centimeter', symbol: 'g/cm³', factor: 1000 },
      // g/mL and kg/L are the same density as g/cm³; g/L is the same as kg/m³.
      { name: 'Gram per milliliter', symbol: 'g/mL', factor: 1000 },
      { name: 'Kilogram per liter', symbol: 'kg/L', factor: 1000 },
      { name: 'Gram per liter', symbol: 'g/L', factor: 1 },
      { name: 'Pound per cubic foot', symbol: 'lb/ft³', factor: POUND_TO_KG / CUBIC_FOOT_TO_M3 },
      { name: 'Pound per cubic inch', symbol: 'lb/in³', factor: POUND_TO_KG / 0.000016387064 },
      { name: 'Pound per gallon (US)', symbol: 'lb/gal', factor: POUND_TO_KG / (US_GALLON_TO_LITER / 1000) },
    ].sort((a, b) => a.factor - b.factor),
  },
  // Newer categories come after every older one, so where a symbol or alias is shared (pt is the
  // pint, mm/cm/in are Length's), the older unit stays the default and context picks the newer one
  // ("12 pt to px"). Add new categories at the end.
  Angle: {
    name: 'Angle',
    units: [
      { name: 'Radian', symbol: 'rad', factor: 1 },
      { name: 'Milliradian', symbol: 'mrad', factor: 1e-3 },
      { name: 'Degree', symbol: '°', factor: Math.PI / 180 },
      { name: 'Arcminute', symbol: 'arcmin', factor: Math.PI / 10800 }, // 1/60 degree
      { name: 'Arcsecond', symbol: 'arcsec', factor: Math.PI / 648000 }, // 1/3600 degree
      { name: 'Gradian', symbol: 'gon', factor: Math.PI / 200 }, // 400 per turn
      { name: 'Turn', symbol: 'turn', factor: 2 * Math.PI },
      // Not a bare "mil": in the US that's a thousandth of an inch ("6 mil plastic").
      { name: 'NATO mil', symbol: 'mil (NATO)', factor: Math.PI / 3200 }, // 6,400 per turn
    ].sort((a, b) => a.factor - b.factor),
  },
  Acceleration: {
    name: 'Acceleration',
    units: [
      { name: 'Meter per second squared', symbol: 'm/s²', factor: 1 },
      { name: 'Centimeter per second squared', symbol: 'cm/s²', factor: 0.01 },
      { name: 'Millimeter per second squared', symbol: 'mm/s²', factor: 0.001 },
      { name: 'Foot per second squared', symbol: 'ft/s²', factor: 0.3048 },
      { name: 'Standard gravity', symbol: 'g₀', factor: STANDARD_GRAVITY },
      { name: 'Kilometer per hour per second', symbol: 'km/h/s', factor: 1000 / 3600 },
      { name: 'Mile per hour per second', symbol: 'mph/s', factor: (MILES_TO_KILOMETERS * 1000) / 3600 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Angular Velocity': {
    name: 'Angular Velocity',
    units: [
      { name: 'Radian per second', symbol: 'rad/s', factor: 1 },
      { name: 'Radian per minute', symbol: 'rad/min', factor: 1 / 60 },
      { name: 'Degree per second', symbol: '°/s', factor: Math.PI / 180 },
      { name: 'Revolution per minute', symbol: 'rpm', factor: (2 * Math.PI) / 60 },
      { name: 'Revolution per second', symbol: 'rev/s', factor: 2 * Math.PI },
    ].sort((a, b) => a.factor - b.factor),
  },
  Frequency: {
    name: 'Frequency',
    units: [
      { name: 'Hertz', symbol: 'Hz', factor: 1 },
      { name: 'Kilohertz', symbol: 'kHz', factor: 1e3 },
      { name: 'Megahertz', symbol: 'MHz', factor: 1e6 },
      { name: 'Gigahertz', symbol: 'GHz', factor: 1e9 },
      { name: 'Terahertz', symbol: 'THz', factor: 1e12 },
      // Also in Angular Velocity: as a frequency, one revolution per minute is 1/60 Hz.
      { name: 'Revolution per minute', symbol: 'rpm', factor: 1 / 60 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Flow Rate': {
    name: 'Flow Rate',
    units: [
      { name: 'Cubic meter per second', symbol: 'm³/s', factor: 1 },
      { name: 'Cubic meter per hour', symbol: 'm³/h', factor: 1 / 3600 },
      { name: 'Liter per second', symbol: 'L/s', factor: 1e-3 },
      { name: 'Liter per minute', symbol: 'L/min', factor: 1e-3 / 60 },
      { name: 'Liter per hour', symbol: 'L/h', factor: 1e-3 / 3600 },
      { name: 'Milliliter per minute', symbol: 'mL/min', factor: 1e-6 / 60 },
      { name: 'Gallon per minute (US)', symbol: 'gal/min', factor: US_GALLON_TO_LITER / 1000 / 60 },
      { name: 'Gallon per hour (US)', symbol: 'gal/h', factor: US_GALLON_TO_LITER / 1000 / 3600 },
      { name: 'Imperial gallon per minute', symbol: 'gal (UK)/min', factor: IMPERIAL_GALLON_TO_LITER / 1000 / 60 },
      { name: 'Cubic foot per minute', symbol: 'ft³/min', factor: CUBIC_FOOT_TO_M3 / 60 },
      { name: 'Cubic foot per second', symbol: 'ft³/s', factor: CUBIC_FOOT_TO_M3 },
      // The petroleum barrel: 42 US gallons.
      { name: 'Barrel per day (oil)', symbol: 'bbl/d', factor: (42 * US_GALLON_TO_LITER) / 1000 / 86400 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Mass Flow Rate': {
    name: 'Mass Flow Rate',
    units: [
      { name: 'Kilogram per second', symbol: 'kg/s', factor: 1 },
      { name: 'Kilogram per minute', symbol: 'kg/min', factor: 1 / 60 },
      { name: 'Kilogram per hour', symbol: 'kg/h', factor: 1 / 3600 },
      { name: 'Gram per second', symbol: 'g/s', factor: 1e-3 },
      { name: 'Metric ton per hour', symbol: 't/h', factor: 1000 / 3600 },
      { name: 'Pound per second', symbol: 'lb/s', factor: POUND_TO_KG },
      { name: 'Pound per minute', symbol: 'lb/min', factor: POUND_TO_KG / 60 },
      { name: 'Pound per hour', symbol: 'lb/h', factor: POUND_TO_KG / 3600 },
    ].sort((a, b) => a.factor - b.factor),
  },
  Illuminance: {
    name: 'Illuminance',
    units: [
      { name: 'Lux', symbol: 'lx', factor: 1 },
      { name: 'Kilolux', symbol: 'klx', factor: 1e3 },
      // One lumen per square foot: 1 ÷ 0.3048² lx.
      { name: 'Foot-candle', symbol: 'fc', factor: 1 / (0.3048 * 0.3048) },
    ].sort((a, b) => a.factor - b.factor),
  },
  Ratio: {
    name: 'Percent and ppm',
    units: [
      { name: 'Percent', symbol: '%', factor: 1 },
      { name: 'Per mille', symbol: '‰', factor: 0.1 },
      { name: 'Basis point', symbol: 'bp', factor: 0.01 },
      { name: 'Part per million', symbol: 'ppm', factor: 1e-4 },
      { name: 'Part per billion', symbol: 'ppb', factor: 1e-7 },
    ].sort((a, b) => a.factor - b.factor),
  },
  Typography: {
    name: 'Typography',
    units: [
      { name: 'Millimeter', symbol: 'mm', factor: 1 },
      { name: 'Centimeter', symbol: 'cm', factor: 10 },
      { name: 'Inch', symbol: 'in', factor: 25.4 },
      { name: 'Pixel (CSS)', symbol: 'px', factor: 25.4 / 96 },
      { name: 'Point', symbol: 'pt', factor: 25.4 / 72 },
      { name: 'Pica', symbol: 'pc', factor: 25.4 / 6 },
      { name: 'Quarter-millimeter', symbol: 'Q', factor: 0.25 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Dynamic Viscosity': {
    name: 'Dynamic Viscosity',
    units: [
      { name: 'Pascal second', symbol: 'Pa·s', factor: 1 },
      { name: 'Millipascal second', symbol: 'mPa·s', factor: 1e-3 },
      { name: 'Poise', symbol: 'P', factor: 0.1 },
      { name: 'Centipoise', symbol: 'cP', factor: 1e-3 },
      { name: 'Pound per foot second', symbol: 'lb/(ft·s)', factor: POUND_TO_KG / FOOT_TO_M },
      { name: 'Pound-force second per square foot', symbol: 'lbf·s/ft²', factor: POUND_FORCE_TO_NEWTON / (FOOT_TO_M * FOOT_TO_M) },
      { name: 'Reyn', symbol: 'reyn', factor: POUND_FORCE_TO_NEWTON / (INCH_TO_M * INCH_TO_M) },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Kinematic Viscosity': {
    name: 'Kinematic Viscosity',
    units: [
      { name: 'Square meter per second', symbol: 'm²/s', factor: 1 },
      { name: 'Square centimeter per second', symbol: 'cm²/s', factor: 1e-4 },
      { name: 'Square millimeter per second', symbol: 'mm²/s', factor: 1e-6 },
      { name: 'Stokes', symbol: 'St', factor: 1e-4 },
      { name: 'Centistokes', symbol: 'cSt', factor: 1e-6 },
      { name: 'Square foot per second', symbol: 'ft²/s', factor: FOOT_TO_M * FOOT_TO_M },
      { name: 'Square inch per second', symbol: 'in²/s', factor: INCH_TO_M * INCH_TO_M },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Temperature Difference': {
    name: 'Temperature Difference',
    units: [
      { name: 'Kelvin (difference)', symbol: 'ΔK', factor: 1 },
      { name: 'Celsius degree (difference)', symbol: 'Δ°C', factor: 1 },
      { name: 'Fahrenheit degree (difference)', symbol: 'Δ°F', factor: FAHRENHEIT_DEGREE_TO_KELVIN },
      { name: 'Rankine degree (difference)', symbol: 'Δ°R', factor: FAHRENHEIT_DEGREE_TO_KELVIN },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Heat Flux': {
    name: 'Heat Flux',
    units: [
      { name: 'Watt per square meter', symbol: 'W/m²', factor: 1 },
      { name: 'Kilowatt per square meter', symbol: 'kW/m²', factor: 1e3 },
      { name: 'Watt per square centimeter', symbol: 'W/cm²', factor: 1e4 },
      { name: 'BTU per hour square foot', symbol: 'BTU/(h·ft²)', factor: BTU_IT_TO_JOULE / (3600 * FOOT_TO_M * FOOT_TO_M) },
      { name: 'Kilocalorie per hour square meter', symbol: 'kcal/(h·m²)', factor: KCAL_TO_JOULE / 3600 },
      { name: 'Calorie per second square centimeter', symbol: 'cal/(s·cm²)', factor: 4.184e4 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Thermal Conductivity': {
    name: 'Thermal Conductivity',
    units: [
      { name: 'Watt per meter kelvin', symbol: 'W/(m·K)', factor: 1 },
      { name: 'Milliwatt per meter kelvin', symbol: 'mW/(m·K)', factor: 1e-3 },
      { name: 'BTU per hour foot °F', symbol: 'BTU/(h·ft·°F)', factor: BTU_IT_TO_JOULE / (3600 * FOOT_TO_M * FAHRENHEIT_DEGREE_TO_KELVIN) },
      { name: 'BTU inch per hour square foot °F', symbol: 'BTU·in/(h·ft²·°F)', factor: BTU_IT_TO_JOULE * INCH_TO_M / (3600 * FOOT_TO_M * FOOT_TO_M * FAHRENHEIT_DEGREE_TO_KELVIN) },
      { name: 'Kilocalorie per hour meter °C', symbol: 'kcal/(h·m·°C)', factor: KCAL_TO_JOULE / 3600 },
      { name: 'Calorie per second centimeter °C', symbol: 'cal/(s·cm·°C)', factor: 418.4 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Heat Transfer Coefficient': {
    name: 'U-value (Heat Transfer)',
    units: [
      { name: 'Watt per square meter kelvin', symbol: 'W/(m²·K)', factor: 1 },
      { name: 'BTU per hour square foot °F', symbol: 'BTU/(h·ft²·°F)', factor: BTU_IT_TO_JOULE / (3600 * FOOT_TO_M * FOOT_TO_M * FAHRENHEIT_DEGREE_TO_KELVIN) },
      { name: 'Kilocalorie per hour square meter °C', symbol: 'kcal/(h·m²·°C)', factor: KCAL_TO_JOULE / 3600 },
      { name: 'Calorie per second square centimeter °C', symbol: 'cal/(s·cm²·°C)', factor: 4.184e4 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Thermal Insulance': {
    name: 'R-value (Insulation)',
    units: [
      { name: 'Square meter kelvin per watt', symbol: 'm²·K/W', factor: 1 },
      { name: 'Square foot °F hour per BTU', symbol: 'ft²·°F·h/BTU', factor: FOOT_TO_M * FOOT_TO_M * FAHRENHEIT_DEGREE_TO_KELVIN * 3600 / BTU_IT_TO_JOULE },
      { name: 'Clo', symbol: 'clo', factor: 0.155 },
      { name: 'Tog', symbol: 'tog', factor: 0.1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Specific Heat Capacity': {
    name: 'Specific Heat Capacity',
    units: [
      { name: 'Joule per kilogram kelvin', symbol: 'J/(kg·K)', factor: 1 },
      { name: 'Kilojoule per kilogram kelvin', symbol: 'kJ/(kg·K)', factor: 1e3 },
      { name: 'Calorie per gram °C', symbol: 'cal/(g·°C)', factor: 4184 },
      { name: 'BTU per pound °F', symbol: 'BTU/(lb·°F)', factor: BTU_IT_TO_JOULE / (POUND_TO_KG * FAHRENHEIT_DEGREE_TO_KELVIN) },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Specific Energy': {
    name: 'Specific Energy',
    units: [
      { name: 'Joule per kilogram', symbol: 'J/kg', factor: 1 },
      { name: 'Kilojoule per kilogram', symbol: 'kJ/kg', factor: 1e3 },
      { name: 'Megajoule per kilogram', symbol: 'MJ/kg', factor: 1e6 },
      { name: 'Watt-hour per kilogram', symbol: 'Wh/kg', factor: 3600 },
      { name: 'Kilowatt-hour per kilogram', symbol: 'kWh/kg', factor: 3.6e6 },
      { name: 'BTU per pound', symbol: 'BTU/lb', factor: BTU_IT_TO_JOULE / POUND_TO_KG },
      { name: 'Kilocalorie per kilogram', symbol: 'kcal/kg', factor: KCAL_TO_JOULE },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Energy Density': {
    name: 'Energy Density',
    units: [
      { name: 'Joule per cubic meter', symbol: 'J/m³', factor: 1 },
      { name: 'Megajoule per cubic meter', symbol: 'MJ/m³', factor: 1e6 },
      { name: 'Kilowatt-hour per cubic meter', symbol: 'kWh/m³', factor: 3.6e6 },
      { name: 'Megajoule per liter', symbol: 'MJ/L', factor: 1e9 },
      { name: 'Kilowatt-hour per liter', symbol: 'kWh/L', factor: 3.6e9 },
      { name: 'BTU per cubic foot', symbol: 'BTU/ft³', factor: BTU_IT_TO_JOULE / CUBIC_FOOT_TO_M3 },
      { name: 'BTU per gallon (US)', symbol: 'BTU/gal', factor: BTU_IT_TO_JOULE / (US_GALLON_TO_LITER / 1000) },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Linear Density': {
    name: 'Linear Density',
    units: [
      { name: 'Kilogram per meter', symbol: 'kg/m', factor: 1 },
      { name: 'Gram per meter', symbol: 'g/m', factor: 1e-3 },
      { name: 'Tex', symbol: 'tex', factor: 1e-6 },
      { name: 'Decitex', symbol: 'dtex', factor: 1e-7 },
      { name: 'Denier', symbol: 'den', factor: 1e-3 / 9000 },
      { name: 'Pound per foot', symbol: 'lb/ft', factor: POUND_TO_KG / FOOT_TO_M },
      { name: 'Pound per inch', symbol: 'lb/in', factor: POUND_TO_KG / INCH_TO_M },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Surface Density': {
    name: 'Surface Density',
    units: [
      { name: 'Kilogram per square meter', symbol: 'kg/m²', factor: 1 },
      { name: 'Gram per square meter', symbol: 'g/m²', factor: 1e-3 },
      { name: 'Ounce per square yard', symbol: 'oz/yd²', factor: OUNCE_TO_KG / (YARD_TO_M * YARD_TO_M) },
      { name: 'Ounce per square foot', symbol: 'oz/ft²', factor: OUNCE_TO_KG / (FOOT_TO_M * FOOT_TO_M) },
      { name: 'Pound per square foot', symbol: 'lb/ft²', factor: POUND_TO_KG / (FOOT_TO_M * FOOT_TO_M) },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Electric Current': {
    name: 'Electric Current',
    units: [
      { name: 'Nanoampere', symbol: 'nA', factor: 1e-9 },
      { name: 'Microampere', symbol: 'µA', factor: 1e-6 },
      { name: 'Milliampere', symbol: 'mA', factor: 1e-3 },
      { name: 'Ampere', symbol: 'A', factor: 1 },
      { name: 'Kiloampere', symbol: 'kA', factor: 1e3 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Voltage': {
    name: 'Voltage',
    units: [
      { name: 'Microvolt', symbol: 'µV', factor: 1e-6 },
      { name: 'Millivolt', symbol: 'mV', factor: 1e-3 },
      { name: 'Volt', symbol: 'V', factor: 1 },
      { name: 'Kilovolt', symbol: 'kV', factor: 1e3 },
      { name: 'Megavolt', symbol: 'MV', factor: 1e6 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Resistance': {
    name: 'Resistance',
    units: [
      { name: 'Microohm', symbol: 'µΩ', factor: 1e-6 },
      { name: 'Milliohm', symbol: 'mΩ', factor: 1e-3 },
      { name: 'Ohm', symbol: 'Ω', factor: 1 },
      { name: 'Kiloohm', symbol: 'kΩ', factor: 1e3 },
      { name: 'Megaohm', symbol: 'MΩ', factor: 1e6 },
      { name: 'Gigaohm', symbol: 'GΩ', factor: 1e9 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Electric Charge': {
    name: 'Electric Charge',
    units: [
      { name: 'Picocoulomb', symbol: 'pC', factor: 1e-12 },
      { name: 'Nanocoulomb', symbol: 'nC', factor: 1e-9 },
      { name: 'Microcoulomb', symbol: 'µC', factor: 1e-6 },
      { name: 'Millicoulomb', symbol: 'mC', factor: 1e-3 },
      { name: 'Coulomb', symbol: 'C', factor: 1 },
      { name: 'Milliampere-hour', symbol: 'mAh', factor: 3.6 },
      { name: 'Ampere-hour', symbol: 'Ah', factor: 3600 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Capacitance': {
    name: 'Capacitance',
    units: [
      { name: 'Picofarad', symbol: 'pF', factor: 1e-12 },
      { name: 'Nanofarad', symbol: 'nF', factor: 1e-9 },
      { name: 'Microfarad', symbol: 'µF', factor: 1e-6 },
      { name: 'Millifarad', symbol: 'mF', factor: 1e-3 },
      { name: 'Farad', symbol: 'F', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Inductance': {
    name: 'Inductance',
    units: [
      { name: 'Nanohenry', symbol: 'nH', factor: 1e-9 },
      { name: 'Microhenry', symbol: 'µH', factor: 1e-6 },
      { name: 'Millihenry', symbol: 'mH', factor: 1e-3 },
      { name: 'Henry', symbol: 'H', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Conductance': {
    name: 'Conductance',
    units: [
      { name: 'Nanosiemens', symbol: 'nS', factor: 1e-9 },
      { name: 'Microsiemens', symbol: 'µS', factor: 1e-6 },
      { name: 'Millisiemens', symbol: 'mS', factor: 1e-3 },
      { name: 'Siemens', symbol: 'S', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Electrical Conductivity': {
    name: 'Electrical Conductivity',
    units: [
      { name: 'Microsiemens per centimeter', symbol: 'µS/cm', factor: 1e-4 },
      { name: 'Millisiemens per meter', symbol: 'mS/m', factor: 1e-3 },
      { name: 'Decisiemens per meter', symbol: 'dS/m', factor: 0.1 },
      { name: 'Millisiemens per centimeter', symbol: 'mS/cm', factor: 0.1 },
      { name: 'Siemens per meter', symbol: 'S/m', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Magnetic Flux Density': {
    name: 'Magnetic Flux Density',
    units: [
      { name: 'Nanotesla', symbol: 'nT', factor: 1e-9 },
      { name: 'Milligauss', symbol: 'mG', factor: 1e-7 },
      { name: 'Microtesla', symbol: 'µT', factor: 1e-6 },
      { name: 'Gauss', symbol: 'G', factor: 1e-4 },
      { name: 'Millitesla', symbol: 'mT', factor: 1e-3 },
      { name: 'Kilogauss', symbol: 'kG', factor: 0.1 },
      { name: 'Tesla', symbol: 'T', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Magnetic Field Strength': {
    name: 'Magnetic Field Strength',
    units: [
      { name: 'Ampere per meter', symbol: 'A/m', factor: 1 },
      { name: 'Oersted', symbol: 'Oe', factor: 1000 / (4 * Math.PI) },
      { name: 'Kiloampere per meter', symbol: 'kA/m', factor: 1e3 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Magnetic Flux': {
    name: 'Magnetic Flux',
    units: [
      { name: 'Maxwell', symbol: 'Mx', factor: 1e-8 },
      { name: 'Microweber', symbol: 'µWb', factor: 1e-6 },
      { name: 'Milliweber', symbol: 'mWb', factor: 1e-3 },
      { name: 'Weber', symbol: 'Wb', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Luminance': {
    name: 'Luminance',
    units: [
      { name: 'Candela per square meter', symbol: 'cd/m²', factor: 1 },
      { name: 'Candela per square foot', symbol: 'cd/ft²', factor: 1 / (FOOT_TO_M * FOOT_TO_M) },
      { name: 'Candela per square inch', symbol: 'cd/in²', factor: 1 / (INCH_TO_M * INCH_TO_M) },
      { name: 'Foot-lambert', symbol: 'fL', factor: 1 / (Math.PI * FOOT_TO_M * FOOT_TO_M) },
      { name: 'Lambert', symbol: 'La', factor: 1e4 / Math.PI },
      { name: 'Stilb', symbol: 'sb', factor: 1e4 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Radioactivity': {
    name: 'Radioactivity',
    units: [
      { name: 'Disintegration per minute', symbol: 'dpm', factor: 1 / 60 },
      { name: 'Picocurie', symbol: 'pCi', factor: 0.037 },
      { name: 'Becquerel', symbol: 'Bq', factor: 1 },
      { name: 'Nanocurie', symbol: 'nCi', factor: 37 },
      { name: 'Kilobecquerel', symbol: 'kBq', factor: 1e3 },
      { name: 'Microcurie', symbol: 'µCi', factor: 3.7e4 },
      { name: 'Megabecquerel', symbol: 'MBq', factor: 1e6 },
      { name: 'Millicurie', symbol: 'mCi', factor: 3.7e7 },
      { name: 'Gigabecquerel', symbol: 'GBq', factor: 1e9 },
      { name: 'Curie', symbol: 'Ci', factor: 3.7e10 },
      { name: 'Terabecquerel', symbol: 'TBq', factor: 1e12 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Absorbed Dose': {
    name: 'Absorbed Dose',
    units: [
      { name: 'Microgray', symbol: 'µGy', factor: 1e-6 },
      { name: 'Millirad', symbol: 'mrad', factor: 1e-5 },
      { name: 'Milligray', symbol: 'mGy', factor: 1e-3 },
      { name: 'Centigray', symbol: 'cGy', factor: 0.01 },
      { name: 'Rad', symbol: 'rad', factor: 0.01 },
      { name: 'Gray', symbol: 'Gy', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Equivalent Dose': {
    name: 'Equivalent Dose',
    units: [
      { name: 'Microsievert', symbol: 'µSv', factor: 1e-6 },
      { name: 'Millirem', symbol: 'mrem', factor: 1e-5 },
      { name: 'Millisievert', symbol: 'mSv', factor: 1e-3 },
      { name: 'Rem', symbol: 'rem', factor: 0.01 },
      { name: 'Sievert', symbol: 'Sv', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Radiation Exposure': {
    name: 'Radiation Exposure',
    units: [
      { name: 'Microroentgen', symbol: 'µR', factor: 2.58e-10 },
      { name: 'Milliroentgen', symbol: 'mR', factor: 2.58e-7 },
      { name: 'Roentgen', symbol: 'R', factor: 2.58e-4 },
      { name: 'Millicoulomb per kilogram', symbol: 'mC/kg', factor: 1e-3 },
      { name: 'Coulomb per kilogram', symbol: 'C/kg', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Dose Rate': {
    name: 'Dose Rate',
    units: [
      { name: 'Microsievert per hour', symbol: 'µSv/h', factor: 1e-6 },
      { name: 'Millirem per hour', symbol: 'mrem/h', factor: 1e-5 },
      { name: 'Millisievert per hour', symbol: 'mSv/h', factor: 1e-3 },
      { name: 'Rem per hour', symbol: 'rem/h', factor: 0.01 },
      { name: 'Sievert per hour', symbol: 'Sv/h', factor: 1 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Amount of Substance': {
    name: 'Amount of Substance',
    units: [
      { name: 'Nanomole', symbol: 'nmol', factor: 1e-9 },
      { name: 'Micromole', symbol: 'µmol', factor: 1e-6 },
      { name: 'Millimole', symbol: 'mmol', factor: 1e-3 },
      { name: 'Mole', symbol: 'mol', factor: 1 },
      { name: 'Pound-mole', symbol: 'lb-mol', factor: 453.59237 },
      { name: 'Kilomole', symbol: 'kmol', factor: 1e3 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Molar Concentration': {
    name: 'Molar Concentration',
    units: [
      { name: 'Mole per cubic meter', symbol: 'mol/m³', factor: 1 },
      { name: 'Nanomole per liter', symbol: 'nmol/L', factor: 1e-6 },
      { name: 'Micromole per liter', symbol: 'µmol/L', factor: 1e-3 },
      { name: 'Millimole per liter', symbol: 'mmol/L', factor: 1 },
      { name: 'Mole per liter', symbol: 'mol/L', factor: 1e3 },
    ].sort((a, b) => a.factor - b.factor),
  },
  'Mass Concentration': {
    name: 'Mass Concentration',
    units: [
      { name: 'Nanogram per milliliter', symbol: 'ng/mL', factor: 1e-6 },
      { name: 'Microgram per liter', symbol: 'µg/L', factor: 1e-6 },
      { name: 'Milligram per liter', symbol: 'mg/L', factor: 1e-3 },
      { name: 'Milligram per deciliter', symbol: 'mg/dL', factor: 0.01 },
      { name: 'Gram per liter', symbol: 'g/L', factor: 1 },
      { name: 'Gram per deciliter', symbol: 'g/dL', factor: 10 },
    ].sort((a, b) => a.factor - b.factor),
  },
};

// Other exact ways of writing a unit: the same unit, not a separate one, so no pair pages of their
// own. The finder accepts each (plus keyboard forms: "N/mm2", "W*s"); the category table, the pair
// pages and /unit-notations show them. Exact equivalences only: nothing approximate, and nothing
// that also means something else ("kt" is knot and kilotonne, "fps" is also frames per second).
// Torque in N·m is deliberately not listed as joules; see the Torque FAQ.
const UNIT_NOTATIONS: Partial<Record<UnitCategory, Record<string, UnitNotation[]>>> = {
  Pressure: {
    Pa: [{ text: 'N/m²', why: 'The pascal is defined as one newton per square metre.' }],
    kPa: [{ text: 'kN/m²', why: '1 kN/m² = 1,000 N/m² = 1,000 Pa.' }],
    MPa: [
      { text: 'N/mm²', why: '1 mm² = 10⁻⁶ m², so 1 N/mm² = 10⁶ N/m² = 1 MPa. Common in steel, concrete and material specifications.' },
      { text: 'MN/m²', why: '1 MN/m² = 10⁶ N/m² = 1 MPa.' },
    ],
    psi: [
      { text: 'lbf/in²', why: 'psi stands for pound-force per square inch.' },
      { text: 'lb/in²', why: 'Common shorthand for lbf/in²: the pound here is the pound-force.' },
    ],
  },
  Area: {
    ha: [{ text: 'hm²', why: 'A hectare is a square hectometre: 100 m × 100 m = 10,000 m².' }],
    'in²': [{ text: 'sq in', why: 'US abbreviation for square inch.' }],
    'ft²': [{ text: 'sq ft', why: 'US abbreviation for square foot.' }],
    'yd²': [{ text: 'sq yd', why: 'US abbreviation for square yard.' }],
    'mi²': [{ text: 'sq mi', why: 'US abbreviation for square mile.' }],
    acre: [{ text: 'ac', why: 'Standard abbreviation of acre.' }],
  },
  Volume: {
    'cm³': [{ text: 'cc', why: 'Cubic centimetre, used for engine displacement and medical doses.' }],
    L: [{ text: 'dm³', why: 'The litre is defined as one cubic decimetre (10 cm × 10 cm × 10 cm).' }],
    'mm³': [{ text: 'µL', why: '1 µL = 10⁻⁶ L = 10⁻⁶ dm³ = 1 mm³.' }],
    'in³': [{ text: 'cu in', why: 'US abbreviation for cubic inch.' }],
    'ft³': [{ text: 'cu ft', why: 'US abbreviation for cubic foot.' }],
    'yd³': [{ text: 'cu yd', why: 'US abbreviation for cubic yard.' }],
  },
  Energy: {
    J: [{ text: 'W·s', why: 'A watt is one joule per second, so one watt for one second is one joule.' }],
    Wh: [{ text: 'W·h', why: 'Watt times hour; the dot is usually left out.' }],
    kWh: [{ text: 'kW·h', why: 'Kilowatt times hour; the dot is usually left out.' }],
    kcal: [{ text: 'Cal', why: 'The Calorie with a capital C on food labels is one kilocalorie (4,184 J); the small calorie (cal) is 1,000 times smaller.' }],
  },
  Speed: {
    'km/h': [
      { text: 'kph', why: 'Common abbreviation of kilometres per hour, though not an SI symbol.' },
      { text: 'km/hr', why: 'The same unit with "hr" for hour.' },
      { text: 'kmh', why: 'Written without the slash on some signs and dashboards.' },
    ],
    mph: [{ text: 'mi/h', why: 'Miles per hour written as a quotient.' }],
  },
  Power: {
    W: [{ text: 'J/s', why: 'The watt is defined as one joule per second.' }],
    kW: [{ text: 'kJ/s', why: '1 kJ/s = 1,000 J/s = 1 kW.' }],
  },
  Force: {
    N: [{ text: 'kg·m/s²', why: 'One newton accelerates one kilogram by one metre per second squared (F = m·a).' }],
    dyn: [{ text: 'g·cm/s²', why: 'The CGS unit of force: one gram accelerated by one centimetre per second squared, 10⁻⁵ N.' }],
    kgf: [{ text: 'kp', why: 'Kilopond, the older name for the kilogram-force (9.80665 N).' }],
    kip: [{ text: 'klbf', why: 'A kip is a kilo-pound-force: 1,000 lbf.' }],
  },
  Torque: {
    'lbf·ft': [{ text: 'ft·lbf', why: 'The same product in the other order; US specs often write ft·lb.' }],
    'lbf·in': [{ text: 'in·lbf', why: 'The same product in the other order; often written in·lb.' }],
    'ozf·in': [{ text: 'in·ozf', why: 'The same product in the other order.' }],
  },
  Density: {
    'g/cm³': [{ text: 'g/cc', why: '1 cc is 1 cm³.' }],
    'lb/ft³': [{ text: 'pcf', why: 'Pounds per cubic foot, common in US construction.' }],
  },
  'Fuel Economy': {
    'MPG (US)': [{ text: 'mi/gal', why: 'Miles per US gallon written as a quotient. Gallons on SwapUnits are US gallons unless marked UK.' }],
  },
  'Data Storage': {
    KB: [{ text: 'kB', why: 'kB (lowercase k) is the SI form and KB the common one; both are 1,000 bytes here. 1,024 bytes is a KiB.' }],
  },
  'Data Transfer Rate': {
    bps: [{ text: 'bit/s', why: 'Bits per second, with the unit written out.' }],
    Kbps: [
      { text: 'kbit/s', why: 'Kilobits per second, with the unit written out.' },
      { text: 'Kb/s', why: 'A lowercase b is the bit: Kb/s is kilobits per second (KB/s is kilobytes, 8 times more).' },
    ],
    Mbps: [
      { text: 'Mbit/s', why: 'Megabits per second, with the unit written out.' },
      { text: 'Mb/s', why: 'A lowercase b is the bit: Mb/s is megabits per second (MB/s is megabytes, 8 times more).' },
    ],
    Gbps: [
      { text: 'Gbit/s', why: 'Gigabits per second, with the unit written out.' },
      // Exact case by hand: "GB/s" (gigabytes per second) isn't a listed unit, so it would
      // otherwise be read as this.
      { text: 'Gb/s', why: 'A lowercase b is the bit: Gb/s is gigabits per second (GB/s is gigabytes, 8 times more).', exactCase: true },
    ],
    'B/s': [{ text: 'Bps', why: 'Bytes per second with a capital B (bps with a lowercase b is bits per second).' }],
    'KB/s': [
      { text: 'kB/s', why: 'kB (lowercase k) is the SI form of the kilobyte.' },
      { text: 'KBps', why: 'Kilobytes per second with a capital B (Kbps is kilobits per second).' },
    ],
    'MB/s': [{ text: 'MBps', why: 'Megabytes per second with a capital B (Mbps is megabits per second).' }],
  },
  Angle: {
    '°': [{ text: 'deg', why: 'The usual abbreviation of degree where the ° sign is hard to type.' }],
    gon: [{ text: 'grad', why: 'Another name for the gradian (gon): 1/400 of a turn.' }],
    turn: [{ text: 'rev', why: 'One revolution is one full turn.' }],
  },
  'Angular Velocity': {
    rpm: [
      { text: 'r/min', why: 'Revolutions per minute written as a quotient, as on motor nameplates.' },
      { text: 'rev/min', why: 'Revolutions per minute written as a quotient.' },
    ],
    'rev/s': [{ text: 'rps', why: 'Revolutions per second.' }],
    '°/s': [{ text: 'deg/s', why: 'Degrees per second with deg for the degree sign.' }],
  },
  'Flow Rate': {
    'L/min': [{ text: 'LPM', why: 'Liters per minute, as written on pumps and flow meters.' }],
    'ft³/min': [{ text: 'CFM', why: 'Cubic feet per minute, the usual unit for fans and air flow in the US.' }],
    'ft³/s': [{ text: 'cfs', why: 'Cubic feet per second, used for river and stream flow.' }],
    'bbl/d': [{ text: 'bpd', why: 'Barrels per day, the usual unit for oil production.' }],
  },
  Illuminance: {
    lx: [{ text: 'lm/m²', why: 'The lux is defined as one lumen per square metre.' }],
    fc: [{ text: 'lm/ft²', why: 'A foot-candle is one lumen per square foot.' }],
  },
  // °C and °F inside these units are temperature differences. Every bracketed symbol is also
  // written without its brackets ("W/m·K"); that notation is derived (withoutBrackets below).
  'Dynamic Viscosity': {
    'Pa·s': [
      { text: 'N·s/m²', why: 'The pascal is one newton per square metre, so 1 Pa·s = 1 N·s/m².' },
      { text: 'kg/(m·s)', why: 'The pascal second in SI base units.' },
    ],
    reyn: [{ text: 'lbf·s/in²', why: 'The reyn is one pound-force second per square inch.' }],
  },
  'Heat Flux': {
    'BTU/(h·ft²)': [
      { text: 'BTU/(hr·ft²)', why: 'With hr for the hour, as US heating and cooling tables write it.' },
    ],
  },
  'Thermal Conductivity': {
    'W/(m·K)': [
      { text: 'W/mK', why: 'How insulation data sheets print it: watts per metre kelvin, not per millikelvin.' },
      { text: 'W/(m·°C)', why: 'A temperature difference of 1 °C is 1 K.' },
    ],
    'mW/(m·K)': [
      { text: 'mW/mK', why: 'How insulation data sheets print it: milliwatts per metre kelvin.' },
    ],
    'BTU/(h·ft·°F)': [
      { text: 'BTU/(hr·ft·°F)', why: 'With hr for the hour, as US tables write it.' },
    ],
    'BTU·in/(h·ft²·°F)': [
      { text: 'BTU·in/(hr·ft²·°F)', why: 'With hr for the hour, as US insulation data sheets write it.' },
    ],
    'kcal/(h·m·°C)': [
      { text: 'kcal/(h·m·K)', why: 'A temperature difference of 1 °C is 1 K.' },
    ],
  },
  'Heat Transfer Coefficient': {
    'W/(m²·K)': [
      { text: 'W/m²K', why: 'How building codes and window data print U-values.' },
      { text: 'W/(m²·°C)', why: 'A temperature difference of 1 °C is 1 K.' },
    ],
    'BTU/(h·ft²·°F)': [
      { text: 'BTU/(hr·ft²·°F)', why: 'With hr for the hour, as US window and HVAC data write it.' },
    ],
  },
  'Thermal Insulance': {
    'm²·K/W': [
      { text: 'm²K/W', why: 'Written without the dot, as on insulation labels.' },
      { text: 'm²·°C/W', why: 'A temperature difference of 1 °C is 1 K.' },
    ],
    'ft²·°F·h/BTU': [
      { text: 'h·ft²·°F/BTU', why: 'The same unit in the order US building codes write it.' },
      { text: '°F·h·ft²/BTU', why: 'The same unit in the order NIST SP 811 writes it.' },
    ],
  },
  'Specific Heat Capacity': {
    'J/(kg·K)': [
      { text: 'J/(kg·°C)', why: 'A temperature difference of 1 °C is 1 K.' },
    ],
    'kJ/(kg·K)': [
      { text: 'kJ/(kg·°C)', why: 'A temperature difference of 1 °C is 1 K.' },
      { text: 'J/(g·K)', why: '1 J/(g·K) = 1,000 J per 1,000 g per kelvin = 1 kJ/(kg·K).' },
      { text: 'J/(g·°C)', why: 'How chemistry writes it: 1 J/(g·°C) = 1 kJ/(kg·K).' },
    ],
    'cal/(g·°C)': [
      { text: 'cal/(g·K)', why: 'A temperature difference of 1 °C is 1 K.' },
      { text: 'kcal/(kg·°C)', why: '1 kcal/(kg·°C) = 1,000 cal per 1,000 g per degree = 1 cal/(g·°C).' },
    ],
    'BTU/(lb·°F)': [
      { text: 'BTU/(lb·°R)', why: 'A Rankine degree is the same size as a Fahrenheit degree.' },
    ],
  },
  'Specific Energy': {
    'kJ/kg': [{ text: 'J/g', why: '1 J/g = 1,000 J per 1,000 g = 1 kJ/kg.' }],
    'MJ/kg': [
      { text: 'kJ/g', why: '1 kJ/g = 1,000 kJ per 1,000 g = 1 MJ/kg.' },
      { text: 'GJ/t', why: 'Gigajoules per tonne, used in fuel and biomass statistics: 1 GJ/t = 1 MJ/kg.' },
    ],
    // Only in this case: "Cal/g" is food Calories (kcal) per gram, 1,000 times more.
    'kcal/kg': [{ text: 'cal/g', why: '1 cal/g = 1,000 cal per 1,000 g = 1 kcal/kg.', exactCase: true }],
  },
  'Energy Density': {
    'MJ/m³': [{ text: 'kJ/L', why: '1 kJ/L = 1,000 J per 0.001 m³ = 1 MJ/m³.' }],
    'kWh/m³': [{ text: 'Wh/L', why: '1 Wh/L = 3,600 J per 0.001 m³ = 1 kWh/m³; battery cells are rated in Wh/L.' }],
    'MJ/L': [{ text: 'GJ/m³', why: '1 GJ/m³ = 10⁹ J per m³ = 1 MJ/L.' }],
  },
  'Linear Density': {
    'g/m': [{ text: 'kg/km', why: '1 kg/km = 1,000 g per 1,000 m = 1 g/m; cable weights are given in kg/km.' }],
    tex: [{ text: 'g/km', why: 'The tex is defined as one gram per kilometre.' }],
  },
  'Surface Density': {
    'g/m²': [{ text: 'gsm', why: 'Grams per square metre, as paper and fabric weights are written.' }],
  },
  // The SI expressions of the special names (SP 330 Table 4). "kohm" for kΩ is derived (typedOhm).
  'Electric Current': {
    A: [{ text: 'C/s', why: 'The ampere is one coulomb per second.' }],
  },
  Voltage: {
    V: [{ text: 'W/A', why: 'The volt is one watt per ampere.' }],
  },
  Resistance: {
    Ω: [{ text: 'V/A', why: 'The ohm is one volt per ampere.' }],
  },
  'Electric Charge': {
    C: [{ text: 'A·s', why: 'The coulomb is one ampere second.' }],
    Ah: [{ text: 'A·h', why: 'The ampere hour with the multiplication dot, as NIST writes it.' }],
    mAh: [{ text: 'mA·h', why: 'The milliampere hour with the multiplication dot.' }],
  },
  Capacitance: {
    F: [{ text: 'C/V', why: 'The farad is one coulomb per volt.' }],
  },
  Inductance: {
    H: [{ text: 'Wb/A', why: 'The henry is one weber per ampere.' }],
  },
  Conductance: {
    S: [{ text: 'A/V', why: 'The siemens is one ampere per volt.' }],
  },
  'Electrical Conductivity': {
    'µS/cm': [{ text: 'µmho/cm', why: 'The mho is the older name of the siemens.' }],
    'mS/cm': [{ text: 'mmho/cm', why: 'The mho is the older name of the siemens.' }],
  },
  'Magnetic Flux Density': {
    T: [{ text: 'Wb/m²', why: 'The tesla is one weber per square meter.' }],
    G: [{ text: 'Gs', why: 'NIST lists the gauss as Gs or G.' }],
  },
  'Magnetic Flux': {
    Wb: [{ text: 'V·s', why: 'The weber is one volt second.' }],
  },
};

// "W/m·K" for W/(m·K): the usual rule that the product after the slash is the whole denominator.
const withoutBrackets = (symbol: string): UnitNotation | null => {
  const match = symbol.match(/^(.+)\/\((.+)\)$/);
  return match ? { text: `${match[1]}/${match[2]}`, why: `Written without brackets: ${match[2]} is the whole denominator.` } : null;
};

// "kohm" for kΩ, where Ω can't be typed (Mohm is the megohm, mohm the milliohm: case decides).
const typedOhm = (symbol: string): UnitNotation | null =>
  symbol.includes('Ω') && symbol !== 'Ω' ? { text: symbol.replace(/Ω/g, 'ohm'), why: 'Written with "ohm" where Ω can\'t be typed.' } : null;

const DERIVED_NOTATIONS = [withoutBrackets, typedOhm];

(Object.keys(unitData) as UnitCategory[]).forEach((category) => {
  const bySymbol = UNIT_NOTATIONS[category] ?? {};
  Object.keys(bySymbol).forEach((symbol) => {
    if (!unitData[category].units.some((unit) => unit.symbol === symbol)) {
      throw new Error(`UNIT_NOTATIONS: no unit ${symbol} in ${category}`);
    }
  });
  unitData[category].units.forEach((unit) => {
    const derived = DERIVED_NOTATIONS.flatMap((derive) => derive(unit.symbol) ?? []);
    const notations = [...derived, ...(bySymbol[unit.symbol] ?? [])];
    if (notations.length > 0) unit.alsoWrittenAs = notations;
  });
});


export const allPresets: Preset[] = [
  { category: 'Length', fromUnit: 'm', toUnit: 'ft', name: 'Meter to Feet' },
  { category: 'Length', fromUnit: 'm', toUnit: 'yd', name: 'Meter to Yards' },
  { category: 'Length', fromUnit: 'km', toUnit: 'mi', name: 'Kilometer to Miles' },
  { category: 'Mass', fromUnit: 'kg', toUnit: 'lb', name: 'Kilograms to Pounds' },
  { category: 'Mass', fromUnit: 'g', toUnit: 'oz', name: 'Grams to Ounces' },
  { category: 'Mass', fromUnit: 'st', toUnit: 'kg', name: 'Stone to Kilograms' },
  { category: 'Temperature', fromUnit: '°C', toUnit: '°F', name: 'Celsius to Fahrenheit' },
  { category: 'Temperature', fromUnit: '°F', toUnit: '°C', name: 'Fahrenheit to Celsius' },
  { category: 'Time', fromUnit: 'h', toUnit: 'min', name: 'Hours to Minutes' },
  { category: 'Time', fromUnit: 's', toUnit: 'ms', name: 'Seconds to Milliseconds' },
  { category: 'Pressure', fromUnit: 'psi', toUnit: 'kPa', name: 'PSI to Kilopascals' },
  { category: 'Pressure', fromUnit: 'Pa', toUnit: 'atm', name: 'Pascals to Atmospheres' },
  { category: 'Pressure', fromUnit: 'hPa', toUnit: 'inHg', name: 'Hectopascals to Inches of Mercury' },
  { category: 'Area', fromUnit: 'm²', toUnit: 'ft²', name: 'Square Meters to Square Feet' },
  { category: 'Area', fromUnit: 'acre', toUnit: 'm²', name: 'Acres to Square Meters' },
  { category: 'Volume', fromUnit: 'L', toUnit: 'gal', name: 'Liters to Gallons (US)' },
  { category: 'Volume', fromUnit: 'mL', toUnit: 'L', name: 'Milliliters to Liters' },
  { category: 'Volume', fromUnit: 'cup', toUnit: 'mL', name: 'Cups to Milliliters' },
  { category: 'Volume', fromUnit: 'fl oz', toUnit: 'mL', name: 'Fluid Ounces to Milliliters' },
  { category: 'Energy', fromUnit: 'kWh', toUnit: 'BTU', name: 'Kilowatt Hours to BTU' },
  { category: 'Energy', fromUnit: 'J', toUnit: 'cal', name: 'Joules to Small Calories' },
  { category: 'Speed', fromUnit: 'km/h', toUnit: 'mph', name: 'km/h to mph' },
  { category: 'Speed', fromUnit: 'm/s', toUnit: 'km/h', name: 'm/s to km/h' },
  { category: 'Power', fromUnit: 'kW', toUnit: 'hp', name: 'Kilowatts to Horsepower' },
  { category: 'Power', fromUnit: 'BTU/h', toUnit: 'W', name: 'BTU per Hour to Watts' },
  { category: 'Force', fromUnit: 'N', toUnit: 'lbf', name: 'Newtons to Pounds-force' },
  { category: 'Force', fromUnit: 'kgf', toUnit: 'N', name: 'Kilograms-force to Newtons' },
  { category: 'Torque', fromUnit: 'N·m', toUnit: 'lbf·ft', name: 'Newton Meters to Pound-feet' },
  { category: 'Torque', fromUnit: 'lbf·ft', toUnit: 'N·m', name: 'Pound-feet to Newton Meters' },
  { category: 'Density', fromUnit: 'g/cm³', toUnit: 'kg/m³', name: 'g/cm³ to kg/m³' },
  { category: 'Density', fromUnit: 'kg/m³', toUnit: 'lb/ft³', name: 'kg/m³ to lb/ft³' },
  { category: 'Fuel Economy', fromUnit: 'MPG (US)', toUnit: 'km/L', name: 'MPG (US) to km/L' },
  { category: 'Fuel Economy', fromUnit: 'km/L', toUnit: 'MPG (UK)', name: 'km/L to MPG (UK)'},
  { category: 'Fuel Economy', fromUnit: 'L/100km', toUnit: 'L/100mi', name: 'L/100km to L/100mi' },
  { category: 'Fuel Economy', fromUnit: 'L/100mi', toUnit: 'L/100km', name: 'L/100mi to L/100km' },
  { category: 'Fuel Economy', fromUnit: 'kWh/100km', toUnit: 'mi/kWh', name: 'kWh/100km to mi/kWh (EV)' },
  { category: 'Fuel Economy', fromUnit: 'mi/kWh', toUnit: 'kWh/100km', name: 'mi/kWh to kWh/100km (EV)' },
  { category: 'Fuel Economy', fromUnit: 'Wh/km', toUnit: 'Wh/mi', name: 'Wh/km to Wh/mi (EV)' },
  { category: 'Fuel Economy', fromUnit: 'Wh/mi', toUnit: 'Wh/km', name: 'Wh/mi to Wh/km (EV)' },
  { category: 'Data Storage', fromUnit: 'GB', toUnit: 'MB', name: 'Gigabytes to Megabytes' },
  { category: 'Data Storage', fromUnit: 'TB', toUnit: 'GB', name: 'Terabytes to Gigabytes' },
  { category: 'Data Storage', fromUnit: 'TB', toUnit: 'GiB', name: 'Terabytes to Gibibytes' },
  { category: 'Data Transfer Rate', fromUnit: 'Mbps', toUnit: 'MB/s', name: 'Mbps to MB/s' },
  { category: 'Data Transfer Rate', fromUnit: 'Gbps', toUnit: 'Mbps', name: 'Gbps to Mbps' },
  { category: 'Bitcoin', fromUnit: 'BTC', toUnit: 'USD', name: 'Bitcoin to US Dollar' },
  { category: 'Bitcoin', fromUnit: 'USD', toUnit: 'BTC', name: 'US Dollar to Bitcoin' },
  { category: 'Bitcoin', fromUnit: 'BTC', toUnit: 'sat', name: 'Bitcoin to Satoshi' },
  { category: 'Bitcoin', fromUnit: 'sat', toUnit: 'BTC', name: 'Satoshi to Bitcoin' },
  { category: 'SI Prefixes', fromUnit: 'p', toUnit: 'µ', name: 'Pico to micro' },
  { category: 'Angle', fromUnit: '°', toUnit: 'rad', name: 'Degrees to Radians' },
  { category: 'Angle', fromUnit: 'rad', toUnit: '°', name: 'Radians to Degrees' },
  { category: 'Acceleration', fromUnit: 'g₀', toUnit: 'm/s²', name: 'Standard gravity to m/s²' },
  { category: 'Acceleration', fromUnit: 'm/s²', toUnit: 'ft/s²', name: 'm/s² to ft/s²' },
  { category: 'Angular Velocity', fromUnit: 'rpm', toUnit: 'rad/s', name: 'RPM to rad/s' },
  { category: 'Angular Velocity', fromUnit: 'rad/s', toUnit: 'rpm', name: 'rad/s to RPM' },
  { category: 'Frequency', fromUnit: 'Hz', toUnit: 'rpm', name: 'Hertz to RPM' },
  { category: 'Frequency', fromUnit: 'MHz', toUnit: 'kHz', name: 'Megahertz to Kilohertz' },
  { category: 'Flow Rate', fromUnit: 'L/min', toUnit: 'gal/min', name: 'L/min to Gallons per Minute' },
  { category: 'Flow Rate', fromUnit: 'm³/h', toUnit: 'ft³/min', name: 'm³/h to CFM' },
  { category: 'Mass Flow Rate', fromUnit: 'kg/h', toUnit: 'lb/h', name: 'kg/h to lb/h' },
  { category: 'Mass Flow Rate', fromUnit: 'lb/h', toUnit: 'kg/h', name: 'lb/h to kg/h' },
  { category: 'Illuminance', fromUnit: 'lx', toUnit: 'fc', name: 'Lux to Foot-candles' },
  { category: 'Illuminance', fromUnit: 'fc', toUnit: 'lx', name: 'Foot-candles to Lux' },
  { category: 'Ratio', fromUnit: '%', toUnit: 'ppm', name: 'Percent to ppm' },
  { category: 'Ratio', fromUnit: 'ppm', toUnit: '%', name: 'ppm to Percent' },
  { category: 'Typography', fromUnit: 'px', toUnit: 'pt', name: 'Pixels to Points' },
  { category: 'Typography', fromUnit: 'pt', toUnit: 'mm', name: 'Points to Millimeters' },

  // Additional high-precision presets surfaced for power users
  { category: 'Time', fromUnit: 's', toUnit: 'ns', name: 'Seconds to Nanoseconds (Adv)' },
  { category: 'Length', fromUnit: 'm', toUnit: 'nm', name: 'Meters to Nanometers (Adv)' },
  { category: 'Dynamic Viscosity', fromUnit: 'cP', toUnit: 'Pa·s', name: 'Centipoise to Pascal Seconds' },
  { category: 'Dynamic Viscosity', fromUnit: 'P', toUnit: 'cP', name: 'Poise to Centipoise' },
  { category: 'Kinematic Viscosity', fromUnit: 'cSt', toUnit: 'mm²/s', name: 'Centistokes to Square Millimeters per Second' },
  { category: 'Kinematic Viscosity', fromUnit: 'St', toUnit: 'cSt', name: 'Stokes to Centistokes' },
  { category: 'Temperature Difference', fromUnit: 'Δ°C', toUnit: 'Δ°F', name: 'Celsius to Fahrenheit Difference' },
  { category: 'Temperature Difference', fromUnit: 'Δ°F', toUnit: 'Δ°C', name: 'Fahrenheit to Celsius Difference' },
  { category: 'Heat Flux', fromUnit: 'W/m²', toUnit: 'BTU/(h·ft²)', name: 'Watts per Square Meter to BTU per Hour Square Foot' },
  { category: 'Heat Flux', fromUnit: 'BTU/(h·ft²)', toUnit: 'W/m²', name: 'BTU per Hour Square Foot to Watts per Square Meter' },
  { category: 'Thermal Conductivity', fromUnit: 'W/(m·K)', toUnit: 'BTU/(h·ft·°F)', name: 'W/(m·K) to BTU per Hour Foot °F' },
  { category: 'Thermal Conductivity', fromUnit: 'BTU·in/(h·ft²·°F)', toUnit: 'W/(m·K)', name: 'BTU Inch per Hour Square Foot °F to W/(m·K)' },
  { category: 'Heat Transfer Coefficient', fromUnit: 'W/(m²·K)', toUnit: 'BTU/(h·ft²·°F)', name: 'W/(m²·K) to BTU per Hour Square Foot °F' },
  { category: 'Heat Transfer Coefficient', fromUnit: 'BTU/(h·ft²·°F)', toUnit: 'W/(m²·K)', name: 'BTU per Hour Square Foot °F to W/(m²·K)' },
  { category: 'Thermal Insulance', fromUnit: 'ft²·°F·h/BTU', toUnit: 'm²·K/W', name: 'US R-value to RSI' },
  { category: 'Thermal Insulance', fromUnit: 'tog', toUnit: 'clo', name: 'Tog to Clo' },
  { category: 'Specific Heat Capacity', fromUnit: 'kJ/(kg·K)', toUnit: 'BTU/(lb·°F)', name: 'kJ/(kg·K) to BTU per Pound °F' },
  { category: 'Specific Heat Capacity', fromUnit: 'cal/(g·°C)', toUnit: 'J/(kg·K)', name: 'Calories per Gram °C to J/(kg·K)' },
  { category: 'Specific Energy', fromUnit: 'MJ/kg', toUnit: 'BTU/lb', name: 'Megajoules per Kilogram to BTU per Pound' },
  { category: 'Specific Energy', fromUnit: 'Wh/kg', toUnit: 'MJ/kg', name: 'Watt-hours per Kilogram to Megajoules per Kilogram' },
  { category: 'Energy Density', fromUnit: 'MJ/m³', toUnit: 'BTU/ft³', name: 'Megajoules per Cubic Meter to BTU per Cubic Foot' },
  { category: 'Energy Density', fromUnit: 'MJ/L', toUnit: 'BTU/gal', name: 'Megajoules per Liter to BTU per Gallon' },
  { category: 'Linear Density', fromUnit: 'den', toUnit: 'dtex', name: 'Denier to Decitex' },
  { category: 'Linear Density', fromUnit: 'tex', toUnit: 'den', name: 'Tex to Denier' },
  { category: 'Surface Density', fromUnit: 'g/m²', toUnit: 'oz/yd²', name: 'GSM to Ounces per Square Yard' },
  { category: 'Surface Density', fromUnit: 'oz/yd²', toUnit: 'g/m²', name: 'Ounces per Square Yard to GSM' },
  { category: 'Electric Current', fromUnit: 'A', toUnit: 'mA', name: 'Amps to Milliamps' },
  { category: 'Electric Current', fromUnit: 'mA', toUnit: 'µA', name: 'Milliamps to Microamps' },
  { category: 'Voltage', fromUnit: 'kV', toUnit: 'V', name: 'Kilovolts to Volts' },
  { category: 'Voltage', fromUnit: 'mV', toUnit: 'V', name: 'Millivolts to Volts' },
  { category: 'Resistance', fromUnit: 'kΩ', toUnit: 'Ω', name: 'Kilohms to Ohms' },
  { category: 'Resistance', fromUnit: 'MΩ', toUnit: 'kΩ', name: 'Megohms to Kilohms' },
  { category: 'Electric Charge', fromUnit: 'mAh', toUnit: 'Ah', name: 'mAh to Amp-hours' },
  { category: 'Electric Charge', fromUnit: 'Ah', toUnit: 'C', name: 'Amp-hours to Coulombs' },
  { category: 'Capacitance', fromUnit: 'µF', toUnit: 'nF', name: 'Microfarads to Nanofarads' },
  { category: 'Capacitance', fromUnit: 'nF', toUnit: 'pF', name: 'Nanofarads to Picofarads' },
  { category: 'Inductance', fromUnit: 'mH', toUnit: 'µH', name: 'Millihenries to Microhenries' },
  { category: 'Inductance', fromUnit: 'µH', toUnit: 'nH', name: 'Microhenries to Nanohenries' },
  { category: 'Conductance', fromUnit: 'S', toUnit: 'mS', name: 'Siemens to Millisiemens' },
  { category: 'Conductance', fromUnit: 'mS', toUnit: 'µS', name: 'Millisiemens to Microsiemens' },
  { category: 'Electrical Conductivity', fromUnit: 'µS/cm', toUnit: 'mS/cm', name: 'µS/cm to mS/cm' },
  { category: 'Electrical Conductivity', fromUnit: 'dS/m', toUnit: 'µS/cm', name: 'dS/m to µS/cm' },
  { category: 'Magnetic Flux Density', fromUnit: 'T', toUnit: 'G', name: 'Tesla to Gauss' },
  { category: 'Magnetic Flux Density', fromUnit: 'mG', toUnit: 'µT', name: 'Milligauss to Microtesla' },
  { category: 'Magnetic Field Strength', fromUnit: 'Oe', toUnit: 'A/m', name: 'Oersted to A/m' },
  { category: 'Magnetic Field Strength', fromUnit: 'kA/m', toUnit: 'Oe', name: 'kA/m to Oersted' },
  { category: 'Magnetic Flux', fromUnit: 'Wb', toUnit: 'Mx', name: 'Webers to Maxwells' },
  { category: 'Magnetic Flux', fromUnit: 'Mx', toUnit: 'µWb', name: 'Maxwells to Microwebers' },
  { category: 'Luminance', fromUnit: 'cd/m²', toUnit: 'fL', name: 'Nits to Foot-lamberts' },
  { category: 'Luminance', fromUnit: 'fL', toUnit: 'cd/m²', name: 'Foot-lamberts to Nits' },
  { category: 'Radioactivity', fromUnit: 'mCi', toUnit: 'MBq', name: 'Millicuries to Megabecquerels' },
  { category: 'Radioactivity', fromUnit: 'Ci', toUnit: 'GBq', name: 'Curies to Gigabecquerels' },
  { category: 'Absorbed Dose', fromUnit: 'Gy', toUnit: 'rad', name: 'Grays to Rads' },
  { category: 'Absorbed Dose', fromUnit: 'mGy', toUnit: 'mrad', name: 'Milligrays to Millirads' },
  { category: 'Equivalent Dose', fromUnit: 'mSv', toUnit: 'mrem', name: 'Millisieverts to Millirem' },
  { category: 'Equivalent Dose', fromUnit: 'Sv', toUnit: 'rem', name: 'Sieverts to Rem' },
  { category: 'Radiation Exposure', fromUnit: 'R', toUnit: 'C/kg', name: 'Roentgens to Coulombs per Kilogram' },
  { category: 'Radiation Exposure', fromUnit: 'mR', toUnit: 'µR', name: 'Milliroentgens to Microroentgens' },
  { category: 'Dose Rate', fromUnit: 'µSv/h', toUnit: 'mrem/h', name: 'µSv/h to mrem/h' },
  { category: 'Dose Rate', fromUnit: 'mSv/h', toUnit: 'µSv/h', name: 'mSv/h to µSv/h' },
  { category: 'Amount of Substance', fromUnit: 'mol', toUnit: 'mmol', name: 'Moles to Millimoles' },
  { category: 'Amount of Substance', fromUnit: 'kmol', toUnit: 'lb-mol', name: 'Kilomoles to Pound-moles' },
  { category: 'Molar Concentration', fromUnit: 'mol/L', toUnit: 'mmol/L', name: 'mol/L to mmol/L' },
  { category: 'Molar Concentration', fromUnit: 'µmol/L', toUnit: 'nmol/L', name: 'µmol/L to nmol/L' },
  { category: 'Mass Concentration', fromUnit: 'mg/dL', toUnit: 'mg/L', name: 'mg/dL to mg/L' },
  { category: 'Mass Concentration', fromUnit: 'g/dL', toUnit: 'g/L', name: 'g/dL to g/L' },
];


/**
 * The finder's category order: which category's rows come first when a query matches several. The
 * original 19 categories keep their order and newer ones are appended, so a new category never
 * reorders existing finder rows. Currency comes before Bitcoin, which lists the same currencies, so a
 * pair of two currencies is Currency's. Visible lists (menus, homepage, /units, notations) use
 * CATEGORY_ORDER, the sections' order.
 */
export const categoryDisplayOrder: UnitCategory[] = [
  'Length', 'Mass', 'Temperature', 'Time', 'Pressure',
  'Area', 'Volume', 'Energy', 'Speed', 'Power', 'Force', 'Torque', 'Density', 'Fuel Economy',
  'Data Storage', 'Data Transfer Rate', 'Currency', 'Bitcoin', 'SI Prefixes',
  'Angle', 'Acceleration', 'Angular Velocity', 'Frequency', 'Flow Rate', 'Mass Flow Rate',
  'Illuminance', 'Ratio', 'Typography',
  'Dynamic Viscosity',
  'Kinematic Viscosity',
  'Temperature Difference',
  'Heat Flux',
  'Thermal Conductivity',
  'Heat Transfer Coefficient',
  'Thermal Insulance',
  'Specific Heat Capacity',
  'Specific Energy',
  'Energy Density',
  'Linear Density',
  'Surface Density',
  'Electric Current',
  'Voltage',
  'Resistance',
  'Electric Charge',
  'Capacitance',
  'Inductance',
  'Conductance',
  'Electrical Conductivity',
  'Magnetic Flux Density',
  'Magnetic Field Strength',
  'Magnetic Flux',
  'Luminance',
  'Radioactivity',
  'Absorbed Dose',
  'Equivalent Dose',
  'Radiation Exposure',
  'Dose Rate',
  'Amount of Substance',
  'Molar Concentration',
  'Mass Concentration',
];

/**
 * The sections of the converter's category menus and the homepage category list, in order. Every
 * category is in exactly one (checked by unit-data.test.ts).
 */
export const CATEGORY_SECTIONS: Array<{ name: string; categories: UnitCategory[] }> = [
  { name: 'Everyday', categories: ['Length', 'Mass', 'Temperature', 'Time', 'Area', 'Volume', 'Speed', 'Fuel Economy', 'Angle'] },
  { name: 'Mechanics', categories: ['Pressure', 'Energy', 'Power', 'Force', 'Torque', 'Density', 'Acceleration', 'Angular Velocity', 'Frequency'] },
  { name: 'Fluids', categories: ['Flow Rate', 'Mass Flow Rate', 'Dynamic Viscosity', 'Kinematic Viscosity'] },
  { name: 'Heat', categories: ['Temperature Difference', 'Heat Flux', 'Thermal Conductivity', 'Heat Transfer Coefficient', 'Thermal Insulance', 'Specific Heat Capacity', 'Specific Energy', 'Energy Density'] },
  { name: 'Materials', categories: ['Linear Density', 'Surface Density'] },
  { name: 'Electricity', categories: ['Electric Current', 'Voltage', 'Resistance', 'Electric Charge', 'Capacitance', 'Inductance', 'Conductance', 'Electrical Conductivity'] },
  { name: 'Magnetism', categories: ['Magnetic Flux Density', 'Magnetic Field Strength', 'Magnetic Flux'] },
  { name: 'Light', categories: ['Illuminance', 'Luminance'] },
  { name: 'Radiation', categories: ['Radioactivity', 'Absorbed Dose', 'Equivalent Dose', 'Radiation Exposure', 'Dose Rate'] },
  { name: 'Chemistry', categories: ['Ratio', 'Amount of Substance', 'Molar Concentration', 'Mass Concentration'] },
  { name: 'Digital and design', categories: ['Data Storage', 'Data Transfer Rate', 'Typography'] },
  { name: 'Money', categories: ['Currency', 'Bitcoin'] },
  { name: 'Reference', categories: ['SI Prefixes'] },
];

/** Every category in section order: the order of visible category lists. */
export const CATEGORY_ORDER: UnitCategory[] = CATEGORY_SECTIONS.flatMap((section) => section.categories);

export const getUnitsForCategory = (category: UnitCategory | ""): Unit[] => {
  const categoryKey = category as UnitCategory;
  if (!categoryKey || !unitData[categoryKey]) {
    return [];
  }
  return unitData[categoryKey].units ?? [];
};

/**
 * The category's own units: without the currencies Bitcoin lists, which are the Currency category's
 * units (their unit pages, table rows and counts are Currency's).
 */
export const getOwnUnitsForCategory = (category: UnitCategory | ""): Unit[] =>
  getUnitsForCategory(category).filter((unit) => unit.unitType !== 'currency');

const CURRENCY_CODES = new Set(getUnitsForCategory('Currency').map((unit) => unit.symbol));

/** Whether `code` is one of the listed currencies (what /api/fx-history accepts). */
export const isCurrencyCode = (code: string): code is CurrencyCode => CURRENCY_CODES.has(code);

// Categories that list Currency's units next to their own (Bitcoin): those convert to currencies
// through the bitcoin price, so their rates carry it.
const BTC_PRICE_CATEGORIES = new Set<UnitCategory>(
  (Object.keys(unitData) as UnitCategory[]).filter((category) =>
    unitData[category].units.some((unit) => unit.unitType === 'currency'),
  ),
);

// Categories converted at live rates: Currency, and those priced through bitcoin.
const LIVE_RATE_CATEGORIES = new Set<UnitCategory>(['Currency', ...BTC_PRICE_CATEGORIES]);

/** Whether `category` has pairs converted at live rates (the converters then load /api/fx). */
export const usesLiveRates = (category: UnitCategory | ''): boolean =>
  Boolean(category) && LIVE_RATE_CATEGORIES.has(category as UnitCategory);

/** Whether converting `fromSymbol` to `toSymbol` needs live rates: every Currency pair, Bitcoin's with a currency (not BTC to sat). */
export const pairUsesLiveRates = (category: UnitCategory | '', fromSymbol: string, toSymbol: string): boolean => {
  if (category === 'Currency') return true;
  if (!usesLiveRates(category)) return false;
  const units = getUnitsForCategory(category);
  return [fromSymbol, toSymbol].some((symbol) => units.find((unit) => unit.symbol === symbol)?.unitType === 'currency');
};

/** Whether `category`'s rates need the bitcoin price (Bitcoin): fetch /api/fx with btc=1. */
export const usesBtcPrice = (category: UnitCategory | ''): boolean =>
  Boolean(category) && BTC_PRICE_CATEGORIES.has(category as UnitCategory);

/** Whether a pair is priced through bitcoin (BTC or sat against a currency): its rates need the BTC price. */
export const pairUsesBtcPrice = (category: UnitCategory | '', fromSymbol: string, toSymbol: string): boolean =>
  usesBtcPrice(category) && pairUsesLiveRates(category, fromSymbol, toSymbol);

// BTC and sat, with their size in bitcoin: the units priced from the BTC price.
const BITCOIN_PER_UNIT = new Map(getOwnUnitsForCategory('Bitcoin').map((unit) => [unit.symbol, unit.factor]));

/** Whether `code` is BTC or sat. */
export const isBitcoinUnit = (code: string): boolean => BITCOIN_PER_UNIT.has(code);

/** Bitcoin in one `code` (1 for BTC, 1e-8 for sat). */
export const bitcoinPerUnit = (code: string): number => BITCOIN_PER_UNIT.get(code) ?? 1;

/** A code with a price history (/api/fx-history): a listed currency, BTC or sat. */
export const isRateCode = (code: string): boolean => isCurrencyCode(code) || isBitcoinUnit(code);

/** A pair /api/fx-history charts: two currencies, or BTC or sat against a currency. */
export const isRateHistoryPair = (from: string, to: string): boolean =>
  isRateCode(from) && isRateCode(to) && (isCurrencyCode(from) || isCurrencyCode(to));


export const getFilteredAndSortedPresets = (
    favorites: FavoriteItem[] = []
): Preset[] => {
    const favoriteSignatures = new Set(
        favorites.map(fav => `${fav.category}-${fav.fromUnit}-${fav.toUnit}`)
    );

    const presetsNotInFavorites = allPresets.filter(preset => {
        const presetSignature = `${preset.category}-${preset.fromUnit}-${preset.toUnit}`;
        return !favoriteSignatures.has(presetSignature) && unitData[preset.category]; // Ensure category still exists
    });
    
    const validPresets = presetsNotInFavorites.filter(preset => {
        const categoryUnits = unitData[preset.category]?.units;
        if (!categoryUnits) return false;

        const fromUnitDetails = categoryUnits.find(u => u.symbol === preset.fromUnit);
        const toUnitDetails = categoryUnits.find(u => u.symbol === preset.toUnit);
        
        // Ensure presets only surface when both referenced units exist for the category.
        return fromUnitDetails && toUnitDetails;
    });


    const sortedValidPresets = [...validPresets].sort((a, b) => {
        const indexA = categoryDisplayOrder.indexOf(a.category);
        const indexB = categoryDisplayOrder.indexOf(b.category);

        if (indexA !== indexB) {
            if (indexA === -1) return 1; 
            if (indexB === -1) return -1;
            return indexA - indexB;
        }
        return a.name.localeCompare(b.name);
    });
    
    const onePresetPerCategoryList: Preset[] = [];
    const addedCategories = new Set<UnitCategory>();
    let bitcoinPreset: Preset | null = null;

    for (const preset of sortedValidPresets) {
        if (preset.category === 'Bitcoin' && !bitcoinPreset) {
            bitcoinPreset = preset; 
        } else if (!addedCategories.has(preset.category)) {
            onePresetPerCategoryList.push(preset);
            addedCategories.add(preset.category);
        }
    }

    if (bitcoinPreset) {
        if (onePresetPerCategoryList.length >= 4) { // Ensure 5th position is available
            onePresetPerCategoryList.splice(4, 0, bitcoinPreset);
        } else {
            onePresetPerCategoryList.push(bitcoinPreset); 
        }
        addedCategories.add('Bitcoin'); 
    }
    
    let finalPresets = onePresetPerCategoryList.slice(0, 15);
    const uniqueNames = new Set<string>();
    finalPresets = finalPresets.filter(p => {
        const presetKey = p.name + p.category; 
        const isDuplicate = uniqueNames.has(presetKey);
        if (!isDuplicate) {
            uniqueNames.add(presetKey);
        }
    return !isDuplicate;
  });
  
  return finalPresets;
};

export const getPresetsForCategory = (category: UnitCategory): Preset[] => {
  return allPresets.filter((preset) => preset.category === category);
};
