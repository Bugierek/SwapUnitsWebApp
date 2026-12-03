import type { UnitCategory } from '@/types';

// The calculators under /calculators. The index page, the homepage row, the footer, the sitemap and
// the category pages (each calculator is linked from the categories it lists) all read this list;
// each slug is also the folder of its page under app/calculators (a test checks).

export const CALCULATORS_PATH = '/calculators';

type CalculatorDetails = { title: string; summary: string; categories: UnitCategory[] };

const DETAILS = {
  'watts-to-amps': {
    title: 'Watts to amps calculator',
    summary: 'Amps from watts and volts, watts from amps, or volts, for DC and single- or three-phase AC with a power factor.',
    categories: ['Power', 'Electric Current', 'Voltage'],
  },
  'voltage-drop': {
    title: 'Voltage drop calculator',
    summary: 'Voltage drop and voltage at the load for a copper or aluminum cable, by AWG or mm², length and current.',
    categories: ['Voltage', 'Resistance'],
  },
  'resistor-color-code': {
    title: 'Resistor color code calculator',
    summary: 'Read the value of a 3-, 4-, 5- or 6-band resistor, or find the bands for a value.',
    categories: ['Resistance'],
  },
  'ohms-law': {
    title: "Ohm's law calculator",
    summary: 'Enter any two of voltage, current, resistance and power to get the other two.',
    categories: ['Voltage', 'Electric Current', 'Resistance', 'Power'],
  },
  'wire-gauge': {
    title: 'Wire gauge calculator (AWG to mm²)',
    summary: 'Every AWG size in mm, inches, mm² and circular mils with its resistance, and the AWG size for a metric cable.',
    categories: ['Length', 'Area', 'Resistance'],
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

export const getCalculatorsForCategory = (category: UnitCategory): CalculatorEntry[] =>
  CALCULATORS.filter((calculator) => calculator.categories.includes(category));
