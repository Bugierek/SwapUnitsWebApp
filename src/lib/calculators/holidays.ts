import { localeCountry, type Locale } from '@/i18n/config';
import { msg } from '@/i18n/translate';
import { addDays, daysInMonth, toDayNumber, weekdayOf, isWeekendDay, type CalendarDate, type Weekday } from './calendar';

// Public holidays for the business days calculator, as rules that work for any year from the
// first one their sources cover. Each country's rules come only from its sources (sources.ts):
//   US  5 U.S.C. 6103 and Executive Order 11582 (from 1986, Martin Luther King, Jr. Day).
//   GB  gov.uk's bank holiday lists and the Banking and Financial Dealings Act 1971, Schedule 1
//       (from 2007, the St Andrew's Day Bank Holiday (Scotland) Act).
//   PL  the Act of 18 January 1951 on days free from work as amended (from 1990, when 3 May was
//       restored and 22 July abolished; Epiphany from 2011, Christmas Eve from 2025).
//   FR  Code du travail L3133-1, as service-public.gouv.fr lists it (from 1982, after 8 May was
//       restored in 1981).
//   ES  Estatuto de los Trabajadores art. 37.2 and Real Decreto 2001/1983 art. 45.1 a) to c), the
//       national holidays no region can replace, as the BOE's yearly lists mark them (from 1990,
//       the wording in force since November 1989), and Epiphany: a region may replace it, but every
//       region keeps it in the BOE's 2026 and 2027 lists.
//   MX  Ley Federal del Trabajo art. 74 (from 2007, the year its Monday holidays fully apply).
//   CO  Ley 51 de 1983, the Ley Emiliani (from 1984).
//   BR  Lei 662/1949 as worded by Lei 10.607/2002 (from 2003), Lei 6.802/1980, Lei 9.093/1995's
//       Good Friday and Lei 14.759/2023 (from 2024), as the federal government lists them.
//   PT  Código do Trabalho art. 234.1 as worded by Lei 8/2016 (from 2016).
//   CA  the Canada Labour Code's general holidays (s. 166), dated by the Holidays Act, the
//       Interpretation Act (Labour Day) and the federal government's holiday list (Thanksgiving);
//       federally regulated workplaces, from 2021 (National Day for Truth and Reconciliation).
//   AU  Victoria's Public Holidays Act 1993 (from 2020) and Tasmania's Statutory Holidays Act 2000
//       (from 2011); the other states' and territories' laws couldn't be read.
//   IN  the three national holidays of the central government's yearly holiday order (from 2026).
//   DE  the Unification Treaty art. 2(2) (3 October) and the sixteen states' holiday laws (from
//       1995), state-wide days only.
//   IT  Legge 260/1949 as changed by Legge 54/1977, DPR 792/1985, Legge 336/2000 and Legge
//       151/2025 (from 2001, when 2 June was restored; 4 October from 2026).
//   NL  the Algemene termijnenwet art. 3 and the King's Day decree (from 2014).
//   BE  the Act of 4 January 1974 on public holidays, as the federal employment service lists it
//       (from 1975).
// Holidays set ad hoc (one-off bank holidays, election days, days a minister gazettes) aren't
// included, nor local ones.

export type CountryCode = 'US' | 'GB' | 'PL' | 'FR' | 'ES' | 'MX' | 'CO' | 'BR' | 'PT' | 'CA' | 'AU' | 'IN' | 'DE' | 'IT' | 'NL' | 'BE';

type GermanState = 'BW' | 'BY' | 'BE' | 'BB' | 'HB' | 'HH' | 'HE' | 'MV' | 'NI' | 'NW' | 'RP' | 'SL' | 'SN' | 'ST' | 'SH' | 'TH';
export type RegionCode = 'england-wales' | 'scotland' | 'northern-ireland' | 'vic' | 'tas' | 'de-all' | GermanState;

