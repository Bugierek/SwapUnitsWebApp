import { sp330Table4, type ConversionSource } from '@/lib/conversion-sources';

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
