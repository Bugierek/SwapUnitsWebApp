import { sp330Table4, sp330Table8, type ConversionSource } from '@/lib/conversion-sources';
import type { CountryCode } from './holidays';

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

// Public holidays of the other countries the business days calculator covers.

export const GOV_UK_BANK_HOLIDAYS: ConversionSource = {
  id: 'gov-uk-bank-holidays',
  title: 'UK bank holidays',
  organization: 'GOV.UK',
  url: 'https://www.gov.uk/bank-holidays',
  summary: 'Lists the upcoming bank holidays separately for England and Wales, Scotland and Northern Ireland, and says for each: if a bank holiday is on a weekend, a substitute weekday becomes a bank holiday, normally the following Monday. For 2026 and 2027 England and Wales have New Year\'s Day, Good Friday, Easter Monday, the early May, spring and summer bank holidays, Christmas Day and Boxing Day; Scotland has 2nd January, St Andrew\'s Day and the summer bank holiday in early August instead of Easter Monday and late August, and in 2026 a World Cup bank holiday on 15 June; Northern Ireland adds St Patrick\'s Day and the Battle of the Boyne (Orangemen\'s Day). Boxing Day 2026 is on Monday 28 December as a substitute day, and Christmas Day and Boxing Day 2027 on 27 and 28 December.',
};

export const UK_BANKING_ACT_1971: ConversionSource = {
  id: 'uk-banking-and-financial-dealings-act-1971-schedule-1',
  title: 'Banking and Financial Dealings Act 1971, Schedule 1: Bank holidays',
  organization: 'legislation.gov.uk (The National Archives)',
  url: 'https://www.legislation.gov.uk/ukpga/1971/80/schedule/1',
  summary: 'Makes Easter Monday, the last Monday in May, the last Monday in August and 26 December (27 December when 25 or 26 December is a Sunday) bank holidays in England and Wales and in Northern Ireland, with 17 March in Northern Ireland; in Scotland New Year\'s Day, 2 January, Good Friday, the first Monday in May, the first Monday in August and Christmas Day, and 30 November (the first Monday after it when it is a Saturday or Sunday), inserted by the St Andrew\'s Day Bank Holiday (Scotland) Act 2007 with effect from 16 January 2007.',
};

export const PL_ACT_DAYS_FREE_FROM_WORK: ConversionSource = {
  id: 'pl-ustawa-o-dniach-wolnych-od-pracy-1951',
  title: 'Ustawa z dnia 18 stycznia 1951 r. o dniach wolnych od pracy (Act on days free from work)',
  organization: 'Sejm of the Republic of Poland, ISAP legal acts database',
  url: 'https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU19510040028',
  summary: 'Article 1 (consolidated text of 2025) makes these days free from work: 1 January, 6 January (Epiphany), Easter Sunday and Easter Monday, 1 May (State Holiday), 3 May (National Holiday of the Third of May), Pentecost Sunday, Corpus Christi, 15 August (Assumption), 1 November (All Saints), 11 November (National Independence Day), 24 December (Christmas Eve), 25 and 26 December, and Sundays. Christmas Eve was added by the Act of 6 December 2024, in force from 1 February 2025; Epiphany by the Act of 24 September 2010, in force from 1 January 2011; 3 May was restored and 22 July abolished by two Acts of 6 April 1990; 15 August and 11 November were added by the Act of 17 May 1989.',
};

export const FR_SERVICE_PUBLIC_HOLIDAYS: ConversionSource = {
  id: 'fr-service-public-jours-feries-f2405',
  title: 'Jours fériés et ponts dans le secteur privé (public holidays in the private sector)',
  organization: 'Service-Public.gouv.fr (Direction de l\'information légale et administrative)',
  url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2405',
  summary: 'Lists the fêtes légales of Code du travail articles L3133-1 to L3133-3 with their dates in 2026 and 2027: New Year\'s Day, Easter Monday, 1 May, 8 May (Victory 1945), Ascension, Whit Monday, 14 July (National Day), 15 August (Assumption), 1 November (All Saints), 11 November (Armistice 1918) and Christmas Day. Alsace-Moselle adds Good Friday (in communes with a Protestant church or mixed church) and 26 December, and overseas departments the abolition of slavery. A holiday that falls on a day not usually worked, such as a Sunday, gives no extra day off.',
};

export const ES_ESTATUTO_TRABAJADORES_37: ConversionSource = {
  id: 'es-estatuto-trabajadores-art-37',
  title: 'Estatuto de los Trabajadores (Real Decreto Legislativo 2/2015), artículo 37',
  organization: 'Agencia Estatal Boletín Oficial del Estado (BOE)',
  url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a37',
  summary: 'Paid holidays (fiestas laborales) may not exceed fourteen a year, two of them local. Christmas, New Year, 1 May and 12 October (National Day of Spain) are always national holidays. The rest for a national holiday that falls on a Sunday moves to the following Monday, and the autonomous communities may replace national holidays set by regulation, and those moved to a Monday, with their own traditional holidays.',
};