export const HOLIDAY_NAMES = {
  // Shared by several countries.
  'new-year': msg("New Year's Day"),
  epiphany: msg('Epiphany'),
  'holy-thursday': msg('Holy Thursday'),
  'good-friday': msg('Good Friday'),
  'easter-sunday': msg('Easter Sunday'),
  'easter-monday': msg('Easter Monday'),
  'labour-day': msg('Labour Day'),
  ascension: msg('Ascension Day'),
  'corpus-christi': msg('Corpus Christi'),
  assumption: msg('Assumption of Mary'),
  'all-saints': msg("All Saints' Day"),
  'immaculate-conception': msg('Immaculate Conception'),
  'national-day': msg('National Day'),
  'constitution-day': msg('Constitution Day'),
  christmas: msg('Christmas Day'),
  // United States (the names of 5 U.S.C. 6103).
  mlk: msg('Birthday of Martin Luther King, Jr.'),
  washington: msg("Washington's Birthday"),
  memorial: msg('Memorial Day'),
  juneteenth: msg('Juneteenth National Independence Day'),
  independence: msg('Independence Day'),
  labor: msg('Labor Day'),
  columbus: msg('Columbus Day'),
  veterans: msg('Veterans Day'),
  thanksgiving: msg('Thanksgiving Day'),
  // United Kingdom (gov.uk's names).
  'second-january': msg('2nd January'),
  'early-may': msg('Early May bank holiday'),
  'spring-bank': msg('Spring bank holiday'),
  'summer-bank': msg('Summer bank holiday'),
  'st-patrick': msg("St Patrick's Day"),
  boyne: msg("Battle of the Boyne (Orangemen's Day)"),
  'st-andrew': msg("St Andrew's Day"),
  'boxing-day': msg('Boxing Day'),
  // Poland.
  'state-holiday': msg('State Holiday (1 May)'),
  'third-of-may': msg('National Holiday of the Third of May'),
  pentecost: msg('Pentecost Sunday'),
  'pl-independence': msg('National Independence Day'),
  'christmas-eve': msg('Christmas Eve'),
  'second-christmas': msg('Second Day of Christmas'),
  // France.
  'victory-1945': msg('Victory Day (1945)'),
  'whit-monday': msg('Whit Monday'),
  armistice: msg('Armistice Day (1918)'),
  // Mexico.
  'benito-juarez': msg('Birthday of Benito Juárez'),
  revolution: msg('Revolution Day'),
  'presidential-transfer': msg('Transfer of the Federal Executive Power'),
  // Colombia.
  'st-joseph': msg("St Joseph's Day"),
  'sacred-heart': msg('Sacred Heart'),
  'sts-peter-paul': msg('Saints Peter and Paul'),
  boyaca: msg('Battle of Boyacá'),
  'race-day': msg('Day of the Race (12 October)'),
  'cartagena-independence': msg('Independence of Cartagena'),
  // Brazil.
  tiradentes: msg('Tiradentes'),
  aparecida: msg('Our Lady of Aparecida'),
  'all-souls': msg("All Souls' Day"),
  republic: msg('Proclamation of the Republic'),
  'black-consciousness': msg('Zumbi and Black Consciousness Day'),
  // Portugal.
  'freedom-day': msg('Freedom Day'),
  'portugal-day': msg('Portugal Day'),
  'republic-implantation': msg('Implantation of the Republic'),
  restoration: msg('Restoration of Independence'),
  // Canada.
  'victoria-day': msg('Victoria Day'),
  'canada-day': msg('Canada Day'),
  'truth-reconciliation': msg('National Day for Truth and Reconciliation'),
  remembrance: msg('Remembrance Day'),
  // Australia.
  'australia-day': msg('Australia Day'),
  'easter-saturday': msg('Easter Saturday'),
  anzac: msg('Anzac Day'),
  'kings-birthday': msg("King's Birthday"),
  'melbourne-cup': msg('Melbourne Cup Day'),
  // India.
  'republic-day': msg('Republic Day'),
  gandhi: msg("Mahatma Gandhi's Birthday"),
  // Germany.
  'german-unity': msg('Day of German Unity'),
  'womens-day': msg("International Women's Day"),
  'childrens-day': msg("World Children's Day"),
  reformation: msg('Reformation Day'),
  repentance: msg('Day of Repentance and Prayer'),
  // Italy.
  liberation: msg('Liberation Day'),
  'st-francis': msg('Feast of St Francis of Assisi'),
  'st-stephen': msg("St Stephen's Day"),
  // Netherlands.
  'kings-day': msg("King's Day"),
} as const;

