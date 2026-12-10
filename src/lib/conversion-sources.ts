import type { UnitCategory } from '@/types';
import { EV_FUEL_ECONOMY_UNIT_SYMBOLS, getUnitsForCategory } from '@/lib/unit-data';

export type ConversionSource = {
  id: string;
  title: string;
  organization: string;
  url: string;
  summary: string;
  appliesToUnits?: string[];
};

const NIST = 'National Institute of Standards and Technology (NIST)';

const NIST_GUIDE_SOURCE: ConversionSource = {
  id: 'nist-guide-si',
  title: 'The International System of Units (SI) — NIST Special Publication 330',
  organization: NIST,
  url: 'https://www.nist.gov/pml/special-publication-330',
  summary:
    'The SI Brochure (SP 330) is the definitive English edition of the BIPM SI tables. NIST’s edition lists the official constants and conversion factors tying inch-pound units to SI, which SwapUnits applies for length, mass, temperature, pressure, volume, and related conversions. See /standards/nist-si-tenfold for the complete decimal multiple/submultiple table.',
};

const NIST_SP_811_FACTORS: ConversionSource = {
  id: 'nist-sp-811-appendix-b8',
  title: 'Guide for the Use of the SI (NIST SP 811), Appendix B.8: Factors for Units Listed Alphabetically',
  organization: NIST,
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8',
  summary:
    'NIST’s table of factors for converting non-SI units to SI, including horsepower, pound-force, kilogram-force, pound-force foot, millimeter and inch of mercury, therm, electronvolt, US cups and spoons, and the short and long ton. SwapUnits computes each factor from the exact definitions behind the table (1 lb = 0.45359237 kg, standard gravity = 9.80665 m/s², 1 US gallon = 231 in³) rather than from its rounded values.',
};

const UK_WEIGHTS_AND_MEASURES_ACT: ConversionSource = {
  id: 'uk-weights-and-measures-act-1985',
  title: 'Weights and Measures Act 1985, Schedule 1',
  organization: 'UK Parliament (legislation.gov.uk)',
  url: 'https://www.legislation.gov.uk/ukpga/1985/72/schedule/1',
  summary:
    'Defines the imperial units: the pint as 0.56826125 liters (so the gallon is 4.54609 L and the fluid ounce 1/20 pint), the pound as 0.45359237 kg, the stone as 14 pounds, and the ton as 2,240 pounds.',
  appliesToUnits: ['fl oz (UK)', 'pt (UK)', 'gal (UK)', 'st', 'ton (UK)'],
};

const NIST_BINARY_PREFIXES: ConversionSource = {
  id: 'nist-binary-prefixes',
  title: 'Prefixes for Binary Multiples',
  organization: NIST,
  url: 'https://physics.nist.gov/cuu/Units/binary.html',
  summary:
    'States that SI prefixes are powers of ten (1 MB = 1,000,000 bytes) and lists the IEC binary prefixes kibi, mebi, gibi and tebi for powers of two (1 MiB = 1,048,576 bytes).',
};

const APPLE_STORAGE_CAPACITY: ConversionSource = {
  id: 'apple-storage-capacity',
  title: 'How storage capacity is measured on Apple devices',
  organization: 'Apple Support',
  url: 'https://support.apple.com/en-us/102119',
  summary:
    'Explains that storage device makers measure capacity in decimal units (1 GB = 1 billion bytes), that the binary system counts 1 GB as 1,073,741,824 bytes, and that OS X Leopard and earlier and iOS 10 and earlier reported storage in binary.',
};

const EPA_FUEL_ECONOMY_GUIDE: ConversionSource = {
  id: 'epa-fuel-economy-guide',
  title: 'Fuel Economy Guide (Model Year 2024)',
  organization: 'U.S. Environmental Protection Agency & U.S. Department of Energy',
  url: 'https://www.fueleconomy.gov/feg/pdfs/guides/FEG2024.pdf',
  summary:
    'Describes how MPG, km/L, and L/100 km ratings are calculated for the U.S. Monroney label and how to interpret efficiency versus consumption metrics.',
};

const DOE_AFDC_FUEL_PROPERTIES: ConversionSource = {
  id: 'doe-afdc-fuel-properties',
  title: 'Alternative Fuels Data Center: Fuel Properties Comparison',
  organization: 'U.S. Department of Energy',
  url: 'https://afdc.energy.gov/fuels/properties',
  summary:
    'Lists gasoline energy content, used alongside the EPA MPGe consumer-label constant (33,705 Wh/gallon, about 8.90 kWh per liter) to convert between liquid-fuel efficiency (km/L) and EV metrics (km/kWh, kWh/100 km, Wh/km).',
  appliesToUnits: [...EV_FUEL_ECONOMY_UNIT_SYMBOLS],
};

const EPA_MPGE_METHODOLOGY: ConversionSource = {
  id: 'epa-mpge-methodology',
  title: 'Petroleum-Equivalent Fuel Economy Calculation — 10 CFR 474.3',
  organization: 'U.S. Department of Energy',
  url: 'https://www.ecfr.gov/current/title-10/chapter-II/subchapter-D/part-474/section-474.3',
  summary:
    "EPA's consumer MPGe label uses a fixed 33,705 Wh/gallon energy-equivalence constant from five-cycle dynamometer testing, while a separate Petroleum Equivalency Factor for manufacturer CAFE compliance credit is being phased down from 82,049 to 28,996 Wh/gallon between model years 2010 and 2030 — two different constants for two different purposes.",
  appliesToUnits: [...EV_FUEL_ECONOMY_UNIT_SYMBOLS],
};

const IEC_80000_13: ConversionSource = {
  id: 'iec-80000-13',
  title: 'IEC 80000-13:2008, Quantities and units - Part 13: Information science and technology',
  organization: 'International Electrotechnical Commission (IEC)',
  url: 'https://webstore.iec.ch/publication/1529',
  summary:
    'Defines the bit, byte, and the decimal SI prefixes (kilo = 10^3, mega = 10^6, etc.) as well as binary multiples, which underpin the storage capacity and data rate conversions.',
};