export const ES_RD_2001_1983_45: ConversionSource = {
  id: 'es-real-decreto-2001-1983-art-45',
  title: 'Real Decreto 2001/1983, artículo 45 (fiestas laborales)',
  organization: 'Agencia Estatal Boletín Oficial del Estado (BOE)',
  url: 'https://www.boe.es/buscar/act.php?id=BOE-A-1983-20906#a45',
  summary: 'Lists the national holidays: 12 October and 6 December (civic); 1 January, 1 May and 25 December; 15 August, 1 November, 8 December and Good Friday; and, which the autonomous communities may replace with their own, Holy Thursday, 6 January and 19 March or 25 July. The rest for one that falls on a Sunday is taken on the following Monday, but the communities may instead add one of their own holidays. Wording in force since 8 November 1989.',
};

export const ES_BOE_HOLIDAYS_2027: ConversionSource = {
  id: 'es-boe-fiestas-laborales-2027',
  title: 'Resolución de 8 de octubre de 2026, relación de fiestas laborales para el año 2027 (BOE-A-2026-21254)',
  organization: 'Dirección General de Trabajo, in the Boletín Oficial del Estado',
  url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-21254',
  summary: 'Publishes the 2027 holidays of the seventeen autonomous communities, Ceuta and Melilla, marking as national holidays no community may replace those of article 45.1 a) to c) of Real Decreto 2001/1983: 1 January, Good Friday (26 March), 1 May, 12 October, 1 November, 6 December, 8 December and 25 December. Epiphany is kept by every community; Holy Thursday by all but two; 16 August, the Monday after the Assumption on a Sunday, by six.',
};

export const ES_BOE_HOLIDAYS_2026: ConversionSource = {
  id: 'es-boe-fiestas-laborales-2026',
  title: 'Resolución de 17 de octubre de 2025, relación de fiestas laborales para el año 2026 (BOE-A-2025-21667)',
  organization: 'Dirección General de Trabajo, in the Boletín Oficial del Estado',
  url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-21667',
  summary: 'Publishes the 2026 holidays of the seventeen autonomous communities, Ceuta and Melilla; the national holidays no community may replace are 1 January, Good Friday (3 April), 1 May, 15 August, 12 October, 8 December and 25 December, with 1 November and 6 December on Sundays, moved to the Monday in nine and ten communities. Epiphany (6 January) is a holiday in every community.',
};

export const MX_PROFEDET_ART_74: ConversionSource = {
  id: 'mx-profedet-dias-de-descanso-obligatorio',
  title: 'Días de descanso obligatorio (Ley Federal del Trabajo, artículo 74)',
  organization: 'Procuraduría Federal de la Defensa del Trabajo (PROFEDET), Government of Mexico',
  url: 'https://www.gob.mx/profedet/articulos/dias-de-descanso-obligatorio-2025',
  summary: 'Quotes article 74: the mandatory rest days are 1 January; the first Monday of February, for 5 February; the third Monday of March, for 21 March; 1 May; 16 September; the third Monday of November, for 20 November; 1 October every six years, when the Federal Executive Power is transferred; 25 December; and the day the electoral laws set for an ordinary election.',
};

export const MX_DOF_2006_ART_74: ConversionSource = {
  id: 'mx-dof-2006-01-17-reforma-art-74',
  title: 'Decreto por el que se reforma el artículo 74 de la Ley Federal del Trabajo (DOF, 17 January 2006)',
  organization: 'Diario Oficial de la Federación, Government of Mexico',
  url: 'https://dof.gob.mx/nota_detalle.php?codigo=2106591&fecha=17/01/2006',
  summary: 'Moves the holidays for 5 February, 21 March and 20 November to the first Monday of February and the third Mondays of March and November, with 1 December every six years for the transfer of the Federal Executive Power; in force the day after publication, but the third Monday of March only from 2007.',
};

export const MX_DOF_2024_ART_74: ConversionSource = {
  id: 'mx-dof-2024-09-30-reforma-art-74-vii',
  title: 'Decreto por el que se reforma la fracción VII del artículo 74 de la Ley Federal del Trabajo (DOF, 30 September 2024)',
  organization: 'Diario Oficial de la Federación, Government of Mexico',
  url: 'https://dof.gob.mx/nota_detalle.php?codigo=5739950&fecha=30/09/2024',
  summary: 'Makes 1 October every six years, when the Federal Executive Power is transferred, a mandatory rest day; in force the day after publication.',
};

