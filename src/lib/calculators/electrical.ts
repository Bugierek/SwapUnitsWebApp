import { msg } from '@/i18n/translate';
import { isPositive } from './format';

// Ohm's law and electrical power. The ohm is a volt per ampere and the watt a volt times an ampere
// (NIST SP 330, Table 4); in AC circuits real power is volts × amps × power factor, and a balanced
// three-phase circuit carries √3 times that for its line-to-line voltage (MSU Tech Note 226).

// What a calculator shows when it can't give an answer.
export type Refusal = { ok: false; message: string; vars?: Record<string, string> };
// The message is a msg() literal: the calculators show it translated, with its vars filled in.
export const refuse = (message: string, vars?: Record<string, string>): Refusal => ({ ok: false, message, vars });

// For inputs known to be valid (the pages' worked examples, tests): the answer, or a thrown error.
export const expectAnswer = <T extends { ok: true }>(result: T | Refusal): T => {
  if (!result.ok) throw new Error(result.message);
  return result;
};

export type OhmsLawQuantity = 'voltage' | 'current' | 'resistance' | 'power';
export type OhmsLawValues = Record<OhmsLawQuantity, number>;

export const OHMS_LAW_QUANTITIES: Array<{ key: OhmsLawQuantity; name: string; symbol: string; unit: string }> = [
  { key: 'voltage', name: msg('Voltage'), symbol: 'V', unit: 'V' },
  { key: 'current', name: msg('Current'), symbol: 'I', unit: 'A' },
  { key: 'resistance', name: msg('Resistance'), symbol: 'R', unit: 'Ω' },
  { key: 'power', name: msg('Power'), symbol: 'P', unit: 'W' },
];

type OhmsLawFormulas = Partial<Record<OhmsLawQuantity, string>>;

// For each pair of known quantities, how the other two follow from them.
const OHMS_LAW_SOLVERS: Array<{
  known: [OhmsLawQuantity, OhmsLawQuantity];
  solve: (a: number, b: number) => OhmsLawValues;
  formulas: OhmsLawFormulas;
}> = [
  {
    known: ['voltage', 'current'],
    solve: (v, i) => ({ voltage: v, current: i, resistance: v / i, power: v * i }),
    formulas: { resistance: 'R = V ÷ I', power: 'P = V × I' },
  },
  {
    known: ['voltage', 'resistance'],
    solve: (v, r) => ({ voltage: v, current: v / r, resistance: r, power: (v * v) / r }),
    formulas: { current: 'I = V ÷ R', power: 'P = V² ÷ R' },
  },
  {
    known: ['voltage', 'power'],
    solve: (v, p) => ({ voltage: v, current: p / v, resistance: (v * v) / p, power: p }),
    formulas: { current: 'I = P ÷ V', resistance: 'R = V² ÷ P' },
  },
  {
    known: ['current', 'resistance'],
    solve: (i, r) => ({ voltage: i * r, current: i, resistance: r, power: i * i * r }),
    formulas: { voltage: 'V = I × R', power: 'P = I² × R' },
  },
  {
    known: ['current', 'power'],
    solve: (i, p) => ({ voltage: p / i, current: i, resistance: p / (i * i), power: p }),
    formulas: { voltage: 'V = P ÷ I', resistance: 'R = P ÷ I²' },
  },
  {
    known: ['resistance', 'power'],
    solve: (r, p) => ({ voltage: Math.sqrt(p * r), current: Math.sqrt(p / r), resistance: r, power: p }),
    formulas: { voltage: 'V = √(P × R)', current: 'I = √(P ÷ R)' },
  },
];

// Every formula for each quantity, for the page that lists them.
export const OHMS_LAW_FORMULAS = OHMS_LAW_QUANTITIES.map((quantity) => ({
  ...quantity,
  formulas: OHMS_LAW_SOLVERS.flatMap(({ formulas }) => formulas[quantity.key] ?? []),
}));

export type OhmsLawSolution = {
  ok: true;
  values: OhmsLawValues;
  known: [OhmsLawQuantity, OhmsLawQuantity];
  formulas: OhmsLawFormulas;
};