const BITCOIN_CORE_DENOMINATION: ConversionSource = {
  id: 'bitcoin-core-denomination',
  title: 'Bitcoin Developer Glossary - Denomination',
  organization: 'Bitcoin Core Project',
  url: 'https://developer.bitcoin.org/glossary.html#term-Denomination',
  summary:
    'States that one bitcoin equals 100,000,000 satoshis, so BTC/Satoshi conversions follow the official Bitcoin Core denomination.',
  appliesToUnits: ['sat'],
};

// The currencies Bitcoin lists: their pairs use the BTC price and the ECB rates.
const BITCOIN_CURRENCY_SYMBOLS = getUnitsForCategory('Currency').map((unit) => unit.symbol);

// Read on the cited page (December 2026).
const COINBASE_SPOT_PRICE: ConversionSource = {
  id: 'coinbase-spot-price',
  title: 'Data API - Prices (Get Spot Price)',
  organization: 'Coinbase',
  url: 'https://docs.cdp.coinbase.com/coinbase-app/track-apis/prices',
  summary:
    'Describes the spot price endpoint (GET /v2/prices/:currency_pair/spot) as the current market price for bitcoin, usually between the buy and sell price, available without authentication, with a date parameter for historic prices. SwapUnits fetches the BTC-EUR spot price and converts it to other currencies with the ECB reference rates; a past date uses that day\'s closing price.',
  appliesToUnits: BITCOIN_CURRENCY_SYMBOLS,
};

const FRANKFURTER_ECB_RATES: ConversionSource = {
  id: 'frankfurter-ecb',
  title: 'Frankfurter.dev (ECB reference rates)',
  organization: 'Line of Flight / European Central Bank',
  url: 'https://www.frankfurter.dev',
  summary:
    'Open-source API that republishes the ECB daily FX reference rates (EUR base, updated once per business day around 16:00 CET). The app fetches these rates once per day for currency conversions.',
};

// Bitcoin's pairs with a currency other than the euro also use the ECB rates.
const FRANKFURTER_ECB_RATES_FOR_BITCOIN: ConversionSource = {
  ...FRANKFURTER_ECB_RATES,
  appliesToUnits: BITCOIN_CURRENCY_SYMBOLS.filter((symbol) => symbol !== 'EUR'),
};

// Angle to typography. Each source below was read on the cited page (November 2026) and its summary
// says only what that page states, plus how SwapUnits applies it. Sources with appliesToUnits are
// shown only on pairs that use one of those units.
type SourceDetails = Pick<ConversionSource, 'id' | 'summary' | 'appliesToUnits'>;

// A table of the SI Brochure, on NIST's page for its section. The one-line builders keep the
// `const sp330TableN = (details` form that add-category.mjs finds them by.
const sp330 = (section: number, table: string, details: SourceDetails): ConversionSource => ({
  title: `SI Brochure (NIST SP 330), ${table}`,
  organization: NIST,
  url: `https://www.nist.gov/pml/special-publication-330/sp-330-section-${section}`,
  ...details,
});
const sp330Table2 = (details: SourceDetails) => sp330(2, 'Table 2: SI base units', details);
const sp330Table4 = (details: SourceDetails) => sp330(2, 'Table 4: SI units with special names', details);
const sp330Table5 = (details: SourceDetails) => sp330(2, 'Table 5: coherent derived units in terms of base units', details);
const sp330Table6 = (details: SourceDetails) => sp330(2, 'Table 6: coherent derived units whose names include special names', details);
const sp330Table7 = (details: SourceDetails) => sp330(3, 'Table 7: SI prefixes', details);
const sp330Table8 = (details: SourceDetails) => sp330(4, 'Table 8: non-SI units accepted for use with the SI', details);
// For the calculators' citations (lib/calculators/sources.ts).
export { sp330Table4, sp330Table8 };
// The same Appendix B.8 page as NIST_SP_811_FACTORS, under its title, with an entry-specific summary.
const sp811B8 = (details: SourceDetails): ConversionSource => ({ ...NIST_SP_811_FACTORS, appliesToUnits: undefined, ...details });
const sp811B9 = (quantity: string, details: SourceDetails): ConversionSource => ({
  title: `Guide for the Use of the SI (NIST SP 811), Appendix B.9: Factors for Units Listed by Kind of Quantity (${quantity})`,
  organization: NIST,
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9',
  ...details,
});

const ANGLE_RADIAN = sp330Table4({
  id: 'nist-sp330-table4-radian',
  summary:
    'Gives the radian (rad = m/m) as the coherent SI unit of plane angle. The milliradian is 10⁻³ rad.',
  appliesToUnits: ['rad', 'mrad'],
});

const ANGLE_DEGREE_MINUTE_SECOND = sp330Table8({
  id: 'nist-sp330-table8-angle',
  summary:
    'Defines the degree, minute and second of plane angle: 1° = (π/180) rad, 1′ = (1/60)° = (π/10 800) rad, 1″ = (1/60)′ = (π/648 000) rad. SwapUnits calls the last two the arcminute and arcsecond.',
  appliesToUnits: ['°', 'arcmin', 'arcsec'],
});

const ANGLE_SP_811 = sp811B9('Angle', {
  id: 'nist-sp811-b9-angle',
  summary:
    'Lists the angle units in radians, among them the gon (also called grade) = 1.570 796 × 10⁻² rad = 0.9°, the mil = 9.817 477 × 10⁻⁴ rad = 0.056 25° (1/6,400 of a turn, the NATO mil here) and the revolution = 6.283 185 rad (2π, called the turn here). SwapUnits computes each from π exactly.',
});