export type HolidayKey = keyof typeof HOLIDAY_NAMES;

/** A holiday in a year: its own date and the day it's observed (the same unless the law moves it). */
export type Holiday = { key: HolidayKey; date: CalendarDate; observed: CalendarDate };

// ——— Dates ———

/**
 * Easter Sunday in the Gregorian calendar: the Anonymous Gregorian algorithm (Meeus, Jones and
 * Butcher), which gives the Sunday after the ecclesiastical full moon on or after 21 March.
 */
export function easterSunday(year: number): CalendarDate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return { year, month: Math.floor(n / 31), day: (n % 31) + 1 };
}

const MONDAY = 1;
const TUESDAY = 2;
const WEDNESDAY = 3;
const THURSDAY = 4;

// ——— Rules ———

type DateRule =
  | { month: number; day: number }
  /** Days after Easter Sunday (negative: before). */
  | { easter: number }
  /** The first `weekday` on or after the day of the month. */
  | { month: number; weekday: Weekday; onOrAfter: number };

/** Where a holiday is observed when the law moves it. */
type Move = (date: CalendarDate) => CalendarDate;

type RuleOptions = {
  /** The first year the rule applies in, where the law changed. */
  from?: number;
  /** For rules that apply only in some years. */
  when?: (year: number) => boolean;
  move?: Move;
  /** Not moved by the calendar's substitute days (Anzac Day in Australia). */
  stays?: true;
};

type HolidayRule = DateRule & RuleOptions & { key: HolidayKey };

type HolidayCalendar = {
  /** The first year the rules hold for; earlier dates are refused. */
  fromYear: number;
  rules: ReadonlyArray<HolidayRule>;
  /** How every holiday is moved (the US); otherwise each rule's own `move`. */
  move?: Move;
  /**
   * A holiday on a Saturday or Sunday gives a substitute weekday, the next one that isn't already
   * a holiday (the UK and the Australian states). Elsewhere it stays where it falls.
   */
  substitute?: true;
};

const fixed = (key: HolidayKey, month: number, day: number, extra: RuleOptions = {}): HolidayRule => ({ key, month, day, ...extra });
const easter = (key: HolidayKey, offset: number, extra: RuleOptions = {}): HolidayRule => ({ key, easter: offset, ...extra });
const onOrAfter = (key: HolidayKey, month: number, day: number, weekday: Weekday): HolidayRule => ({ key, month, weekday, onOrAfter: day });
/** The nth `weekday` of the month. */
const nth = (key: HolidayKey, month: number, weekday: Weekday, n: number) => onOrAfter(key, month, 1 + 7 * (n - 1), weekday);
/** The last `weekday` of a month (not February, whose length varies). */
const last = (key: HolidayKey, month: number, weekday: Weekday) => onOrAfter(key, month, daysInMonth(2001, month) - 6, weekday);

/** The next Monday, or the day itself when it's a Monday (Colombia's Ley Emiliani). */
const toMonday: Move = (date) => addDays(date, (8 - weekdayOf(date)) % 7);
/** Moved by `days` when it falls on a Sunday. */
const ifSunday =
  (days: number): Move =>
  (date) =>
    weekdayOf(date) === 0 ? addDays(date, days) : date;
/** The US observes a holiday on a Saturday on the Friday before and one on a Sunday on the Monday after. */
const usObserved: Move = (date) => (weekdayOf(date) === 6 ? addDays(date, -1) : ifSunday(1)(date));