export const CO_LEY_51_1983: ConversionSource = {
  id: 'co-ley-51-1983-emiliani',
  title: 'Ley 51 de 1983, por la cual se traslada el descanso remunerado de algunos días festivos',
  organization: 'Régimen Legal de Bogotá D.C., Alcaldía Mayor de Bogotá',
  url: 'https://www.alcaldiabogota.gov.co/sisjur/normas/Norma1.jsp?i=4954',
  summary: 'Gives all workers paid rest on 1 and 6 January, 19 March, 1 May, 29 June, 20 July, 7 and 15 August, 12 October, 1 and 11 November, 8 and 25 December, Holy Thursday and Good Friday, Ascension, Corpus Christi and the Sacred Heart. The rest for 6 January, 19 March, 29 June, 15 August, 12 October, 1 and 11 November, Ascension, Corpus Christi and the Sacred Heart moves to the following Monday when the day is not a Monday, including when it is a Sunday. Issued 6 December 1983, in force from its sanction.',
};

export const BR_LEI_662: ConversionSource = {
  id: 'br-lei-662-1949-feriados-nacionais',
  title: 'Lei nº 662, de 6 de abril de 1949 (feriados nacionais)',
  organization: 'Presidência da República, Planalto',
  url: 'https://www.planalto.gov.br/ccivil_03/leis/l0662.htm',
  summary: 'Article 1, as worded by Lei nº 10.607 of 19 December 2002: the national holidays are 1 January, 21 April, 1 May, 7 September, 2 November, 15 November and 25 December.',
};

export const BR_LEI_6802: ConversionSource = {
  id: 'br-lei-6802-1980-aparecida',
  title: 'Lei nº 6.802, de 30 de junho de 1980',
  organization: 'Presidência da República, Planalto',
  url: 'https://www.planalto.gov.br/ccivil_03/leis/l6802.htm',
  summary: 'Declares 12 October, for Our Lady of Aparecida, patron of Brazil, a national holiday, in force from publication.',
};

export const BR_LEI_9093: ConversionSource = {
  id: 'br-lei-9093-1995-feriados',
  title: 'Lei nº 9.093, de 12 de setembro de 1995',
  organization: 'Presidência da República, Planalto',
  url: 'https://www.planalto.gov.br/ccivil_03/leis/l9093.htm',
  summary: 'Civil holidays are those declared in federal law, the state\'s date set in state law and the start and end of a municipality\'s centenary year; religious holidays are declared in municipal law, no more than four, Good Friday included.',
};

export const BR_LEI_14759: ConversionSource = {
  id: 'br-lei-14759-2023-consciencia-negra',
  title: 'Lei nº 14.759, de 21 de dezembro de 2023',
  organization: 'Presidência da República, Planalto',
  url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14759.htm',
  summary: 'Declares 20 November, the National Day of Zumbi and Black Consciousness, a national holiday, in force from publication.',
};

export const BR_MGI_HOLIDAYS_2026: ConversionSource = {
  id: 'br-mgi-feriados-2026',
  title: 'Confira o calendário oficial de feriados nacionais e pontos facultativos em 2026 (Portaria MGI nº 11.460/2025)',
  organization: 'Ministério da Gestão e da Inovação em Serviços Públicos, Government of Brazil',
  url: 'https://www.gov.br/gestao/pt-br/assuntos/noticias/2025/dezembro/confira-o-calendario-oficial-de-feriados-nacionais-e-pontos-facultativos-em-2026',
  summary: 'Lists the national holidays of 2026: 1 January, 3 April (Passion of Christ), 21 April (Tiradentes), 1 May, 7 September, 12 October, 2 November, 15 November, 20 November and 25 December; Carnival and the other dates it lists are optional days (pontos facultativos), not holidays.',
};

export const PT_LEI_8_2016: ConversionSource = {
  id: 'pt-lei-8-2016-codigo-do-trabalho-234',
  title: 'Lei n.º 8/2016, de 1 de abril (Código do Trabalho, artigo 234.º)',
  organization: 'Diário da República',
  url: 'https://files.diariodarepublica.pt/1s/2016/04/06400/0111201116.pdf',
  summary: 'Restores the national holidays of Corpus Christi, 5 October, 1 November and 1 December, rewording article 234.1 of the Código do Trabalho: the mandatory holidays are 1 January, Good Friday, Easter Sunday, 25 April, 1 May, Corpus Christi, 10 June, 15 August, 5 October, 1 November and 1, 8 and 25 December. In force the day after publication.',
};

export const CA_LABOUR_CODE_166: ConversionSource = {
  id: 'ca-labour-code-s166-general-holiday',
  title: 'Canada Labour Code, section 166 (general holiday)',
  organization: 'Justice Laws Website, Government of Canada',
  url: 'https://laws-lois.justice.gc.ca/eng/acts/L-2/page-23.html',
  summary: 'Defines a general holiday as New Year\'s Day, Good Friday, Victoria Day, Canada Day, Labour Day, the National Day for Truth and Reconciliation (observed on September 30), Thanksgiving Day, Remembrance Day, Christmas Day and Boxing Day, and any day substituted for one of them under section 195. The section\'s history lists the amendment 2021, c. 11, s. 4.',
};