const ACCELERATION_SP_811 = sp811B9('Acceleration', {
  id: 'nist-sp811-b9-acceleration',
  summary:
    'Lists the standard acceleration of free fall gₙ = 9.806 65 m/s² exactly (written g₀ here), the foot per second squared = 0.3048 m/s² and the gal (Gal) = 0.01 m/s², which is the centimeter per second squared.',
});

const ACCELERATION_FROM_SPEED = sp811B9('Velocity', {
  id: 'nist-sp811-b9-velocity-acceleration',
  summary:
    'Gives the kilometer per hour = 0.277 777 8 m/s and the mile per hour = 0.447 04 m/s exactly. A speed gained per second in those units is an acceleration: 1 km/h/s = 1/3.6 m/s², 1 mph/s = 0.447 04 m/s².',
  appliesToUnits: ['km/h/s', 'mph/s'],
});

const ANGULAR_VELOCITY_RPM = sp811B8({
  id: 'nist-sp811-b8-rpm',
  summary:
    'Lists the revolution per minute (rpm, r/min) = 1.047 198 × 10⁻¹ rad/s, which is 2π/60 rad/s.',
  appliesToUnits: ['rpm'],
});

const ANGULAR_VELOCITY_ANGLES = sp811B9('Angle', {
  id: 'nist-sp811-b9-angle-rates',
  summary:
    'Gives the revolution = 6.283 185 rad (2π) and the degree = 1.745 329 × 10⁻² rad (π/180), so 1 rev/s = 2π rad/s and 1 °/s = π/180 rad/s; a radian per minute is 1/60 rad/s.',
});

const FREQUENCY_HERTZ = sp330Table4({
  id: 'nist-sp330-table4-hertz',
  summary:
    'Gives the hertz as the SI unit of frequency, Hz = s⁻¹. The kilohertz, megahertz, gigahertz and terahertz are 10³, 10⁶, 10⁹ and 10¹² Hz.',
});

const FREQUENCY_RPM = sp811B8({
  id: 'nist-sp811-b8-rpm-frequency',
  summary:
    'Lists the revolution per minute (r/min). One revolution per minute is 1/60 of a revolution per second; counting each revolution as one cycle, that is 1/60 Hz.',
  appliesToUnits: ['rpm'],
});

const FLOW_US_UNITS = sp811B9('Volume divided by time', {
  id: 'nist-sp811-b9-flow',
  summary:
    'Lists the cubic foot per minute = 4.719 474 × 10⁻⁴ m³/s, the cubic foot per second = 2.831 685 × 10⁻² m³/s and the gallon (U.S.) per minute (gpm) = 6.309 020 × 10⁻⁵ m³/s. SwapUnits computes them from the exact foot (0.3048 m) and US gallon (231 in³); the gallon per hour is 1/60 gpm.',
  appliesToUnits: ['ft³/min', 'ft³/s', 'gal/min', 'gal/h'],
});

const FLOW_BARREL = sp811B8({
  id: 'nist-sp811-b8-barrel',
  summary:
    'Lists the barrel for petroleum, 42 gallons (U.S.) = 1.589 873 × 10⁻¹ m³ (158.987 L). A barrel per day spreads that over 86,400 s.',
  appliesToUnits: ['bbl/d'],
});

const FLOW_METRIC = sp330Table8({
  id: 'nist-sp330-table8-liter-time',
  summary:
    'Defines the liter (1 L = 10⁻³ m³), the minute (60 s), the hour (3,600 s) and the day (86,400 s), from which the metric flow units follow: 1 L/min = 10⁻³ m³ ÷ 60 s, 1 m³/h = 1 m³ ÷ 3,600 s.',
});

const MASS_FLOW_POUNDS = sp811B9('Mass divided by time', {
  id: 'nist-sp811-b9-mass-flow',
  summary:
    'Lists the pound per hour = 1.259 979 × 10⁻⁴ kg/s, the pound per minute = 7.559 873 × 10⁻³ kg/s and the pound per second = 4.535 924 × 10⁻¹ kg/s. SwapUnits computes them from the exact pound, 0.453 592 37 kg.',
  appliesToUnits: ['lb/h', 'lb/min', 'lb/s'],
});

const MASS_FLOW_METRIC = sp330Table8({
  id: 'nist-sp330-table8-ton-time',
  summary:
    'Defines the metric ton (1 t = 10³ kg), the minute (60 s) and the hour (3,600 s), from which the metric mass flow units follow: 1 kg/h = 1 kg ÷ 3,600 s, 1 t/h = 1,000 kg ÷ 3,600 s.',
});

const ILLUMINANCE_LUX = sp330Table4({
  id: 'nist-sp330-table4-lux',
  summary:
    'Gives the lux as the SI unit of illuminance, lx = lm/m² (cd sr m⁻²). The kilolux is 10³ lx.',
});

const ILLUMINANCE_FOOTCANDLE = sp811B9('Light', {
  id: 'nist-sp811-b9-light',
  summary:
    'Lists the footcandle and the lumen per square foot, both 1.076 391 × 10¹ lx. SwapUnits computes it as 1 ÷ 0.3048² lx exactly.',
  appliesToUnits: ['fc'],
});

const RATIO_PERCENT_PPM: ConversionSource = {
  id: 'nist-sp811-ch7-percent-ppm',
  title: 'Guide for the Use of the SI (NIST SP 811), Chapter 7.10: percent, ppm and ppb',
  organization: NIST,
  url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-7-rules-and-style-conventions-expressing-values',
  summary:
    'States that the symbol % represents the number 0.01, and that part per million and part per billion (ppm, ppb) are not acceptable with the SI in formal use, though a law or regulation may require them. SwapUnits takes ppm as 10⁻⁶ and ppb as 10⁻⁹ (the US billion; SP 811 notes that elsewhere a billion can be 10¹²).',
};