const US: HolidayCalendar = {
  fromYear: 1986,
  move: usObserved,
  rules: [
    fixed('new-year', 1, 1),
    nth('mlk', 1, MONDAY, 3),
    nth('washington', 2, MONDAY, 3),
    last('memorial', 5, MONDAY),
    // Added on 17 June 2021 (Pub. L. 117–17).
    fixed('juneteenth', 6, 19, { from: 2021 }),
    fixed('independence', 7, 4),
    nth('labor', 9, MONDAY, 1),
    nth('columbus', 10, MONDAY, 2),
    fixed('veterans', 11, 11),
    nth('thanksgiving', 11, THURSDAY, 4),
    fixed('christmas', 12, 25),
  ],
};

// The days the three UK calendars share; each adds its own.
const ukCalendar = (rules: HolidayRule[]): HolidayCalendar => ({
  fromYear: 2007,
  substitute: true,
  rules: [
    fixed('new-year', 1, 1),
    easter('good-friday', -2),
    nth('early-may', 5, MONDAY, 1),
    last('spring-bank', 5, MONDAY),
    fixed('christmas', 12, 25),
    fixed('boxing-day', 12, 26),
    ...rules,
  ],
});

const ENGLAND_WALES = ukCalendar([easter('easter-monday', 1), last('summer-bank', 8, MONDAY)]);

const SCOTLAND = ukCalendar([
  fixed('second-january', 1, 2),
  nth('summer-bank', 8, MONDAY, 1),
  // St Andrew's Day Bank Holiday (Scotland) Act 2007.
  fixed('st-andrew', 11, 30),
]);

const NORTHERN_IRELAND = ukCalendar([fixed('st-patrick', 3, 17), easter('easter-monday', 1), fixed('boyne', 7, 12), last('summer-bank', 8, MONDAY)]);

const POLAND: HolidayCalendar = {
  fromYear: 1990,
  rules: [
    fixed('new-year', 1, 1),
    fixed('epiphany', 1, 6, { from: 2011 }),
    easter('easter-sunday', 0),
    easter('easter-monday', 1),
    fixed('state-holiday', 5, 1),
    fixed('third-of-may', 5, 3),
    easter('pentecost', 49),
    easter('corpus-christi', 60),
    fixed('assumption', 8, 15),
    fixed('all-saints', 11, 1),
    fixed('pl-independence', 11, 11),
    fixed('christmas-eve', 12, 24, { from: 2025 }),
    fixed('christmas', 12, 25),
    fixed('second-christmas', 12, 26),
  ],
};

const FRANCE: HolidayCalendar = {
  fromYear: 1982,
  rules: [
    fixed('new-year', 1, 1),
    easter('easter-monday', 1),
    fixed('labour-day', 5, 1),
    fixed('victory-1945', 5, 8),
    easter('ascension', 39),
    easter('whit-monday', 50),
    fixed('national-day', 7, 14),
    fixed('assumption', 8, 15),
    fixed('all-saints', 11, 1),
    fixed('armistice', 11, 11),
    fixed('christmas', 12, 25),
  ],
};

const SPAIN: HolidayCalendar = {
  fromYear: 1990,
  rules: [
    fixed('new-year', 1, 1),
    fixed('epiphany', 1, 6),
    easter('good-friday', -2),
    fixed('labour-day', 5, 1),
    fixed('assumption', 8, 15),
    fixed('national-day', 10, 12),
    fixed('all-saints', 11, 1),
    fixed('constitution-day', 12, 6),
    fixed('immaculate-conception', 12, 8),
    fixed('christmas', 12, 25),
  ],
};

// Every six years, on the day the new president takes office: 1 December until the 2024 reform
// (DOF 30 September 2024), 1 October since.
// (2012, 2018, 2024, 2030, ...).
const transferYear = (year: number) => (((year - 2024) % 6) + 6) % 6 === 0;

const MEXICO: HolidayCalendar = {
  fromYear: 2007,
  rules: [
    fixed('new-year', 1, 1),
    nth('constitution-day', 2, MONDAY, 1),
    nth('benito-juarez', 3, MONDAY, 3),
    fixed('labour-day', 5, 1),
    fixed('independence', 9, 16),
    fixed('presidential-transfer', 10, 1, { when: (year) => year >= 2024 && transferYear(year) }),
    nth('revolution', 11, MONDAY, 3),
    fixed('presidential-transfer', 12, 1, { when: (year) => year < 2024 && transferYear(year) }),
    fixed('christmas', 12, 25),
  ],
};