export const CA_LABOUR_CODE_193: ConversionSource = {
  id: 'ca-labour-code-s193-holiday-on-non-working-day',
  title: 'Canada Labour Code, sections 193 and 194',
  organization: 'Justice Laws Website, Government of Canada',
  url: 'https://laws-lois.justice.gc.ca/eng/acts/L-2/page-27.html',
  summary: 'When a general holiday falls on an employee\'s non-working day, the employee is entitled to a holiday with pay at some other time; when New Year\'s Day, Canada Day, the National Day for Truth and Reconciliation, Remembrance Day, Christmas Day or Boxing Day falls on a non-working Saturday or Sunday, on the working day immediately preceding or following it. Section 193 does not apply under a collective agreement that gives at least nine holidays with pay a year.',
};

export const CA_HOLIDAYS_ACT: ConversionSource = {
  id: 'ca-holidays-act',
  title: 'Holidays Act (R.S.C., 1985, c. H-5)',
  organization: 'Justice Laws Website, Government of Canada',
  url: 'https://laws-lois.justice.gc.ca/eng/acts/H-5/FullText.html',
  summary: 'July 1, not being a Sunday, is Canada Day, and when July 1 is a Sunday, July 2 is; November 11 is Remembrance Day; the first Monday immediately preceding May 25 is Victoria Day.',
};

export const CA_INTERPRETATION_ACT_35: ConversionSource = {
  id: 'ca-interpretation-act-s35-holiday',
  title: 'Interpretation Act, section 35 (holiday)',
  organization: 'Justice Laws Website, Government of Canada',
  url: 'https://laws-lois.justice.gc.ca/eng/acts/I-21/section-35.html',
  summary: 'The definition of holiday includes the first Monday in September, designated Labour Day, and the National Day for Truth and Reconciliation, observed on September 30, along with New Year\'s Day, Good Friday, Easter Monday, Victoria Day, Canada Day, Remembrance Day, Christmas Day and days appointed by proclamation, by a province or as a civic holiday.',
};

export const CA_LAC_HOLIDAY_CLOSURES: ConversionSource = {
  id: 'ca-library-archives-holiday-closures',
  title: 'Holiday closures',
  organization: 'Library and Archives Canada',
  url: 'https://www.canada.ca/en/library-archives/services/public/visit/holiday-closures.html',
  summary: 'Lists its closure days with their dates, among them Good Friday (the Friday before Easter Sunday), Victoria Day (the Monday before May 25), Labour Day (the first Monday in September), the National Day for Truth and Reconciliation (September 30) and Thanksgiving Day (the second Monday in October).',
};

export const CA_CRA_HOLIDAYS_2026: ConversionSource = {
  id: 'ca-cra-public-holidays-2026',
  title: 'Public holidays',
  organization: 'Canada Revenue Agency',
  url: 'https://www.canada.ca/en/revenue-agency/services/tax/public-holidays.html',
  summary: 'Lists the 2026 public holidays: New Year (January 1), Good Friday (April 3), Easter Monday (April 6), Victoria Day (May 18), Canada Day (July 1), Labour Day (September 7), the National Day for Truth and Reconciliation (September 30), Thanksgiving Day (October 12), Remembrance Day (November 11), Christmas Day (December 25) and Boxing Day (December 26), and notes that several provinces and territories have their own holidays.',
};

export const AU_VIC_PUBLIC_HOLIDAYS_ACT: ConversionSource = {
  id: 'au-vic-public-holidays-act-1993',
  title: 'Public Holidays Act 1993 (Vic), authorised version 027',
  organization: 'Victorian Legislation, Chief Parliamentary Counsel',
  url: 'https://content.legislation.vic.gov.au/sites/default/files/2020-04/93-119aa027%20authorised.pdf',
  summary: 'Section 6 appoints 1 January (and the Monday after when it is a Saturday or Sunday), 26 January or the Monday after when it is a Saturday or Sunday, the second Monday in March, Good Friday, the Saturday before Easter Sunday, Easter Sunday, Easter Monday, 25 April, the second Monday in June, the Friday before the Australian Football League Grand Final, the first Tuesday in November (Melbourne Cup Day), 25 and 26 December, and the Monday or Tuesday after when Christmas Day or Boxing Day is a Saturday or Sunday. The Minister may appoint further days, or substitute days, by notice in the Government Gazette. Version in force from 6 April 2020.',
};