const FLOW_IMPERIAL_GALLON: ConversionSource = {
  ...UK_WEIGHTS_AND_MEASURES_ACT,
  id: 'uk-weights-and-measures-act-1985-flow',
  summary: 'Defines the imperial pint as 0.568 261 25 liters, so the gallon (8 pints) is 4.546 09 L and one imperial gallon per minute is 4.546 09 L/min.',
  appliesToUnits: ['gal (UK)/min'],
};

const RATIO_BASIS_POINT: ConversionSource = {
  id: 'federal-reserve-glossary-basis-point',
  title: 'Regulatory Reform Glossary: Basis point',
  organization: 'Board of Governors of the Federal Reserve System',
  url: 'https://www.federalreserve.gov/regreform/reform-glossary.htm',
  summary: 'Defines a basis point as one one-hundredth of a percentage point, so 1 bp = 0.01%.',
  appliesToUnits: ['bp'],
};

const RATIO_PER_MILLE: ConversionSource = {
  id: 'unicode-nameslist-per-mille',
  title: 'Unicode Character Database, NamesList: U+2030 PER MILLE SIGN',
  organization: 'Unicode Consortium',
  url: 'https://www.unicode.org/Public/UCD/latest/ucd/NamesList.txt',
  summary: 'Names the ‰ sign "per mille" and glosses it "per thousand": one part in 1,000, which is 0.1%.',
  appliesToUnits: ['‰'],
};

const W3C_CSS_ABSOLUTE_LENGTHS: ConversionSource = {
  id: 'w3c-css-values-absolute-lengths',
  title: 'CSS Values and Units Module Level 3, Absolute lengths',
  organization: 'World Wide Web Consortium (W3C)',
  url: 'https://www.w3.org/TR/css-values-3/#absolute-lengths',
  summary:
    'Defines the CSS absolute lengths: 1in = 2.54cm = 96px, 1pc = 1/6th of 1in, 1pt = 1/72nd of 1in, 1px = 1/96th of 1in, 1mm = 1/10th of 1cm and 1Q = 1/40th of 1cm. The px is the reference pixel, not a device pixel.',
};