const COLOMBIA: HolidayCalendar = {
  fromYear: 1984,
  rules: [
    fixed('new-year', 1, 1),
    fixed('epiphany', 1, 6, { move: toMonday }),
    fixed('st-joseph', 3, 19, { move: toMonday }),
    easter('holy-thursday', -3),
    easter('good-friday', -2),
    fixed('labour-day', 5, 1),
    easter('ascension', 39, { move: toMonday }),
    easter('corpus-christi', 60, { move: toMonday }),
    easter('sacred-heart', 68, { move: toMonday }),
    fixed('sts-peter-paul', 6, 29, { move: toMonday }),
    fixed('independence', 7, 20),
    fixed('boyaca', 8, 7),
    fixed('assumption', 8, 15, { move: toMonday }),
    fixed('race-day', 10, 12, { move: toMonday }),
    fixed('all-saints', 11, 1, { move: toMonday }),
    fixed('cartagena-independence', 11, 11, { move: toMonday }),
    fixed('immaculate-conception', 12, 8),
    fixed('christmas', 12, 25),
  ],
};

const BRAZIL: HolidayCalendar = {
  fromYear: 2003,
  rules: [
    fixed('new-year', 1, 1),
    easter('good-friday', -2),
    fixed('tiradentes', 4, 21),
    fixed('labour-day', 5, 1),
    fixed('independence', 9, 7),
    fixed('aparecida', 10, 12),
    fixed('all-souls', 11, 2),
    fixed('republic', 11, 15),
    fixed('black-consciousness', 11, 20, { from: 2024 }),
    fixed('christmas', 12, 25),
  ],
};

const PORTUGAL: HolidayCalendar = {
  fromYear: 2016,
  rules: [
    fixed('new-year', 1, 1),
    easter('good-friday', -2),
    easter('easter-sunday', 0),
    fixed('freedom-day', 4, 25),
    fixed('labour-day', 5, 1),
    easter('corpus-christi', 60),
    fixed('portugal-day', 6, 10),
    fixed('assumption', 8, 15),
    fixed('republic-implantation', 10, 5),
    fixed('all-saints', 11, 1),
    fixed('restoration', 12, 1),
    fixed('immaculate-conception', 12, 8),
    fixed('christmas', 12, 25),
  ],
};

const CANADA: HolidayCalendar = {
  fromYear: 2021,
  rules: [
    fixed('new-year', 1, 1),
    easter('good-friday', -2),
    // The Monday before 25 May.
    onOrAfter('victoria-day', 5, 18, MONDAY),
    // 2 July when 1 July is a Sunday (Holidays Act, s. 2).
    fixed('canada-day', 7, 1, { move: ifSunday(1) }),
    nth('labour-day', 9, MONDAY, 1),
    fixed('truth-reconciliation', 9, 30),
    nth('thanksgiving', 10, MONDAY, 2),
    fixed('remembrance', 11, 11),
    fixed('christmas', 12, 25),
    fixed('boxing-day', 12, 26),
  ],
};

// The days Victoria and Tasmania share. Anzac Day and the Easter weekend stay where they fall; the
// others move to the next free weekday.
const australianCalendar = (fromYear: number, rules: HolidayRule[]): HolidayCalendar => ({
  fromYear,
  substitute: true,
  rules: [
    fixed('new-year', 1, 1),
    fixed('australia-day', 1, 26),
    nth('labour-day', 3, MONDAY, 2),
    easter('good-friday', -2),
    easter('easter-monday', 1),
    fixed('anzac', 4, 25, { stays: true }),
    nth('kings-birthday', 6, MONDAY, 2),
    fixed('christmas', 12, 25),
    fixed('boxing-day', 12, 26),
    ...rules,
  ],
});