export const AU_TAS_STATUTORY_HOLIDAYS_ACT: ConversionSource = {
  id: 'au-tas-statutory-holidays-act-2000',
  title: 'Statutory Holidays Act 2000 (Tas)',
  organization: 'Tasmanian Legislation',
  url: 'https://www.legislation.tas.gov.au/view/whole/html/inforce/current/act-2000-096',
  summary: 'Section 4 makes these statutory holidays generally: New Year\'s Day and Australia Day (the Monday following when on a Saturday or Sunday), the second Monday in March (Eight Hours Day), Good Friday, Easter Sunday (inserted by No. 18 of 2026, applied 9 October 2026), Easter Monday, Anzac Day (25 April), the second Monday in June, Christmas Day (the Monday following when on a Saturday, the Tuesday when on a Sunday) and Boxing Day (the Monday following when on a Saturday, the Tuesday when on a Sunday). Section 5 adds local statutory holidays for parts of the State.',
};

export const IN_DOPT_HOLIDAYS_2027: ConversionSource = {
  id: 'in-dopt-holidays-2027',
  title: 'Holidays to be observed in Central Government Offices during the year 2027 (O.M. F. No. 12/2/2023-JCA)',
  organization: 'Department of Personnel and Training, Government of India',
  url: 'https://dopt.gov.in/static/uploads/2026/08/2ffd159748162a48c025f7e6ca5807d5.pdf',
  summary: 'Central Government administrative offices outside Delhi and New Delhi observe fourteen holidays compulsorily, Republic Day, Independence Day and Mahatma Gandhi\'s Birthday first among them, plus three chosen in each state from a list of twelve optional holidays; offices in Delhi and New Delhi observe the holidays of its Annexure I.',
};

export const DE_EINIGUNGSVERTRAG_2: ConversionSource = {
  id: 'de-einigungsvertrag-art-2',
  title: 'Einigungsvertrag, Art. 2 (Hauptstadt, Tag der Deutschen Einheit)',
  organization: 'Bundesministerium der Justiz, Gesetze im Internet',
  url: 'https://www.gesetze-im-internet.de/einigvtr/art_2.html',
  summary: 'Article 2(2): 3 October, the Day of German Unity, is a statutory holiday.',
};

/** A German state's holiday law, as the state's own legal database shows it. */
const germanStateLaw = (state: string, title: string, organization: string, url: string, summary: string): ConversionSource => ({
  id: `de-feiertagsgesetz-${state}`,
  title,
  organization,
  url,
  summary,
});

