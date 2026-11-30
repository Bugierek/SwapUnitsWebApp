import type { UnitCategory } from '@/types';
import { EV_FUEL_ECONOMY_UNIT_SYMBOLS } from '@/lib/unit-data';

export type ConversionSource = {
  id: string;
  title: string;
  organization: string;
  url: string;
  summary: string;
  appliesToUnits?: string[];
};

const NIST_GUIDE_SOURCE: ConversionSource = {
  id: 'nist-guide-si',
  title: 'The International System of Units (SI) — NIST Special Publication 330',
  organization: 'National Institute of Standards and Technology (NIST)',
  url: 'https://www.nist.gov/pml/special-publication-330',
  summary:
    'The SI Brochure (SP 330) is the definitive English edition of the BIPM SI tables. NIST’s edition lists the official constants and conversion factors tying inch-pound units to SI, which SwapUnits applies for length, mass, temperature, pressure, volume, and related conversions. See /standards/nist-si-tenfold for the complete decimal multiple/submultiple table.',
};

const NIST_SP_811_FACTORS: ConversionSource = {
  id: 'nist-sp-811-appendix-b8',
  title: 'Guide for the Use of the SI (NIST SP 811), Appendix B.8: Factors for Units Listed Alphabetically',
  organization: 'National Institute of Standards and Technology (NIST)',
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
  organization: 'National Institute of Standards and Technology (NIST)',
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
};

const FRANKFURTER_ECB_RATES: ConversionSource = {
  id: 'frankfurter-ecb',
  title: 'Frankfurter.dev (ECB reference rates)',
  organization: 'Line of Flight / European Central Bank',
  url: 'https://www.frankfurter.dev',
  summary:
    'Open-source API that republishes the ECB daily FX reference rates (EUR base, updated once per business day around 16:00 CET). The app fetches these rates once per day for currency conversions.',
};

// Phase 1 categories. Each source below was read on the cited page (November 2026) and its summary
// says only what that page states, plus how SwapUnits applies it. Sources with appliesToUnits are
// shown only on pairs that use one of those units.
const NIST = 'National Institute of Standards and Technology (NIST)';
const NIST_SP_330_SECTION_2 = 'https://www.nist.gov/pml/special-publication-330/sp-330-section-2';
const NIST_SP_330_SECTION_4 = 'https://www.nist.gov/pml/special-publication-330/sp-330-section-4';
const NIST_SP_811_B8 = 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b8';
const NIST_SP_811_B9 = 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9';
const NIST_SP_811_CHAPTER_7 = 'https://www.nist.gov/pml/special-publication-811/nist-guide-si-chapter-7-rules-and-style-conventions-expressing-values';
const SP_330_TABLE_4 = 'SI Brochure (NIST SP 330), Table 4: SI units with special names';
const SP_330_TABLE_8 = 'SI Brochure (NIST SP 330), Table 8: non-SI units accepted for use with the SI';

const ANGLE_RADIAN: ConversionSource = {
  id: 'nist-sp330-table4-radian',
  title: SP_330_TABLE_4,
  organization: NIST,
  url: NIST_SP_330_SECTION_2,
  summary: 'Gives the radian (rad = m/m) as the coherent SI unit of plane angle. The milliradian is 10⁻³ rad.',
  appliesToUnits: ['rad', 'mrad'],
};

const ANGLE_DEGREE_MINUTE_SECOND: ConversionSource = {
  id: 'nist-sp330-table8-angle',
  title: SP_330_TABLE_8,
  organization: NIST,
  url: NIST_SP_330_SECTION_4,
  summary:
    'Defines the degree, minute and second of plane angle: 1° = (π/180) rad, 1′ = (1/60)° = (π/10 800) rad, 1″ = (1/60)′ = (π/648 000) rad. SwapUnits calls the last two the arcminute and arcsecond.',
  appliesToUnits: ['°', 'arcmin', 'arcsec'],
};

const ANGLE_SP_811: ConversionSource = {
  id: 'nist-sp811-b9-angle',
  title: 'NIST SP 811, Appendix B.9: factors by kind of quantity (Angle)',
  organization: NIST,
  url: NIST_SP_811_B9,
  summary:
    'Lists the angle units in radians, among them the gon (also called grade) = 1.570 796 × 10⁻² rad = 0.9°, the mil = 9.817 477 × 10⁻⁴ rad = 0.056 25° (1/6,400 of a turn, the NATO mil here) and the revolution = 6.283 185 rad (2π, called the turn here). SwapUnits computes each from π exactly.',
};