const VICTORIA = australianCalendar(2020, [
  easter('easter-saturday', -1, { stays: true }),
  easter('easter-sunday', 0, { stays: true }),
  nth('melbourne-cup', 11, TUESDAY, 1),
]);

// Easter Sunday was added by Act No. 18 of 2026, from 9 October 2026.
const TASMANIA = australianCalendar(2011, [easter('easter-sunday', 0, { from: 2027, stays: true })]);

const INDIA: HolidayCalendar = {
  fromYear: 2026,
  rules: [fixed('republic-day', 1, 26), fixed('independence', 8, 15), fixed('gandhi', 10, 2)],
};

const GERMANY_FROM = 1995;
// The nine days every state's law lists; 3 October is federal (Unification Treaty art. 2(2)).
const GERMANY_COMMON: HolidayRule[] = [
  fixed('new-year', 1, 1),
  easter('good-friday', -2),
  easter('easter-monday', 1),
  fixed('labour-day', 5, 1),
  easter('ascension', 39),
  easter('whit-monday', 50),
  fixed('german-unity', 10, 3),
  fixed('christmas', 12, 25),
  fixed('second-christmas', 12, 26),
];

const EPIPHANY = fixed('epiphany', 1, 6);
const CORPUS_CHRISTI = easter('corpus-christi', 60);
const ALL_SAINTS = fixed('all-saints', 11, 1);
const REFORMATION = fixed('reformation', 10, 31);
// Hamburg, Bremen, Lower Saxony and Schleswig-Holstein added Reformation Day in 2018.
const REFORMATION_2018 = fixed('reformation', 10, 31, { from: 2018 });

const germanCalendar = (rules: HolidayRule[]): HolidayCalendar => ({ fromYear: GERMANY_FROM, rules: [...GERMANY_COMMON, ...rules] });

/** Each state with its own days on top of the nine. */
const GERMAN_STATES: Record<GermanState, { label: string; days: HolidayRule[] }> = {
  BW: { label: msg('Baden-Württemberg'), days: [EPIPHANY, CORPUS_CHRISTI, ALL_SAINTS] },
  BY: { label: msg('Bavaria'), days: [EPIPHANY, CORPUS_CHRISTI, ALL_SAINTS] },
  BE: { label: msg('Berlin'), days: [fixed('womens-day', 3, 8, { from: 2019 })] },
  BB: { label: msg('Brandenburg'), days: [easter('easter-sunday', 0), easter('pentecost', 49), REFORMATION] },
  HB: { label: msg('Bremen'), days: [REFORMATION_2018] },
  HH: { label: msg('Hamburg'), days: [REFORMATION_2018] },
  HE: { label: msg('Hesse'), days: [CORPUS_CHRISTI] },
  MV: { label: msg('Mecklenburg-Western Pomerania'), days: [fixed('womens-day', 3, 8, { from: 2023 }), REFORMATION] },
  NI: { label: msg('Lower Saxony'), days: [REFORMATION_2018] },
  NW: { label: msg('North Rhine-Westphalia'), days: [CORPUS_CHRISTI, ALL_SAINTS] },
  RP: { label: msg('Rhineland-Palatinate'), days: [CORPUS_CHRISTI, ALL_SAINTS] },
  SL: { label: msg('Saarland'), days: [CORPUS_CHRISTI, fixed('assumption', 8, 15), ALL_SAINTS] },
  // The Day of Repentance and Prayer: the Wednesday before the last Sunday before Advent.
  SN: { label: msg('Saxony'), days: [REFORMATION, onOrAfter('repentance', 11, 16, WEDNESDAY)] },
  ST: { label: msg('Saxony-Anhalt'), days: [EPIPHANY, REFORMATION] },
  SH: { label: msg('Schleswig-Holstein'), days: [REFORMATION_2018] },
  TH: { label: msg('Thuringia'), days: [fixed('childrens-day', 9, 20, { from: 2019 }), REFORMATION] },
};

