import { sp330Table4, sp330Table8, type ConversionSource } from '@/lib/conversion-sources';

// The calculators' citations. Like the converter's, each was read on the cited page (December
// 2026) and its summary says only what that page states.

const NBS = 'National Bureau of Standards (now NIST)';

export const SP330_OHM_WATT = sp330Table4({
  id: 'nist-sp330-table4-volt-ohm',
  summary: 'Gives the watt as a joule per second, the volt as a watt per ampere (V = W/A) and the ohm as a volt per ampere (Ω = V/A). Ohm\'s law (V = I × R) and P = V × I follow from these definitions.',
});

export const NBS_HB100_COPPER: ConversionSource = {
  id: 'nbs-handbook-100-copper-wire-tables',
  title: 'Copper Wire Tables (NBS Handbook 100)',
  organization: NBS,
  url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/hb/nbshandbook100.pdf',
  summary: 'Defines the American Wire Gage by geometric progression: No. 0000 is 0.4600 in and No. 36 is 0.0050 in, with 38 sizes between, so each diameter is 1.1229322 times the next smaller one; the standard rounds each diameter to the nearest tenth of a mil for gages 0000 through 44, and the tables are based on those rounded diameters. Gives the International Annealed Copper Standard, 0.017241 Ω·mm²/m (10.371 Ω·circular mil/ft) at 20 °C, with a temperature coefficient of 0.00393 at 20 °C; its tables list No. 10 as 101.9 mils, 10,380 circular mils, 5.261 mm², 0.9988 Ω per 1,000 ft and 3.277 Ω/km.',
};

export const NBS_HB109_ALUMINUM: ConversionSource = {
  id: 'nbs-handbook-109-aluminum-wire-tables',
  title: 'Aluminum Wire Tables (NBS Handbook 109)',
  organization: NBS,
  url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/hb/nbshandbook109.pdf',
  summary: 'Gives EC-H19 aluminum (61.0 % IACS conductivity) a resistivity of 0.028264 Ω·mm²/m at 20 °C and a temperature coefficient of 0.00403, and tables solid EC-H19 wire by AWG size: No. 10 is 5.372 Ω/km at 20 °C and 6.563 Ω/km at 75 °C.',
};

export const MSU_POWER_FACTOR: ConversionSource = {
  id: 'msu-tech-note-226-power-factor',
  title: 'Electrical Tech Note 226: Power Factor',
  organization: 'Michigan State University, Biosystems & Agricultural Engineering',
  url: 'https://www.maec.msu.edu/download_file/view/219def78-ab92-4732-a83f-adfd831e8aab/303',
  summary: 'DC power is voltage times current (P = E × I); AC power is voltage × current × power factor (P = E × I × pf), with a power factor of 1.0 for resistance loads such as a water heater; three-phase power adds the square root of 3 (1.73) as a factor.',
};

export const CSU_COLOR_CODE: ConversionSource = {
  id: 'csu-resistor-color-code',
  title: 'Standard resistor color code',
  organization: 'Colorado State University, Electrical and Computer Engineering (ECE 103)',
  url: 'https://www.engr.colostate.edu/ECE103/FA13/general%20info/Standard%20Resistor%20color%20code.htm',
  summary: 'Tables the color code: black to white are the digits 0 to 9 and the multipliers ×10⁰ to ×10⁹, gold ×0.1 and silver ×0.01; tolerances brown ±1 %, red ±2 %, green ±0.5 %, blue ±0.25 %, violet ±0.1 %, gray ±0.05 %, gold ±5 %, silver ±10 % and no band ±20 %; temperature coefficients brown 100, red 50, orange 15 and yellow 25 ppm. Lists the 24 standard first-two-digit values for 2 % and 5 % resistors, and reads blue, red, red as 6,200 Ω.',
};

