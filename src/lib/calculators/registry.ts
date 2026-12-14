import { msg } from '@/i18n/translate';
import type { UnitCategory } from '@/types';

// The calculators under /calculators. The index page, the homepage row, the footer, the sitemap and
// the category pages (each calculator is linked from the categories it lists) all read this list;
// each slug is also the folder of its page under app/calculators (a test checks).

export const CALCULATORS_PATH = '/calculators';
/** The public holidays pages' hub; here so the footer links it without loading the holiday rules. */
export const HOLIDAYS_PATH = '/holidays';

// The groups the index page and the homepage list them under, in this order.
export const CALCULATOR_GROUPS = [
  { key: 'everyday', name: msg('Everyday') },
  { key: 'time', name: msg('Time and date') },
  { key: 'home', name: msg('Home and building') },
  { key: 'electrical', name: msg('Electrical') },
] as const;
export type CalculatorGroup = (typeof CALCULATOR_GROUPS)[number]['key'];

type CalculatorDetails = { title: string; summary: string; categories: UnitCategory[]; group: CalculatorGroup };

const DETAILS = {
  height: {
    title: msg('Height converter (feet and inches to cm)'),
    summary: msg('Feet and inches to centimeters and back, with how the height compares with US adults.'),
    categories: ['Length'],
    group: 'everyday',
  },
  time: {
    title: msg('Time calculator'),
    summary: msg('Add and subtract hours, minutes and seconds, find the time between two clock times, or add time to a clock time.'),
    categories: ['Time'],
    group: 'time',
  },
  hours: {
    title: msg('Hours calculator (time card)'),
    summary: msg('Hours worked from clock-in and clock-out times for each day of a week, less breaks, with overtime past 40 hours and pay.'),
    categories: ['Time'],
    group: 'time',
  },
  date: {
    title: msg('Date calculator'),
    summary: msg('Add or subtract days, weeks, months and years from a date, and see the weekday it lands on.'),
    categories: ['Time'],
    group: 'time',
  },
  'days-between-dates': {
    title: msg('Days between dates'),
    summary: msg('The number of days, weeks, months and years from one date to another.'),
    categories: ['Time'],
    group: 'time',
  },
  age: {
    title: msg('Age calculator'),
    summary: msg('Age in years, months and days on any date, with the total in months, weeks and days and the next birthday.'),
    categories: ['Time'],
    group: 'time',
  },
  'business-days': {
    title: msg('Business days calculator'),
    summary: msg('Working days between two dates, or the date a number of business days away, skipping weekends and the public holidays of the country you choose.'),
    categories: ['Time'],
    group: 'time',
  },
  'vacation-planner': {
    title: msg('Vacation planner'),
    summary: msg('Which days to take off around the public holidays and weekends of the year for the most days off in a row, with your own days off added.'),
    categories: ['Time'],
    group: 'time',
  },
  concrete: {
    title: msg('Concrete calculator'),
    summary: msg('Cubic yards or cubic meters of concrete for a slab, footing or post holes, with the extra to order and the number of bags.'),
    categories: ['Volume'],
    group: 'home',
  },
  'square-footage': {
    title: msg('Square footage calculator'),
    summary: msg('The area of a rectangle, circle or triangle in square feet, square meters, square yards and acres.'),
    categories: ['Area', 'Length'],
    group: 'home',
  },
  'cubic-feet': {
    title: msg('Cubic feet calculator'),
    summary: msg('The volume of a box or cylinder in cubic feet, cubic yards, cubic meters, liters and gallons.'),
    categories: ['Volume', 'Length'],
    group: 'home',
  },
  gravel: {
    title: msg('Gravel calculator'),
    summary: msg('Cubic yards and tons of gravel, stone or soil to cover an area to a given depth.'),
    categories: ['Volume', 'Mass', 'Density'],
    group: 'home',
  },
  paint: {
    title: msg('Paint calculator'),
    summary: msg('Gallons or liters of paint for the walls and ceiling of a room, leaving out doors and windows.'),
    categories: ['Area', 'Volume'],
    group: 'home',
  },
  'pool-volume': {
    title: msg('Pool volume calculator'),
    summary: msg('How many gallons or liters a rectangular, round or oval pool holds, with a shallow and a deep end.'),
    categories: ['Volume'],
    group: 'home',
  },
  'watts-to-amps': {
    title: msg('Watts to amps calculator'),
    summary: msg('Amps from watts and volts, watts from amps, or volts, for DC and single- or three-phase AC with a power factor.'),
    categories: ['Power', 'Electric Current', 'Voltage'],
    group: 'electrical',
  },
  'voltage-drop': {
    title: msg('Voltage drop calculator'),
    summary: msg('Voltage drop and voltage at the load for a copper or aluminum cable, by AWG or mm², length and current.'),
    categories: ['Voltage', 'Resistance'],
    group: 'electrical',
  },
  'resistor-color-code': {
    title: msg('Resistor color code calculator'),
    summary: msg('Read the value of a 3-, 4-, 5- or 6-band resistor, or find the bands for a value.'),
    categories: ['Resistance'],
    group: 'electrical',
  },
  'ohms-law': {
    title: msg("Ohm's law calculator"),
    summary: msg('Enter any two of voltage, current, resistance and power to get the other two.'),
    categories: ['Voltage', 'Electric Current', 'Resistance', 'Power'],
    group: 'electrical',
  },
  'wire-gauge': {
    title: msg('Wire gauge calculator (AWG to mm²)'),
    summary: msg('Every AWG size in mm, inches, mm² and circular mils with its resistance, and the AWG size for a metric cable.'),
    categories: ['Length', 'Area', 'Resistance'],
    group: 'electrical',
  },
} satisfies Record<string, CalculatorDetails>;

export type CalculatorSlug = keyof typeof DETAILS;
export type CalculatorEntry = CalculatorDetails & { slug: CalculatorSlug; path: string };

export const CALCULATORS: CalculatorEntry[] = (Object.keys(DETAILS) as CalculatorSlug[]).map((slug) => ({
  slug,
  path: `${CALCULATORS_PATH}/${slug}`,
  ...DETAILS[slug],
}));

const BY_SLUG = Object.fromEntries(CALCULATORS.map((calculator) => [calculator.slug, calculator])) as Record<CalculatorSlug, CalculatorEntry>;

export const getCalculator = (slug: CalculatorSlug): CalculatorEntry => BY_SLUG[slug];

export const getCalculatorsInGroup = (group: CalculatorGroup): CalculatorEntry[] =>
  CALCULATORS.filter((calculator) => calculator.group === group);

export const getCalculatorsForCategory = (category: UnitCategory): CalculatorEntry[] =>
  CALCULATORS.filter((calculator) => calculator.categories.includes(category));