const ITALY: HolidayCalendar = {
  fromYear: 2001,
  rules: [
    fixed('new-year', 1, 1),
    fixed('epiphany', 1, 6),
    easter('easter-monday', 1),
    fixed('liberation', 4, 25),
    fixed('labour-day', 5, 1),
    fixed('republic-day', 6, 2),
    fixed('assumption', 8, 15),
    fixed('st-francis', 10, 4, { from: 2026 }),
    fixed('all-saints', 11, 1),
    fixed('immaculate-conception', 12, 8),
    fixed('christmas', 12, 25),
    fixed('st-stephen', 12, 26),
  ],
};

const NETHERLANDS: HolidayCalendar = {
  fromYear: 2014,
  rules: [
    fixed('new-year', 1, 1),
    easter('good-friday', -2),
    easter('easter-monday', 1),
    // 27 April, except when it's a Sunday: then the Saturday before.
    fixed('kings-day', 4, 27, { move: ifSunday(-1) }),
    fixed('liberation', 5, 5),
    easter('ascension', 39),
    easter('whit-monday', 50),
    fixed('christmas', 12, 25),
    fixed('second-christmas', 12, 26),
  ],
};

const BELGIUM: HolidayCalendar = {
  fromYear: 1975,
  rules: [
    fixed('new-year', 1, 1),
    easter('easter-monday', 1),
    fixed('labour-day', 5, 1),
    easter('ascension', 39),
    easter('whit-monday', 50),
    fixed('national-day', 7, 21),
    fixed('assumption', 8, 15),
    fixed('all-saints', 11, 1),
    fixed('armistice', 11, 11),
    fixed('christmas', 12, 25),
  ],
};

// `common`: not a place but the holidays every region shares (Germany's default).
type Region = { key: RegionCode; label: string; calendar: HolidayCalendar; common?: boolean };
/** A country's calendar, or its regions' (the first is the default). */
type Country = { label: string } & ({ calendar: HolidayCalendar } | { regions: readonly [Region, ...Region[]] });

export const COUNTRIES: Record<CountryCode, Country> = {
  US: { label: msg('United States'), calendar: US },
  GB: {
    label: msg('United Kingdom'),
    regions: [
      { key: 'england-wales', label: msg('England and Wales'), calendar: ENGLAND_WALES },
      { key: 'scotland', label: msg('Scotland'), calendar: SCOTLAND },
      { key: 'northern-ireland', label: msg('Northern Ireland'), calendar: NORTHERN_IRELAND },
    ],
  },
  PL: { label: msg('Poland'), calendar: POLAND },
  FR: { label: msg('France'), calendar: FRANCE },
  ES: { label: msg('Spain'), calendar: SPAIN },
  MX: { label: msg('Mexico'), calendar: MEXICO },
  CO: { label: msg('Colombia'), calendar: COLOMBIA },
  BR: { label: msg('Brazil'), calendar: BRAZIL },
  PT: { label: msg('Portugal'), calendar: PORTUGAL },
  CA: { label: msg('Canada'), calendar: CANADA },
  AU: {
    label: msg('Australia'),
    regions: [
      { key: 'vic', label: msg('Victoria'), calendar: VICTORIA },
      { key: 'tas', label: msg('Tasmania'), calendar: TASMANIA },
    ],
  },
  IN: { label: msg('India'), calendar: INDIA },
  DE: {
    label: msg('Germany'),
    regions: [
      { key: 'de-all', label: msg('Holidays in every state'), calendar: germanCalendar([]), common: true },
      ...(Object.entries(GERMAN_STATES) as Array<[GermanState, (typeof GERMAN_STATES)[GermanState]]>).map(([key, state]) => ({
        key,
        label: state.label,
        calendar: germanCalendar(state.days),
      })),
    ],
  },
  IT: { label: msg('Italy'), calendar: ITALY },
  NL: { label: msg('Netherlands'), calendar: NETHERLANDS },
  BE: { label: msg('Belgium'), calendar: BELGIUM },
};

export const COUNTRY_CODES = Object.keys(COUNTRIES) as CountryCode[];