export const IEC_60062: ConversionSource = {
  id: 'iec-60062-2016-preview',
  title: 'IEC 60062:2016, Marking codes for resistors and capacitors (preview)',
  organization: 'International Electrotechnical Commission (IEC)',
  url: 'https://www.vde-verlag.de/iec-normen/preview-pdf/info_iec60062%7Bed6.0%7Db.pdf',
  summary: 'Black, brown, red, orange, yellow, green, blue, violet, grey and white code the figures 0 to 9; the 2016 edition introduced pink for the multiplier 10⁻³. The first band is the one nearest the end of the resistor, and the tolerance band is at least 1.5 times as wide as the others. Its figures mark 6.8 kΩ ±20 %, 750 kΩ ±5 % and 249 kΩ ±1 %.',
};

export const NIST_HB44_APPENDIX_C: ConversionSource = {
  id: 'nist-handbook-44-2026-appendix-c',
  title: 'NIST Handbook 44 (2026), Appendix C: General Tables of Units of Measurement',
  organization: 'National Institute of Standards and Technology (NIST)',
  url: 'https://www.nist.gov/document/2026-nist-handbook-44-appendix-c',
  summary: 'Defines 1 inch as 2.54 centimeters exactly, 12 inches as 1 foot, 1 foot as 0.3048 meter exactly, 27 cubic feet as 1 cubic yard, 1 acre as 43,560 square feet, the US gallon as 231 cubic inches (3.785 411 784 liters, so 1 cubic foot is 7.480 519 gallons), the short ton as 2,000 pounds and the avoirdupois pound as 0.453 592 37 kilogram.',
};

export const QUIKRETE_CONCRETE_MIX: ConversionSource = {
  id: 'quikrete-concrete-mix-1101-data-sheet',
  title: 'QUIKRETE Concrete Mix (No. 1101) data sheet, revised October 2022',
  organization: 'The QUIKRETE Companies',
  url: 'https://www.quikrete.com/PDFs/DATA_SHEET-Concrete%20Mix%201101.pdf',
  summary: 'Gives the yield of each bag size: a 40 lb (18.1 kg) bag yields approximately 0.30 ft³ (8.5 L), 50 lb 0.375 ft³ (10.6 L), 60 lb 0.45 ft³ (12.7 L), 80 lb (36.2 kg) 0.60 ft³ (17 L) and 90 lb 0.675 ft³ (19.1 L).',
};

export const NRMCA_CIP8_YIELD: ConversionSource = {
  id: 'nrmca-cip-8-discrepancies-in-yield',
  title: 'Concrete in Practice 8: Discrepancies in Yield',
  organization: 'National Ready Mixed Concrete Association (NRMCA)',
  url: 'https://www.nrmca.org/wp-content/uploads/2021/01/08pr.pdf',
  summary: 'Concrete is ordered by the volume of freshly mixed concrete in cubic yards or cubic meters, and hardened concrete in place may be about 2 percent less. To cover waste, extra thickness, form deflection and other contingencies, order more than the original volume estimate by at least 4 to 10 percent.',
};

export const LACPW_VOLUME_TO_WEIGHT: ConversionSource = {
  id: 'la-county-public-works-volume-to-weight',
  title: 'Converting from Volume to Weight',
  organization: 'Los Angeles County Public Works',
  url: 'https://ladpw.org/epd/CD/cd_attachments/Attachment%203.pdf',
  summary: 'A table for when weighing the material is not feasible, using the California Integrated Waste Management Board\'s factors (1 ton = 2,000 lb): a cubic yard of stone or gravel weighs approximately 2,632.5 lb, loose rock 2,570 lb, dry soil 2,025 lb and wet soil 2,106 lb.',
};

export const SHERWIN_WILLIAMS_COVERAGE: ConversionSource = {
  id: 'sherwin-williams-paint-calculator',
  title: 'Paint calculator: how many square feet does a gallon of paint cover?',
  organization: 'Sherwin-Williams',
  url: 'https://www.sherwin-williams.com/en-us/color/color-tools/paint-calculator',
  summary: 'A gallon of paint typically covers about 350 to 400 square feet and a quart 100 square feet; depending on wall texture and the coverage wanted, having a little more on hand may be best.',
};