const categorySources: Record<UnitCategory, ConversionSource[]> = {
  Length: [NIST_GUIDE_SOURCE],
  Mass: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS, UK_WEIGHTS_AND_MEASURES_ACT],
  Temperature: [NIST_GUIDE_SOURCE],
  Time: [NIST_GUIDE_SOURCE],
  Pressure: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS],
  Area: [NIST_GUIDE_SOURCE],
  Volume: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS, UK_WEIGHTS_AND_MEASURES_ACT],
  Energy: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS],
  Speed: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS],
  Power: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS],
  Force: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS],
  Torque: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS],
  Density: [NIST_GUIDE_SOURCE, NIST_SP_811_FACTORS],
  'Fuel Economy': [NIST_GUIDE_SOURCE, EPA_FUEL_ECONOMY_GUIDE, DOE_AFDC_FUEL_PROPERTIES, EPA_MPGE_METHODOLOGY],
  'Data Storage': [IEC_80000_13, NIST_BINARY_PREFIXES, APPLE_STORAGE_CAPACITY],
  'Data Transfer Rate': [IEC_80000_13],
  Bitcoin: [BITCOIN_CORE_DENOMINATION, COINBASE_SPOT_PRICE, FRANKFURTER_ECB_RATES_FOR_BITCOIN],
  'SI Prefixes': [NIST_GUIDE_SOURCE],
  Currency: [FRANKFURTER_ECB_RATES],
  Angle: [ANGLE_RADIAN, ANGLE_DEGREE_MINUTE_SECOND, ANGLE_SP_811],
  Acceleration: [ACCELERATION_SP_811, ACCELERATION_FROM_SPEED],
  'Angular Velocity': [ANGULAR_VELOCITY_RPM, ANGULAR_VELOCITY_ANGLES],
  Frequency: [FREQUENCY_HERTZ, FREQUENCY_RPM],
  'Flow Rate': [FLOW_METRIC, FLOW_US_UNITS, FLOW_BARREL, FLOW_IMPERIAL_GALLON],
  'Mass Flow Rate': [MASS_FLOW_METRIC, MASS_FLOW_POUNDS],
  Illuminance: [ILLUMINANCE_LUX, ILLUMINANCE_FOOTCANDLE],
  Ratio: [RATIO_PERCENT_PPM, RATIO_BASIS_POINT, RATIO_PER_MILLE],
  Typography: [W3C_CSS_ABSOLUTE_LENGTHS],
  'Dynamic Viscosity': [
    sp811B9('Viscosity, Dynamic', {
      id: 'nist-sp811-b9-viscosity-dynamic',
      summary: 'Lists the poise = 10⁻¹ Pa·s and the centipoise = 10⁻³ Pa·s exactly, the pound per foot second = 1.488 164 Pa·s, the pound-force second per square foot = 4.788 026 × 10¹ Pa·s and the pound-force second per square inch = 6.894 757 × 10³ Pa·s.',
    }),
    {
      id: 'hydramotion-units-of-viscosity',
      title: 'Units of Viscosity',
      organization: 'Hydramotion Ltd',
      url: 'https://www.hydramotion.com/en/technical/units-of-viscosity',
      summary: 'A viscometer maker’s table of equivalents: it names the pound-force second per square inch (lbf·s in⁻²) the reyn and gives it as 6 894 757 cP; it also states that 1 cP = 1 mPa·s and that one poise is exactly 0.1 Pa·s.',
      appliesToUnits: ['reyn'],
    },
  ],
  'Kinematic Viscosity': [
    sp811B9('Viscosity, Kinematic', {
      id: 'nist-sp811-b9-viscosity-kinematic',
      summary: 'Lists the stokes = 10⁻⁴ m²/s, the centistokes = 10⁻⁶ m²/s and the square foot per second = 9.290 304 × 10⁻² m²/s, all exactly.',
    }),
    sp811B9('Length', {
      id: 'nist-sp811-b9-length-inch-kinematic',
      summary: 'Lists the inch = 2.54 × 10⁻² m exactly, so 1 in²/s = 6.4516 × 10⁻⁴ m²/s.',
      appliesToUnits: ['in²/s'],
    }),
  ],
  'Temperature Difference': [
    sp811B9('Temperature Interval', {
      id: 'nist-sp811-b9-temperature-interval',
      summary: 'Lists temperature intervals: 1 °C = 1 K exactly, and 1 °F and 1 °R = 5.555 556 × 10⁻¹ K. Its temperature formulas give the exact ratio, T/K = (T/°R)/1.8.',
    }),
  ],
  'Heat Flux': [
    sp811B9('Density of Heat Flow Rate', {
      id: 'nist-sp811-b9-heat-flux',
      summary: 'Lists the BTU_IT per square foot hour = 3.154 591 W/m² and the calorie_th per square centimeter second = 4.184 × 10⁴ W/m² exactly.',
    }),
    sp811B9('Heat Flow Rate', {
      id: 'nist-sp811-b9-kcal-per-second-heat-flux',
      summary: 'Lists the kilocalorie_th per second = 4.184 × 10³ W exactly; with the hour = 3.6 × 10³ s (Time), 1 kcal/(h·m²) = 4184/3600 W/m².',
      appliesToUnits: ['kcal/(h·m²)'],
    }),
  ],
  'Thermal Conductivity': [
    sp811B9('Thermal Conductivity', {
      id: 'nist-sp811-b9-thermal-conductivity',
      summary: 'Lists the BTU_IT foot per hour square foot degree Fahrenheit [Btu·ft/(h·ft²·°F), the same as BTU/(h·ft·°F)] = 1.730 735 W/(m·K), the BTU_IT inch per hour square foot degree Fahrenheit = 1.442 279 × 10⁻¹ W/(m·K) and the calorie_th per centimeter second degree Celsius = 4.184 × 10² W/(m·K) exactly.',
    }),
    sp811B9('Heat Flow Rate', {
      id: 'nist-sp811-b9-kcal-per-second-conductivity',
      summary: 'Lists the kilocalorie_th per second = 4.184 × 10³ W exactly; with the hour = 3.6 × 10³ s and a Celsius degree = 1 K, 1 kcal/(h·m·°C) = 4184/3600 W/(m·K).',
      appliesToUnits: ['kcal/(h·m·°C)'],
    }),
  ],
  'Heat Transfer Coefficient': [
    sp811B9('Coefficient of Heat Transfer', {
      id: 'nist-sp811-b9-heat-transfer-coefficient',
      summary: 'Lists the BTU_IT per hour square foot degree Fahrenheit = 5.678 263 W/(m²·K).',
    }),
    sp811B9('Density of Heat Flow Rate and Heat Flow Rate', {
      id: 'nist-sp811-b9-calorie-heat-transfer',
      summary: 'Lists the calorie_th per square centimeter second = 4.184 × 10⁴ W/m² and the kilocalorie_th per second = 4.184 × 10³ W, both exactly; with a Celsius degree = 1 K and the hour = 3.6 × 10³ s, 1 cal/(s·cm²·°C) = 4.184 × 10⁴ W/(m²·K) and 1 kcal/(h·m²·°C) = 4184/3600 W/(m²·K).',
      appliesToUnits: ['cal/(s·cm²·°C)', 'kcal/(h·m²·°C)'],
    }),
  ],
  'Thermal Insulance': [
    sp811B9('Thermal Insulance', {
      id: 'nist-sp811-b9-thermal-insulance',
      summary: 'Lists the clo = 1.55 × 10⁻¹ m²·K/W and the degree Fahrenheit hour square foot per BTU_IT = 1.761 102 × 10⁻¹ m²·K/W.',
    }),
    {
      id: 'collins-tog',
      title: 'tog (Collins English Dictionary, on Dictionary.com)',
      organization: 'HarperCollins Publishers',
      url: 'https://www.dictionary.com/browse/tog',
      summary: 'Defines the tog as a unit of thermal resistance for fabrics, garments and quilts: an article’s tog value is ten times the temperature difference across it, in degrees Celsius, when one watt per square meter flows through it. That makes 1 tog = 0.1 m²·K/W.',
      appliesToUnits: ['tog'],
    },
  ],
  'Specific Heat Capacity': [
    sp811B9('Specific Heat Capacity and Specific Entropy', {
      id: 'nist-sp811-b9-specific-heat',
      summary: 'Lists the BTU_IT per pound degree Fahrenheit = 4.1868 × 10³ J/(kg·K) and the calorie_th per gram degree Celsius = 4.184 × 10³ J/(kg·K), both exactly.',
    }),
  ],
  'Specific Energy': [
    sp811B9('Heat - Available Energy', {
      id: 'nist-sp811-b9-specific-energy',
      summary: 'Lists the BTU_IT per pound = 2.326 × 10³ J/kg and the calorie_th per gram (the same as the kilocalorie_th per kilogram) = 4.184 × 10³ J/kg, both exactly.',
    }),
    sp811B9('Energy', {
      id: 'nist-sp811-b9-watt-hour-specific-energy',
      summary: 'Lists the watt hour = 3.6 × 10³ J and the kilowatt hour = 3.6 × 10⁶ J, both exactly.',
      appliesToUnits: ['Wh/kg', 'kWh/kg'],
    }),
  ],
  'Energy Density': [
    sp811B9('Heat - Available Energy', {
      id: 'nist-sp811-b9-energy-density',
      summary: 'Lists the BTU_IT per cubic foot = 3.725 895 × 10⁴ J/m³.',
    }),
    sp811B9('Energy and Volume', {
      id: 'nist-sp811-b9-energy-volume',
      summary: 'Lists the kilowatt hour = 3.6 × 10⁶ J and the liter = 10⁻³ m³ exactly, the British thermal unit_IT = 1.055 056 × 10³ J and the U.S. gallon = 3.785 412 × 10⁻³ m³.',
      appliesToUnits: ['kWh/m³', 'kWh/L', 'MJ/L', 'BTU/gal'],
    }),
  ],
  'Linear Density': [
    sp811B9('Mass Divided by Length', {
      id: 'nist-sp811-b9-linear-density',
      summary: 'Lists the tex = 10⁻⁶ kg/m exactly, the denier = 1.111 111 × 10⁻⁷ kg/m, the pound per foot = 1.488 164 kg/m and the pound per inch = 1.785 797 × 10¹ kg/m.',
    }),
  ],
  'Surface Density': [
    sp811B9('Mass Divided by Area', {
      id: 'nist-sp811-b9-surface-density',
      summary: 'Lists the ounce (avoirdupois) per square foot = 3.051 517 × 10⁻¹ kg/m², the ounce per square yard = 3.390 575 × 10⁻² kg/m² and the pound per square foot = 4.882 428 kg/m².',
    }),
  ],
  'Electric Current': [
    sp330Table2({
      id: 'nist-sp330-table2-ampere',
      summary: 'Gives the ampere (A) as the SI base unit of electric current, defined by fixing the elementary charge at exactly 1.602 176 634 × 10⁻¹⁹ C, where C = A·s.',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-current',
      summary: 'Lists the SI prefixes, including kilo (k) = 10³, milli (m) = 10⁻³, micro (µ) = 10⁻⁶ and nano (n) = 10⁻⁹, and states that multiple prefix symbols are upper-case (except da, h and k) and sub-multiple ones lowercase. So 1 kA = 1,000 A and 1 mA = 0.001 A.',
    }),
  ],
  'Voltage': [
    sp330Table4({
      id: 'nist-sp330-table4-volt',
      summary: 'Gives the volt as the SI unit of electric potential difference, V = W/A = kg·m²·s⁻³·A⁻¹, and notes that potential difference is also called voltage.',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-voltage',
      summary: 'Lists the SI prefixes, including mega (M) = 10⁶, kilo (k) = 10³, milli (m) = 10⁻³ and micro (µ) = 10⁻⁶; multiple prefix symbols are upper-case (except da, h and k) and sub-multiple ones lowercase. So 1 kV = 1,000 V, 1 MV = 10⁶ V and 1 mV = 0.001 V.',
    }),
  ],
  'Resistance': [
    sp330Table4({
      id: 'nist-sp330-table4-ohm',
      summary: 'Gives the ohm as the SI unit of electric resistance, Ω = V/A = kg·m²·s⁻³·A⁻².',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-resistance',
      summary: 'Lists the SI prefixes, including giga (G) = 10⁹, mega (M) = 10⁶, kilo (k) = 10³, milli (m) = 10⁻³ and micro (µ) = 10⁻⁶, with GΩ (gigaohm) among its examples. So 1 kΩ = 1,000 Ω, 1 MΩ = 10⁶ Ω and 1 mΩ = 0.001 Ω.',
    }),
  ],
  'Electric Charge': [
    sp330Table4({
      id: 'nist-sp330-table4-coulomb',
      summary: 'Gives the coulomb as the SI unit of electric charge, C = A·s: one ampere flowing for one second.',
    }),
    sp811B9('Electricity and Magnetism', {
      id: 'nist-sp811-b9-ampere-hour',
      summary: 'Lists the ampere hour (A·h) = 3.6 × 10³ C exactly, so 1 mAh = 3.6 C.',
      appliesToUnits: ['Ah', 'mAh'],
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-charge',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³, micro (µ) = 10⁻⁶, nano (n) = 10⁻⁹ and pico (p) = 10⁻¹². So 1 mC = 0.001 C and 1 pC = 10⁻¹² C.',
    }),
  ],
  'Capacitance': [
    sp330Table4({
      id: 'nist-sp330-table4-farad',
      summary: 'Gives the farad as the SI unit of capacitance, F = C/V = kg⁻¹·m⁻²·s⁴·A².',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-capacitance',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³, micro (µ) = 10⁻⁶, nano (n) = 10⁻⁹ and pico (p) = 10⁻¹². So 1 µF = 1,000 nF and 1 nF = 1,000 pF.',
    }),
  ],
  'Inductance': [
    sp330Table4({
      id: 'nist-sp330-table4-henry',
      summary: 'Gives the henry as the SI unit of inductance, H = Wb/A = kg·m²·s⁻²·A⁻².',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-inductance',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³, micro (µ) = 10⁻⁶ and nano (n) = 10⁻⁹. So 1 mH = 1,000 µH and 1 µH = 1,000 nH.',
    }),
  ],
  'Conductance': [
    sp330Table4({
      id: 'nist-sp330-table4-siemens',
      summary: 'Gives the siemens as the SI unit of electric conductance, S = A/V = kg⁻¹·m⁻²·s³·A² (the ohm being V/A, a siemens is one reciprocal ohm).',
    }),
    sp811B9('Electricity and Magnetism', {
      id: 'nist-sp811-b9-mho',
      summary: 'Lists the mho = 1 S exactly: the older name of the siemens.',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-conductance',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³, micro (µ) = 10⁻⁶ and nano (n) = 10⁻⁹. So 1 S = 1,000 mS and 1 mS = 1,000 µS.',
    }),
  ],
  'Electrical Conductivity': [
    sp330Table4({
      id: 'nist-sp330-table4-siemens-conductivity',
      summary: 'Gives the siemens, S = A/V, so the SI unit of conductivity is the siemens per meter. 1 mS/cm = 10⁻³ S per 10⁻² m = 0.1 S/m, 1 µS/cm = 10⁻⁴ S/m and 1 dS/m = 0.1 S/m.',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-conductivity',
      summary: 'Lists the SI prefixes, including deci (d) = 10⁻¹, centi (c) = 10⁻², milli (m) = 10⁻³ and micro (µ) = 10⁻⁶, from which the factors above follow.',
    }),
  ],
  'Magnetic Flux Density': [
    sp330Table4({
      id: 'nist-sp330-table4-tesla',
      summary: 'Gives the tesla as the SI unit of magnetic flux density, T = Wb/m² = kg·s⁻²·A⁻¹.',
    }),
    sp811B9('Electricity and Magnetism', {
      id: 'nist-sp811-b9-gauss',
      summary: 'Lists the gauss (Gs, G) = 10⁻⁴ T exactly, so 1 kG = 0.1 T and 1 mG = 10⁻⁷ T.',
      appliesToUnits: ['G', 'kG', 'mG'],
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-flux-density',
      summary: 'Lists the SI prefixes, including kilo (k) = 10³, milli (m) = 10⁻³, micro (µ) = 10⁻⁶ and nano (n) = 10⁻⁹. So 1 mT = 10⁻³ T and 1 nT = 10⁻⁹ T.',
    }),
  ],
  'Magnetic Field Strength': [
    sp330Table5({
      id: 'nist-sp330-table5-ampere-per-meter',
      summary: 'Gives the ampere per meter (A m⁻¹) as the SI coherent unit of magnetic field strength, H.',
    }),
    {
      id: 'nist-magnetic-units-oersted',
      title: 'Units for Magnetic Properties',
      organization: NIST,
      url: 'https://www.nist.gov/system/files/documents/pml/electromagnetics/magnetics/magnetic_units.pdf',
      summary: 'NIST’s table of conversions from Gaussian and cgs emu units to SI gives 1 Oe → 10³/(4π) A/m, about 79.577 A/m.',
      appliesToUnits: ['Oe'],
    },
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-field-strength',
      summary: 'Lists the SI prefixes, including kilo (k) = 10³, so 1 kA/m = 1,000 A/m.',
    }),
  ],
  'Magnetic Flux': [
    sp330Table4({
      id: 'nist-sp330-table4-weber',
      summary: 'Gives the weber as the SI unit of magnetic flux, Wb = V·s = kg·m²·s⁻²·A⁻¹.',
    }),
    sp811B9('Electricity and Magnetism', {
      id: 'nist-sp811-b9-maxwell',
      summary: 'Lists the maxwell (Mx) = 10⁻⁸ Wb exactly, so 1 Wb = 10⁸ Mx and 1 µWb = 100 Mx.',
      appliesToUnits: ['Mx'],
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-flux',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³ and micro (µ) = 10⁻⁶, so 1 mWb = 0.001 Wb.',
    }),
  ],
  'Luminance': [
    sp811B9('Light', {
      id: 'nist-sp811-b9-luminance',
      summary: 'Lists the candela per square inch = 1.550 003 × 10³ cd/m², the footlambert = 3.426 259 cd/m², the lambert = 3.183 099 × 10³ cd/m² and the stilb = 10⁴ cd/m² exactly.',
    }),
    {
      id: 'nist-sp811-footnote-lambert',
      title: 'Guide for the Use of the SI (NIST SP 811), footnotes to Appendix B',
      organization: NIST,
      url: 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-footnotes',
      summary: 'Footnote 17, on the lambert in Appendix B.9: the exact conversion factor is 10⁴/π (to cd/m²).',
      appliesToUnits: ['La'],
    },
    sp811B9('Length', {
      id: 'nist-sp811-b9-foot-luminance',
      summary: 'Lists the foot = 0.3048 m and the inch = 0.0254 m exactly, so 1 cd/ft² = 1/0.3048² cd/m² ≈ 10.763 91 cd/m² and 1 cd/in² = 1/0.0254² cd/m² ≈ 1,550.003 cd/m².',
      appliesToUnits: ['cd/ft²', 'cd/in²'],
    }),
    sp330Table5({
      id: 'nist-sp330-table5-luminance',
      summary: 'Gives the candela per square meter (cd m⁻²) as the SI coherent unit of luminance.',
    }),
  ],
  'Radioactivity': [
    sp330Table4({
      id: 'nist-sp330-table4-becquerel',
      summary: 'Gives the becquerel as the SI unit of activity referred to a radionuclide, Bq = s⁻¹, and notes that it is used only for stochastic processes in radioactivity, the hertz for periodic phenomena.',
    }),
    sp811B9('Radiology', {
      id: 'nist-sp811-b9-curie',
      summary: 'Lists the curie (Ci) = 3.7 × 10¹⁰ Bq exactly, so 1 mCi = 37 MBq, 1 µCi = 37 kBq and 1 pCi = 0.037 Bq.',
      appliesToUnits: ['Ci', 'mCi', 'µCi', 'nCi', 'pCi'],
    }),
    {
      id: 'ecfr-10-cfr-20-1005',
      title: '10 CFR § 20.1005 Units of radioactivity',
      organization: 'U.S. Nuclear Regulatory Commission (eCFR)',
      url: 'https://www.ecfr.gov/current/title-10/chapter-I/part-20/subpart-B/section-20.1005',
      summary: 'States that one becquerel is one disintegration per second, and one curie is 3.7 × 10¹⁰ disintegrations per second = 3.7 × 10¹⁰ Bq = 2.22 × 10¹² disintegrations per minute. So 1 Bq = 60 dpm.',
      appliesToUnits: ['dpm'],
    },
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-radioactivity',
      summary: 'Lists the SI prefixes, including tera (T) = 10¹², giga (G) = 10⁹, mega (M) = 10⁶, kilo (k) = 10³, milli (m) = 10⁻³, micro (µ) = 10⁻⁶, nano (n) = 10⁻⁹ and pico (p) = 10⁻¹².',
    }),
  ],
  'Absorbed Dose': [
    sp330Table4({
      id: 'nist-sp330-table4-gray',
      summary: 'Gives the gray as the SI unit of absorbed dose (and kerma), Gy = J/kg = m²·s⁻².',
    }),
    sp811B9('Radiology', {
      id: 'nist-sp811-b9-rad',
      summary: 'Lists the rad (absorbed dose) = 10⁻² Gy exactly, so 1 rad = 1 cGy and 1 mrad = 10⁻⁵ Gy.',
      appliesToUnits: ['rad', 'mrad'],
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-absorbed-dose',
      summary: 'Lists the SI prefixes, including centi (c) = 10⁻², milli (m) = 10⁻³ and micro (µ) = 10⁻⁶.',
    }),
  ],
  'Equivalent Dose': [
    sp330Table4({
      id: 'nist-sp330-table4-sievert',
      summary: 'Gives the sievert as the SI unit of dose equivalent, Sv = J/kg.',
    }),
    sp811B9('Radiology', {
      id: 'nist-sp811-b9-rem',
      summary: 'Lists the rem = 10⁻² Sv exactly, so 1 mSv = 100 mrem and 1 mrem = 10 µSv.',
      appliesToUnits: ['rem', 'mrem'],
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-equivalent-dose',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³ and micro (µ) = 10⁻⁶.',
    }),
  ],
  'Radiation Exposure': [
    sp330Table6({
      id: 'nist-sp330-table6-exposure',
      summary: 'Lists the coulomb per kilogram (C kg⁻¹) as the SI coherent unit of exposure (x- and γ-rays).',
    }),
    sp811B9('Radiology', {
      id: 'nist-sp811-b9-roentgen',
      summary: 'Lists the roentgen (R) = 2.58 × 10⁻⁴ C/kg exactly.',
      appliesToUnits: ['R', 'mR', 'µR'],
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-exposure',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³ and micro (µ) = 10⁻⁶.',
    }),
  ],
  'Dose Rate': [
    sp330Table4({
      id: 'nist-sp330-table4-sievert-rate',
      summary: 'Gives the sievert as the SI unit of dose equivalent, Sv = J/kg; a dose rate is that dose per unit of time, here per hour.',
    }),
    sp811B9('Radiology', {
      id: 'nist-sp811-b9-rem-rate',
      summary: 'Lists the rem = 10⁻² Sv exactly, so 1 mrem/h = 10 µSv/h.',
      appliesToUnits: ['rem/h', 'mrem/h'],
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-dose-rate',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³ and micro (µ) = 10⁻⁶. So 1 mSv/h = 1,000 µSv/h.',
    }),
  ],
  'Amount of Substance': [
    sp330Table2({
      id: 'nist-sp330-table2-mole',
      summary: 'Gives the mole (mol) as the SI base unit of amount of substance: exactly 6.022 140 76 × 10²³ elementary entities.',
    }),
    {
      id: 'qudt-unit-mol-lb',
      title: 'Pound Mole (unit:MOL_LB)',
      organization: 'QUDT (Quantities, Units, Dimensions and Types)',
      url: 'https://qudt.org/vocab/unit/MOL_LB',
      summary: 'Lists the pound mole (lb-mol) with a conversion multiplier of 453.59237 to the mole.',
      appliesToUnits: ['lb-mol'],
    },
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-amount',
      summary: 'Lists the SI prefixes, including kilo (k) = 10³, milli (m) = 10⁻³, micro (µ) = 10⁻⁶ and nano (n) = 10⁻⁹.',
    }),
  ],
  'Molar Concentration': [
    sp330Table5({
      id: 'nist-sp330-table5-molar-concentration',
      summary: 'Gives the mole per cubic meter (mol m⁻³) as the SI coherent unit of amount of substance concentration.',
    }),
    sp330Table8({
      id: 'nist-sp330-table8-liter-molar',
      summary: 'Gives the liter, 1 L = 1 dm³ = 10⁻³ m³. So 1 mmol/L = 1 mol/m³ and 1 mol/L = 1,000 mol/m³.',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-molar-concentration',
      summary: 'Lists the SI prefixes, including milli (m) = 10⁻³, micro (µ) = 10⁻⁶ and nano (n) = 10⁻⁹. So 1 mol/L = 1,000 mmol/L.',
    }),
  ],
  'Mass Concentration': [
    sp330Table5({
      id: 'nist-sp330-table5-mass-concentration',
      summary: 'Gives the kilogram per cubic meter (kg m⁻³) as the SI coherent unit of mass concentration (and mass density); 1 g/L = 1 kg/m³.',
    }),
    sp330Table8({
      id: 'nist-sp330-table8-liter-mass',
      summary: 'Gives the liter, 1 L = 1 dm³ = 10⁻³ m³. A deciliter is 0.1 L, so 1 g/dL = 10 g/L and 1 mg/dL = 10 mg/L.',
    }),
    sp330Table7({
      id: 'nist-sp330-table7-prefixes-mass-concentration',
      summary: 'Lists the SI prefixes, including deci (d) = 10⁻¹, milli (m) = 10⁻³, micro (µ) = 10⁻⁶ and nano (n) = 10⁻⁹. So 1 ng/mL = 1 µg/L.',
    }),
  ],
};

export function getConversionSources(
  category: UnitCategory,
  fromUnit?: string,
  toUnit?: string,
): ConversionSource[] {
  const entries = categorySources[category] ?? [];
  if (!fromUnit && !toUnit) {
    return entries;
  }

  const fromSymbol = fromUnit?.toLowerCase();
  const toSymbol = toUnit?.toLowerCase();

  return entries.filter((source) => {
    if (!source.appliesToUnits || source.appliesToUnits.length === 0) {
      return true;
    }
    return source.appliesToUnits.some((unit) => {
      const normalized = unit.toLowerCase();
      return normalized === fromSymbol || normalized === toSymbol;
    });
  });
}