export const DE_STATE_HOLIDAY_LAWS: ConversionSource[] = [
  germanStateLaw('bw', 'Feiertagsgesetz Baden-Württemberg, § 1', 'Landesrecht Baden-Württemberg', 'https://www.landesrecht-bw.de/perma?j=FeiertG_BW_!_1',
    'The statutory holidays are New Year\'s Day, Epiphany (6 January), Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, Corpus Christi, All Saints (1 November) and the first and second Christmas Days.'),
  germanStateLaw('by', 'Bayerisches Feiertagsgesetz, Art. 1', 'Bayern.Recht, Bavarian State Chancellery', 'https://www.gesetze-bayern.de/Content/Document/BayFTG-1',
    'The statutory holidays are New Year, Epiphany, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, Corpus Christi, 3 October, All Saints and the first and second Christmas Days; the Assumption (15 August) only in municipalities with a predominantly Catholic population, and 8 August (Friedensfest) only in the city of Augsburg.'),
  germanStateLaw('be', 'Gesetz über die Sonn- und Feiertage (Berlin), § 1', 'Berlin state law database', 'https://gesetze.berlin.de/perma?j=FeiertG_BE_!_1',
    'Besides Sundays, the general holidays are New Year\'s Day, Women\'s Day (8 March), Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, the Day of German Unity and the first and second Christmas Days, with 17 June 2028 once. The page lists the section\'s earlier versions, among them one valid from 7 February 2019 and one from 1 January 1995.'),
  germanStateLaw('bb', 'Feiertagsgesetz Brandenburg, § 2', 'BRAVORS, Brandenburg state law database', 'https://bravors.brandenburg.de/gesetze/ftg_2015',
    'The statutory holidays are New Year\'s Day, Good Friday, Easter Sunday, Easter Monday, 1 May, Ascension, Whit Sunday, Whit Monday, the Day of German Unity (3 October), Reformation Day (31 October) and 25 and 26 December.'),
  germanStateLaw('hb', 'Gesetz über die Sonn-, Gedenk- und Feiertage (Bremen), § 2', 'Transparenzportal Bremen', 'https://www.transparenz.bremen.de/metainformationen/gesetz-ueber-die-sonn-gedenk-und-feiertage-vom-12-november-1954-145882?asl=bremen203_tpgesetz.c.55340.de&template=20_gp_ifg_meta_detail_d',
    'The state-recognised holidays are New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, 3 October, the first and second Christmas Days and Reformation Day; § 2 is shown in its version of 29 June 2018.'),
  germanStateLaw('hh', 'Feiertagsgesetz Hamburg, § 1', 'Landesrecht Hamburg', 'https://www.landesrecht-hamburg.de/bsha/document/jlr-NNLHH00006CB9NN00000000002',
    'The statutory holidays are New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, the Day of German Unity (3 October), 31 October and the first and second Christmas Days; version of 12 March 2018, valid from 21 March 2018.'),
  germanStateLaw('he', 'Hessisches Feiertagsgesetz, § 1', 'Hessenrecht, Hesse state law database', 'https://www.rv.hessenrecht.hessen.de/perma?j=FeiertG_HE_!_1',
    'The statutory holidays are Sundays and New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, Corpus Christi, the Day of German Unity and the first and second Christmas Days.'),
  germanStateLaw('mv', 'Feiertagsgesetz Mecklenburg-Vorpommern, § 2', 'Landesrecht Mecklenburg-Vorpommern', 'https://www.landesrecht-mv.de/bsmv/document/jlr-NNLMV00007A2FNN00000000003',
    'The statutory holidays are New Year\'s Day, Women\'s Day (8 March), Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, the Day of German Unity (3 October), Reformation Day (31 October) and 25 and 26 December; the state government may declare one-off holidays. Version of 7 July 2022.'),
  germanStateLaw('ni', 'Niedersächsisches Gesetz über die Feiertage, § 2', 'NI-VORIS, Lower Saxony state law database', 'https://voris.wolterskluwer-online.de/browse/document/f74bc6e7-6ded-3c2c-9afb-b34620456e56',
    'The state-recognised holidays are New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, 3 October, 31 October (Reformation Day) and the first and second Christmas Days.'),
  germanStateLaw('nw', 'Feiertagsgesetz Nordrhein-Westfalen, § 2', 'recht.nrw.de, North Rhine-Westphalia state law database', 'https://recht.nrw.de/lrgv/gesetz/01012000-bekanntmachung-der-neufassung-des-gesetzes-ueber-die-sonn-und-feiertage/',
    'The holidays are New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, Corpus Christi, 3 October, All Saints (1 November) and the first and second Christmas Days.'),
  germanStateLaw('rp', 'Feiertagsgesetz Rheinland-Pfalz, § 2', 'Landesrecht Rheinland-Pfalz', 'https://landesrecht.rlp.de/bsrp/document/jlr-NNLRP00006125NN00000000004',
    'The statutory holidays are New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, Corpus Christi, the Day of German Unity (3 October), All Saints (1 November) and 25 and 26 December; the state government may declare one-off holidays.'),
  germanStateLaw('sl', 'Feiertagsgesetz Saarland, § 2', 'Bürgerservice Saarland, Saarland state law database', 'https://recht.saarland.de/bssl/document/jlr-NNLSL0000A2D6',
    'The statutory holidays are New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, Corpus Christi, the Assumption (15 August), the Day of German Unity (3 October), All Saints (1 November) and 25 and 26 December.'),
  germanStateLaw('sn', 'Sächsisches Sonn- und Feiertagsgesetz, § 1', 'REVOSax, Saxony state law database', 'https://www.revosax.sachsen.de/vorschrift/3997-SaechsSFG',
    'The statutory holidays are New Year (1 January), Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, Corpus Christi (only in the regions set by ordinance), 3 October, Reformation Day (31 October), the Day of Repentance and Prayer, and 25 and 26 December.'),
  germanStateLaw('st', 'Feiertagsgesetz Sachsen-Anhalt, § 2', 'Landesrecht Sachsen-Anhalt', 'https://www.landesrecht.sachsen-anhalt.de/perma?j=FeiertG_ST_!_2',
    'The state-recognised holidays are New Year\'s Day, Epiphany (6 January), Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, the Day of German Unity (3 October), Reformation Day (31 October) and the first and second Christmas Days.'),
  germanStateLaw('sh', 'Sonn- und Feiertagsgesetz Schleswig-Holstein, § 2', 'Landesrecht Schleswig-Holstein', 'https://www.gesetze-rechtsprechung.sh.juris.de/perma?j=FeiertG_SH_!_2',
    'The statutory holidays are New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, 3 October, 31 October (Reformation Day) and the first and second Christmas Days; the earlier version of § 2 was valid until 29 March 2018.'),
  germanStateLaw('th', 'Thüringer Feier- und Gedenktagsgesetz, § 2', 'Landesrecht Thüringen', 'https://landesrecht.thueringen.de/perma?j=FeiertG_TH_!_2',
    'The statutory holidays are New Year\'s Day, Good Friday, Easter Monday, 1 May, Ascension, Whit Monday, 20 September (World Children\'s Day), 3 October, Reformation Day and the first and second Christmas Days; Corpus Christi may be set by ordinance for municipalities with a predominantly Catholic population. The earlier version of § 2 was valid until 26 March 2019.'),
];