export const SHERWIN_WILLIAMS_HOW_MUCH: ConversionSource = {
  id: 'sherwin-williams-faq-how-much-paint',
  title: 'FAQ: How do I calculate how much paint I need for a given surface?',
  organization: 'Sherwin-Williams',
  url: 'https://www.sherwin-williams.com/about/contact-us',
  summary: 'Divide the area to be coated by what a gallon of the product covers: at 400 square feet per gallon, 1,000 square feet takes 2.5 gallons. The 400 square feet is theoretical, because the texture of the surface and the paint left on the applicator and tools are not part of the calculation.',
};

export const CDC_ANTHROPOMETRIC_2021_2023: ConversionSource = {
  id: 'cdc-nchs-anthropometric-reference-data-2021-2023',
  title: 'Anthropometric Reference Data for Children and Adults: United States, August 2021–August 2023 (Vital and Health Statistics, Series 3, No. 50, 2025)',
  organization: 'National Center for Health Statistics (NCHS), Centers for Disease Control and Prevention',
  url: 'https://www.cdc.gov/nchs/data/series/sr_03/sr03-050.pdf',
  summary:
    'Table 7 gives the measured height of US adults age 20 and older: for 2,690 men a mean of 175.1 cm with percentiles from 162.2 cm (5th) to 187.2 cm (95th), median 175.2 cm; for 3,307 women a mean of 161.2 cm with percentiles from 149.6 cm (5th) to 172.5 cm (95th), median 161.2 cm.',
};

// Time and date calculators.

export const SP330_TIME_UNITS = sp330Table8({
  id: 'nist-sp330-table8-minute-hour-day',
  summary: 'Defines the minute (1 min = 60 s), the hour (1 h = 60 min = 3,600 s) and the day (1 d = 24 h = 86,400 s) as non-SI units accepted for use with the SI.',
});

export const USNO_LEAP_YEARS: ConversionSource = {
  id: 'usno-leap-years',
  title: 'Leap Years',
  organization: 'U.S. Naval Observatory, Astronomical Applications Department',
  url: 'https://aa.usno.navy.mil/faq/leap_years',
  summary: 'Gives the Gregorian rule: years evenly divisible by 4 are leap years, except centurial years that are not evenly divisible by 400, so 1700, 1800, 1900 and 2100 are not leap years and 1600, 2000 and 2400 are. That makes 97 leap days every 400 years and an average year of 365.2425 days.',
};

export const DOL_OVERTIME: ConversionSource = {
  id: 'dol-whd-overtime-pay',
  title: 'Overtime Pay',
  organization: 'U.S. Department of Labor, Wage and Hour Division',
  url: 'https://www.dol.gov/agencies/whd/overtime',
  summary: 'Unless exempt, employees covered by the Fair Labor Standards Act must receive overtime pay for hours worked over 40 in a workweek at a rate not less than time and one-half their regular rates of pay. A workweek is a fixed and regularly recurring period of 168 hours, seven consecutive 24-hour periods, that may begin on any day; averaging hours over two or more weeks is not permitted, and the Act does not require overtime pay for work on Saturdays, Sundays or holidays unless overtime is worked on those days.',
};

export const US_CODE_HOLIDAYS: ConversionSource = {
  id: 'usc-5-6103-holidays',
  title: '5 U.S. Code § 6103, Holidays',
  organization: 'Legal Information Institute, Cornell Law School',
  url: 'https://www.law.cornell.edu/uscode/text/5/6103',
  summary: 'Lists the legal public holidays: New Year\'s Day, January 1; Birthday of Martin Luther King, Jr., the third Monday in January; Washington\'s Birthday, the third Monday in February; Memorial Day, the last Monday in May; Juneteenth National Independence Day, June 19; Independence Day, July 4; Labor Day, the first Monday in September; Columbus Day, the second Monday in October; Veterans Day, November 11; Thanksgiving Day, the fourth Thursday in November; and Christmas Day, December 25. Instead of a holiday on a Saturday, the Friday immediately before is a holiday for employees whose basic workweek is Monday through Friday; the notes reproduce Executive Order 11582, which excuses employees on the next workday when a holiday falls on a Sunday. Its amendment notes date Juneteenth to Pub. L. 117–17 (2021) and the Birthday of Martin Luther King, Jr. to Pub. L. 98–144 (1983), effective on the first January 1 after the two years following its enactment.',
};