const ACCELERATION_SP_811: ConversionSource = {
  id: 'nist-sp811-b9-acceleration',
  title: 'NIST SP 811, Appendix B.9: factors by kind of quantity (Acceleration)',
  organization: NIST,
  url: NIST_SP_811_B9,
  summary:
    'Lists the standard acceleration of free fall gₙ = 9.806 65 m/s² exactly (written g₀ here), the foot per second squared = 0.3048 m/s² and the gal (Gal) = 0.01 m/s², which is the centimeter per second squared.',
};

const ACCELERATION_FROM_SPEED: ConversionSource = {
  id: 'nist-sp811-b9-velocity-acceleration',
  title: 'NIST SP 811, Appendix B.9: factors by kind of quantity (Velocity)',
  organization: NIST,
  url: NIST_SP_811_B9,
  summary:
    'Gives the kilometer per hour = 0.277 777 8 m/s and the mile per hour = 0.447 04 m/s exactly. A speed gained per second in those units is an acceleration: 1 km/h/s = 1/3.6 m/s², 1 mph/s = 0.447 04 m/s².',
  appliesToUnits: ['km/h/s', 'mph/s'],
};

const ANGULAR_VELOCITY_RPM: ConversionSource = {
  id: 'nist-sp811-b8-rpm',
  title: 'NIST SP 811, Appendix B.8: factors listed alphabetically (revolution per minute)',
  organization: NIST,
  url: NIST_SP_811_B8,
  summary: 'Lists the revolution per minute (rpm, r/min) = 1.047 198 × 10⁻¹ rad/s, which is 2π/60 rad/s.',
  appliesToUnits: ['rpm'],
};

const ANGULAR_VELOCITY_ANGLES: ConversionSource = {
  id: 'nist-sp811-b9-angle-rates',
  title: 'NIST SP 811, Appendix B.9: factors by kind of quantity (Angle)',
  organization: NIST,
  url: NIST_SP_811_B9,
  summary:
    'Gives the revolution = 6.283 185 rad (2π) and the degree = 1.745 329 × 10⁻² rad (π/180), so 1 rev/s = 2π rad/s and 1 °/s = π/180 rad/s; a radian per minute is 1/60 rad/s.',
};

const FREQUENCY_HERTZ: ConversionSource = {
  id: 'nist-sp330-table4-hertz',
  title: SP_330_TABLE_4,
  organization: NIST,
  url: NIST_SP_330_SECTION_2,
  summary: 'Gives the hertz as the SI unit of frequency, Hz = s⁻¹. The kilohertz, megahertz, gigahertz and terahertz are 10³, 10⁶, 10⁹ and 10¹² Hz.',
};

const FREQUENCY_RPM: ConversionSource = {
  id: 'nist-sp811-b8-rpm-frequency',
  title: 'NIST SP 811, Appendix B.8: factors listed alphabetically (revolution per minute)',
  organization: NIST,
  url: NIST_SP_811_B8,
  summary:
    'Lists the revolution per minute (r/min). One revolution per minute is 1/60 of a revolution per second; counting each revolution as one cycle, that is 1/60 Hz.',
  appliesToUnits: ['rpm'],
};

const FLOW_US_UNITS: ConversionSource = {
  id: 'nist-sp811-b9-flow',
  title: 'NIST SP 811, Appendix B.9: factors by kind of quantity (Volume divided by time)',
  organization: NIST,
  url: NIST_SP_811_B9,
  summary:
    'Lists the cubic foot per minute = 4.719 474 × 10⁻⁴ m³/s, the cubic foot per second = 2.831 685 × 10⁻² m³/s and the gallon (U.S.) per minute (gpm) = 6.309 020 × 10⁻⁵ m³/s. SwapUnits computes them from the exact foot (0.3048 m) and US gallon (231 in³); the gallon per hour is 1/60 gpm.',
  appliesToUnits: ['ft³/min', 'ft³/s', 'gal/min', 'gal/h'],
};