export const IT_LEGGE_260_1949: ConversionSource = {
  id: 'it-legge-260-1949',
  title: 'Legge 27 maggio 1949, n. 260 (testo vigente)',
  organization: 'Normattiva, Istituto Poligrafico e Zecca dello Stato',
  url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1949-05-27;260',
  summary: 'Article 1 declares 2 June the national holiday. Article 2, as in force, counts as holidays every Sunday, New Year\'s Day, Epiphany, St Joseph, 25 April (Liberation), Easter Monday, Ascension, Corpus Domini, 1 May, Saints Peter and Paul, the Assumption, 4 October (St Francis of Assisi, inserted in 2025), All Saints, 4 November, the Immaculate Conception, Christmas and 26 December.',
};

export const IT_LEGGE_54_1977: ConversionSource = {
  id: 'it-legge-54-1977',
  title: 'Legge 5 marzo 1977, n. 54 (disposizioni in materia di giorni festivi)',
  organization: 'Normattiva, Istituto Poligrafico e Zecca dello Stato',
  url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:1977-03-05;54',
  summary: 'Epiphany, St Joseph, Ascension, Corpus Domini and Saints Peter and Paul cease to be civil holidays, and from 1977 the Republic and National Unity days are celebrated on the first Sundays of June and November, so 2 June and 4 November cease to be holidays.',
};

export const IT_DPR_792_1985: ConversionSource = {
  id: 'it-dpr-792-1985',
  title: 'Decreto del Presidente della Repubblica 28 dicembre 1985, n. 792',
  organization: 'Normattiva, Istituto Poligrafico e Zecca dello Stato',
  url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.del.presidente.della.repubblica:1985-12-28;792',
  summary: 'The religious holidays are every Sunday, 1 January, 6 January (Epiphany), 15 August (Assumption), 1 November (All Saints), 8 December (Immaculate Conception), 25 December and, for the municipality of Rome, 29 June (Saints Peter and Paul).',
};

export const IT_LEGGE_336_2000: ConversionSource = {
  id: 'it-legge-336-2000',
  title: 'Legge 20 novembre 2000, n. 336 (ripristino della festività nazionale del 2 giugno)',
  organization: 'Normattiva, Istituto Poligrafico e Zecca dello Stato',
  url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2000-11-20;336',
  summary: 'From 2001 the national Republic Day is again celebrated on 2 June each year, which is restored as a holiday.',
};

export const IT_LEGGE_151_2025: ConversionSource = {
  id: 'it-legge-151-2025',
  title: 'Legge 8 ottobre 2025, n. 151 (festa nazionale di San Francesco d\'Assisi)',
  organization: 'Normattiva, Istituto Poligrafico e Zecca dello Stato',
  url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2025-10-08;151',
  summary: 'Establishes the national holiday of St Francis of Assisi, patron of Italy, on 4 October each year and inserts it into article 2 of Legge 260/1949; in force from 1 January 2026.',
};

export const NL_ALGEMENE_TERMIJNENWET_3: ConversionSource = {
  id: 'nl-algemene-termijnenwet-art-3',
  title: 'Algemene termijnenwet, artikel 3',
  organization: 'Overheid.nl, Basiswettenbestand',
  url: 'https://wetten.overheid.nl/BWBR0002448/2010-10-10',
  summary: 'The generally recognised holidays are New Year\'s Day, Easter Monday and Whit Monday, both Christmas Days, Ascension Day, the day the King\'s birthday is celebrated and 5 May; Good Friday is treated the same for this law.',
};

export const NL_KONINGSDAG_BESLUIT: ConversionSource = {
  id: 'nl-besluit-koningsdag-bwbr0032908',
  title: 'Besluit vaststelling en aanduiding zevenentwintigste april als Koningsdag',
  organization: 'Overheid.nl, Basiswettenbestand',
  url: 'https://wetten.overheid.nl/BWBR0032908',
  summary: 'From 1 January 2014, 27 April is King\'s Day, except in connection with Sundays.',
};

export const NL_VLAGINSTRUCTIE: ConversionSource = {
  id: 'nl-rijksoverheid-vlaginstructie',
  title: 'Wanneer kan ik de vlag uithangen en wat is de vlaginstructie?',
  organization: 'Rijksoverheid',
  url: 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/grondwet-en-statuut/wanneer-kan-ik-de-vlag-uithangen-en-wat-is-de-vlaginstructie',
  summary: 'Lists King\'s Day as 27 April (26 April), the date in brackets applying only when the first falls on a Sunday.',
};

export const NL_OFFICIELE_FEESTDAGEN: ConversionSource = {
  id: 'nl-rijksoverheid-officiele-feestdagen',
  title: 'Wat zijn de officiële feestdagen in Nederland?',
  organization: 'Rijksoverheid',
  url: 'https://www.rijksoverheid.nl/onderwerpen/arbeidsovereenkomst-en-cao/vraag-en-antwoord/officiele-feestdagen',
  summary: 'Lists the official holidays of 2026 and 2027: New Year\'s Day, Good Friday, Easter (Sunday and Monday), King\'s Day (27 April), Liberation Day (5 May), Ascension, Whitsun (Sunday and Monday) and both Christmas Days. No law makes these days off for employees: the collective agreement or employment contract decides.',
};