/** A country's regions, for the countries whose holidays differ by region. */
export const countryRegions = (country: CountryCode): ReadonlyArray<Region> | undefined => {
  const entry = COUNTRIES[country];
  return 'regions' in entry ? entry.regions : undefined;
};

/** The country a page language starts with: its Intl locale's, else the United States. */
export const localeHolidayCountry = (locale: Locale): CountryCode => {
  const country = localeCountry(locale);
  return country in COUNTRIES ? (country as CountryCode) : 'US';
};

/** The rules for a country, and for one of its regions where they differ (the first region when not given). */
export const holidayCalendar = (country: CountryCode = 'US', region?: RegionCode): HolidayCalendar => {
  const entry = COUNTRIES[country];
  if ('calendar' in entry) return entry.calendar;
  return (entry.regions.find((candidate) => candidate.key === region) ?? entry.regions[0]).calendar;
};

const dateOf = (rule: DateRule, year: number): CalendarDate => {
  if ('easter' in rule) return addDays(easterSunday(year), rule.easter);
  if ('onOrAfter' in rule) {
    const first = { year, month: rule.month, day: rule.onOrAfter };
    return addDays(first, (rule.weekday - weekdayOf(first) + 7) % 7);
  }
  return { year, month: rule.month, day: rule.day };
};

const applies = (rule: HolidayRule, year: number) => year >= (rule.from ?? -Infinity) && (rule.when?.(year) ?? true);

/** The weekday a holiday on a weekend moves to: the next one not already a holiday. */
const substitutes = (holidays: Holiday[], stays: ReadonlySet<HolidayKey>): Holiday[] => {
  const taken = new Set(holidays.map((holiday) => toDayNumber(holiday.date)).filter((day) => !isWeekendDay(day)));
  return holidays.map((holiday) => {
    let day = toDayNumber(holiday.date);
    if (!isWeekendDay(day) || stays.has(holiday.key)) return holiday;
    while (isWeekendDay(day) || taken.has(day)) day += 1;
    taken.add(day);
    return { ...holiday, observed: addDays(holiday.date, day - toDayNumber(holiday.date)) };
  });
};

/** The public holidays of `year` in date order, each with the day it's observed; empty before the rules' first year. */
export function publicHolidays(year: number, country: CountryCode = 'US', region?: RegionCode): Holiday[] {
  const calendar = holidayCalendar(country, region);
  if (year < calendar.fromYear) return [];
  const holidays = calendar.rules
    .filter((rule) => applies(rule, year))
    .map((rule): Holiday => {
      const date = dateOf(rule, year);
      const move = rule.move ?? calendar.move;
      return { key: rule.key, date, observed: move ? move(date) : date };
    })
    .sort((a, b) => toDayNumber(a.date) - toDayNumber(b.date));
  return calendar.substitute ? substitutes(holidays, new Set(calendar.rules.filter((rule) => rule.stays).map((rule) => rule.key))) : holidays;
}

/**
 * Each public holiday of the years around `year` (the one before to the one after), once, keyed by
 * the day it's observed: for scanning the days around a year whichever year a holiday belongs to.
 */
export function holidaysByObservedDay(year: number, country: CountryCode, region?: RegionCode): Map<number, Holiday[]> {
  const byDay = new Map<number, Holiday[]>();
  for (const holiday of [year - 1, year, year + 1].flatMap((each) => publicHolidays(each, country, region))) {
    const day = toDayNumber(holiday.observed);
    byDay.set(day, [...(byDay.get(day) ?? []), holiday]);
  }
  return byDay;
}

/** The public holidays observed in a year, by observed date: one of the next year's observed early
 * (New Year's Day 2028 on 31 December 2027 in the US) included, one of this year's observed in the
 * next left out. */
export function observedHolidays(year: number, country: CountryCode, region?: RegionCode): Holiday[] {
  return [year - 1, year, year + 1]
    .flatMap((each) => publicHolidays(each, country, region))
    .filter((holiday) => holiday.observed.year === year)
    .sort((a, b) => toDayNumber(a.observed) - toDayNumber(b.observed));
}