const FLOW_BARREL: ConversionSource = {
  id: 'nist-sp811-b8-barrel',
  title: 'NIST SP 811, Appendix B.8: factors listed alphabetically (barrel)',
  organization: NIST,
  url: NIST_SP_811_B8,
  summary: 'Lists the barrel for petroleum, 42 gallons (U.S.) = 1.589 873 × 10⁻¹ m³ (158.987 L). A barrel per day spreads that over 86,400 s.',
  appliesToUnits: ['bbl/d'],
};

const FLOW_METRIC: ConversionSource = {
  id: 'nist-sp330-table8-liter-time',
  title: SP_330_TABLE_8,
  organization: NIST,
  url: NIST_SP_330_SECTION_4,
  summary:
    'Defines the liter (1 L = 10⁻³ m³), the minute (60 s), the hour (3,600 s) and the day (86,400 s), from which the metric flow units follow: 1 L/min = 10⁻³ m³ ÷ 60 s, 1 m³/h = 1 m³ ÷ 3,600 s.',
};

const FLOW_IMPERIAL_GALLON: ConversionSource = {
  ...UK_WEIGHTS_AND_MEASURES_ACT,
  id: 'uk-weights-and-measures-act-1985-flow',
  summary: 'Defines the imperial pint as 0.568 261 25 liters, so the gallon (8 pints) is 4.546 09 L and one imperial gallon per minute is 4.546 09 L/min.',
  appliesToUnits: ['gal (UK)/min'],
};

const MASS_FLOW_POUNDS: ConversionSource = {
  id: 'nist-sp811-b9-mass-flow',
  title: 'NIST SP 811, Appendix B.9: factors by kind of quantity (Mass divided by time)',
  organization: NIST,
  url: NIST_SP_811_B9,
  summary:
    'Lists the pound per hour = 1.259 979 × 10⁻⁴ kg/s, the pound per minute = 7.559 873 × 10⁻³ kg/s and the pound per second = 4.535 924 × 10⁻¹ kg/s. SwapUnits computes them from the exact pound, 0.453 592 37 kg.',
  appliesToUnits: ['lb/h', 'lb/min', 'lb/s'],
};

const MASS_FLOW_METRIC: ConversionSource = {
  id: 'nist-sp330-table8-ton-time',
  title: SP_330_TABLE_8,
  organization: NIST,
  url: NIST_SP_330_SECTION_4,
  summary:
    'Defines the metric ton (1 t = 10³ kg), the minute (60 s) and the hour (3,600 s), from which the metric mass flow units follow: 1 kg/h = 1 kg ÷ 3,600 s, 1 t/h = 1,000 kg ÷ 3,600 s.',
};

const ILLUMINANCE_LUX: ConversionSource = {
  id: 'nist-sp330-table4-lux',
  title: SP_330_TABLE_4,
  organization: NIST,
  url: NIST_SP_330_SECTION_2,
  summary: 'Gives the lux as the SI unit of illuminance, lx = lm/m² (cd sr m⁻²). The kilolux is 10³ lx.',
};

const ILLUMINANCE_FOOTCANDLE: ConversionSource = {
  id: 'nist-sp811-b9-light',
  title: 'NIST SP 811, Appendix B.9: factors by kind of quantity (Light)',
  organization: NIST,
  url: NIST_SP_811_B9,
  summary: 'Lists the footcandle and the lumen per square foot, both 1.076 391 × 10¹ lx. SwapUnits computes it as 1 ÷ 0.3048² lx exactly.',
  appliesToUnits: ['fc'],
};

const RATIO_PERCENT_PPM: ConversionSource = {
  id: 'nist-sp811-ch7-percent-ppm',
  title: 'NIST SP 811, Chapter 7.10: percent, ppm and ppb',
  organization: NIST,
  url: NIST_SP_811_CHAPTER_7,
  summary:
    'States that the symbol % represents the number 0.01, and that part per million and part per billion (ppm, ppb) are not acceptable with the SI in formal use, though a law or regulation may require them. SwapUnits takes ppm as 10⁻⁶ and ppb as 10⁻⁹ (the US billion; SP 811 notes that elsewhere a billion can be 10¹²).',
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
  Bitcoin: [BITCOIN_CORE_DENOMINATION],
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