export const BE_JOURS_FERIES: ConversionSource = {
  id: 'be-emploi-jours-feries',
  title: 'Jours fériés',
  organization: 'SPF Emploi, Travail et Concertation sociale (Belgium)',
  url: 'https://emploi.belgique.be/fr/themes/jours-feries-et-conges/jours-feries',
  summary: 'Lists the ten public holidays: 1 January, Easter Monday, 1 May, Ascension, Whit Monday, 21 July, 15 August, 1 November, 11 November and 25 December, under the Act of 4 January 1974 and the Royal Decree of 18 April 1974. A holiday on a Sunday or a usual day of inactivity is replaced: joint committees may set the replacement days, and failing that it is the first usual working day after the holiday in the company.',
};

/** Each country's holiday rules (holidays.ts), for its working days pages. */
export const COUNTRY_HOLIDAY_SOURCES: Record<CountryCode, ConversionSource[]> = {
  US: [US_CODE_HOLIDAYS],
  GB: [GOV_UK_BANK_HOLIDAYS, UK_BANKING_ACT_1971],
  PL: [PL_ACT_DAYS_FREE_FROM_WORK],
  FR: [FR_SERVICE_PUBLIC_HOLIDAYS],
  ES: [ES_ESTATUTO_TRABAJADORES_37, ES_RD_2001_1983_45, ES_BOE_HOLIDAYS_2026, ES_BOE_HOLIDAYS_2027],
  MX: [MX_PROFEDET_ART_74, MX_DOF_2006_ART_74, MX_DOF_2024_ART_74],
  CO: [CO_LEY_51_1983],
  BR: [BR_LEI_662, BR_LEI_6802, BR_LEI_9093, BR_LEI_14759, BR_MGI_HOLIDAYS_2026],
  PT: [PT_LEI_8_2016],
  CA: [CA_LABOUR_CODE_166, CA_LABOUR_CODE_193, CA_HOLIDAYS_ACT, CA_INTERPRETATION_ACT_35, CA_LAC_HOLIDAY_CLOSURES, CA_CRA_HOLIDAYS_2026],
  AU: [AU_VIC_PUBLIC_HOLIDAYS_ACT, AU_TAS_STATUTORY_HOLIDAYS_ACT],
  IN: [IN_DOPT_HOLIDAYS_2027],
  DE: [DE_EINIGUNGSVERTRAG_2, ...DE_STATE_HOLIDAY_LAWS],
  IT: [IT_LEGGE_260_1949, IT_LEGGE_54_1977, IT_DPR_792_1985, IT_LEGGE_336_2000, IT_LEGGE_151_2025],
  NL: [NL_ALGEMENE_TERMIJNENWET_3, NL_KONINGSDAG_BESLUIT, NL_VLAGINSTRUCTIE, NL_OFFICIELE_FEESTDAGEN],
  BE: [BE_JOURS_FERIES],
};

/** The business days calculator's sources: every country's holiday rules. */
export const HOLIDAY_SOURCES: ConversionSource[] = Object.values(COUNTRY_HOLIDAY_SOURCES).flat();

export const PL_LABOUR_CODE_WORKING_TIME: ConversionSource = {
  id: 'pl-kodeks-pracy-art-129-130',
  title: 'Ustawa z dnia 26 czerwca 1974 r. Kodeks pracy, art. 129 and 130 (Labour Code, working time)',
  organization: 'Sejm of the Republic of Poland, consolidated text Dz.U. 2026 poz. 1245',
  url: 'https://api.sejm.gov.pl/eli/acts/DU/2026/1245/text.pdf',
  summary:
    'Article 129 § 1: working time may not exceed 8 hours a day and on average 40 hours in an average five-day working week. Article 130 § 1: the working time in a settlement period is 40 hours times the number of weeks in it, plus 8 hours times the remaining days up to its end that fall Monday to Friday. Article 130 § 2: every holiday in the period that falls on a day other than Sunday lowers the working time by 8 hours.',
};

/** The working time law of each country whose pages show working hours: Poland only. */
export const WORKING_TIME_SOURCES: Partial<Record<CountryCode, ConversionSource>> = { PL: PL_LABOUR_CODE_WORKING_TIME };

/** A country's sources on its business days and public holidays pages: its working time law, then its holiday laws. */
export const countrySources = (country: CountryCode): ConversionSource[] => [
  ...(WORKING_TIME_SOURCES[country] ? [WORKING_TIME_SOURCES[country]] : []),
  ...COUNTRY_HOLIDAY_SOURCES[country],
];