// Exactly two values in (null for an empty field), all four out.
export const solveOhmsLaw = (known: Partial<Record<OhmsLawQuantity, number | null>>): OhmsLawSolution | Refusal => {
  const given = OHMS_LAW_QUANTITIES.map(({ key }) => key).filter((key) => known[key] != null);
  if (given.length < 2) return refuse(msg('Enter any two of the four values.'));
  if (given.length > 2) return refuse(msg('Enter exactly two values: clear the ones you want worked out.'));
  if (!given.every((key) => isPositive(known[key]))) return refuse(msg('Enter positive numbers.'));
  const solver = OHMS_LAW_SOLVERS.find(({ known: pair }) => pair[0] === given[0] && pair[1] === given[1])!;
  return {
    ok: true,
    values: solver.solve(known[given[0]] as number, known[given[1]] as number),
    known: solver.known,
    formulas: solver.formulas,
  };
};

export type PowerSystem = 'dc' | 'ac-single' | 'ac-three';
export type PowerTarget = 'current' | 'power' | 'voltage';

export const POWER_SYSTEMS: Array<{ key: PowerSystem; label: string }> = [
  { key: 'dc', label: 'DC' },
  { key: 'ac-single', label: msg('AC single-phase') },
  { key: 'ac-three', label: msg('AC three-phase') },
];

export const POWER_TARGETS: Array<{ key: PowerTarget; name: string; unit: string }> = [
  { key: 'current', name: msg('Current'), unit: 'A' },
  { key: 'power', name: msg('Power'), unit: 'W' },
  { key: 'voltage', name: msg('Voltage'), unit: 'V' },
];

// Three-phase voltages are measured between two lines.
export const voltageLabel = (system: PowerSystem): string => (system === 'ac-three' ? msg('Voltage (line to line)') : msg('Voltage'));

// The factor between volts × amps and apparent power: √3 for three-phase with line-to-line volts.
export const phaseFactor = (system: PowerSystem): number => (system === 'ac-three' ? Math.sqrt(3) : 1);

export const POWER_FORMULAS: Record<PowerSystem, Record<PowerTarget, string>> = {
  dc: { current: 'I = P ÷ V', power: 'P = V × I', voltage: 'V = P ÷ I' },
  'ac-single': { current: 'I = P ÷ (V × PF)', power: 'P = V × I × PF', voltage: 'V = P ÷ (I × PF)' },
  'ac-three': {
    current: 'I = P ÷ (√3 × V × PF)',
    power: 'P = √3 × V × I × PF',
    voltage: 'V = P ÷ (√3 × I × PF)',
  },
};

// Common supply voltages for each kind of circuit.
export const COMMON_VOLTAGES: Record<PowerSystem, number[]> = {
  dc: [5, 12, 24, 48],
  'ac-single': [110, 120, 230, 240],
  'ac-three': [208, 400, 415, 480],
};

export type PowerResult = {
  ok: true;
  system: PowerSystem;
  power: number;
  current: number;
  voltage: number;
  powerFactor: number;
  // Volt-amperes, for AC: what the supply has to carry, including the current that does no work.
  apparentPower: number | null;
  formula: string;
};

// The two quantities other than `target`, plus the power factor for AC (ignored for DC).
export const solvePower = ({
  system,
  target,
  power,
  current,
  voltage,
  powerFactor = 1,
}: {
  system: PowerSystem;
  target: PowerTarget;
  power?: number | null;
  current?: number | null;
  voltage?: number | null;
  powerFactor?: number | null;
}): PowerResult | Refusal => {
  const pf = system === 'dc' ? 1 : powerFactor;
  if (!isPositive(pf) || pf > 1) return refuse(msg('A power factor is between 0 and 1.'));
  const k = phaseFactor(system);
  let values: { power: number; current: number; voltage: number };
  if (target === 'current' && isPositive(power) && isPositive(voltage)) {
    values = { power, voltage, current: power / (k * voltage * pf) };
  } else if (target === 'power' && isPositive(current) && isPositive(voltage)) {
    values = { current, voltage, power: k * voltage * current * pf };
  } else if (target === 'voltage' && isPositive(power) && isPositive(current)) {
    values = { power, current, voltage: power / (k * current * pf) };
  } else {
    return refuse(msg('Enter positive values for any two of power, voltage and current.'));
  }
  return {
    ok: true,
    system,
    ...values,
    powerFactor: pf,
    apparentPower: system === 'dc' ? null : k * values.voltage * values.current,
    formula: POWER_FORMULAS[system][target],
  };
};

// The same load's current at the other common voltages of its kind of circuit (current scales
// with 1/V when power and power factor stay the same).
export const currentAtOtherVoltages = (result: PowerResult): Array<{ voltage: number; current: number }> =>
  COMMON_VOLTAGES[result.system]
    .filter((voltage) => Math.abs(voltage - result.voltage) > 1e-9)
    .map((voltage) => ({ voltage, current: (result.current * result.voltage) / voltage }));
