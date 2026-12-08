import { interpolate, msg } from '@/i18n/translate';
import { formatPlain, isPositive } from './format';
import { phaseFactor, type PowerSystem, type Refusal } from './electrical';
import { M_PER_FT } from './measure';

// American Wire Gage sizes, conductor resistance and voltage drop, from NBS Handbook 100 (Copper
// Wire Tables) and Handbook 109 (Aluminum Wire Tables).
//
// AWG: No. 0000 is 0.4600 in and No. 36 is 0.0050 in, with 38 sizes between them in geometric
// progression, so each size is 92^(1/39) = 1.1229322 times the next smaller one and
// d(n) = 0.005 in × 92^((36 − n)/39), where 0000, 000, 00 and 0 count as −3, −2, −1 and 0. The
// standard (ASTM B 258) then rounds each diameter to the nearest tenth of a mil (0.0001 in) for
// gauges 0000 to 44, and the handbook's tables are worked out from those rounded diameters.

export const AWG_SIZES = [
  '0000', '000', '00', '0',
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40',
] as const;
export type AwgSize = (typeof AWG_SIZES)[number];

const MM_PER_INCH = 25.4;
export const METERS_PER_FOOT = M_PER_FT;
const MM2_PER_CIRCULAR_MIL = (Math.PI / 4) * (MM_PER_INCH / 1000) ** 2;

const awgNumber = (gauge: AwgSize): number => (/^0+$/.test(gauge) ? 1 - gauge.length : Number(gauge));

// "4/0" for 0000, as sizes from 00 up are often written.
export const awgLabel = (gauge: AwgSize): string => (gauge.length > 1 && /^0+$/.test(gauge) ? `${gauge.length}/0` : gauge);

export type AwgDimensions = {
  gauge: AwgSize;
  diameterMils: number;
  diameterMm: number;
  diameterIn: number;
  areaMm2: number;
  circularMils: number;
};

export const AWG_TABLE: AwgDimensions[] = AWG_SIZES.map((gauge) => {
  const diameterMils = Math.round(5 * 92 ** ((36 - awgNumber(gauge)) / 39) * 10) / 10;
  const circularMils = diameterMils ** 2;
  return {
    gauge,
    diameterMils,
    diameterIn: diameterMils / 1000,
    diameterMm: (diameterMils / 1000) * MM_PER_INCH,
    circularMils,
    areaMm2: circularMils * MM2_PER_CIRCULAR_MIL,
  };
});

export const awgDimensions = (gauge: AwgSize): AwgDimensions => AWG_TABLE[AWG_SIZES.indexOf(gauge)];

export type ConductorMaterial = 'copper' | 'aluminum';

// The handbooks' resistivities and temperature coefficients are given at 20 °C.
export const REFERENCE_TEMPERATURE_C = 20;

// Resistivity at 20 °C in Ω·mm²/m and the temperature coefficient at 20 °C. Copper: the
// International Annealed Copper Standard, 0.017241 Ω·mm²/m (1/58), α 0.00393 (HB100). Aluminum:
// EC-H19, the hard-drawn electrical grade of 61.0 % IACS conductivity, 0.028264 Ω·mm²/m, α 0.00403
// (HB109's resistivity table).
export const CONDUCTORS: Record<ConductorMaterial, { name: string; resistivity20: number; alpha20: number }> = {
  copper: { name: msg('Copper (annealed)'), resistivity20: 0.017241, alpha20: 0.00393 },
  aluminum: { name: msg('Aluminum (EC-H19)'), resistivity20: 0.028264, alpha20: 0.00403 },
};

// R_T ÷ R_20 = 1 + α_20 × (T − 20 °C).
export const temperatureFactor = (material: ConductorMaterial, temperatureC: number): number =>
  1 + CONDUCTORS[material].alpha20 * (temperatureC - REFERENCE_TEMPERATURE_C);

// Ω per metre of one conductor.
export const resistancePerMeter = (material: ConductorMaterial, areaMm2: number, temperatureC = REFERENCE_TEMPERATURE_C): number =>
  (CONDUCTORS[material].resistivity20 / areaMm2) * temperatureFactor(material, temperatureC);

export const ohmsPer1000Ft = (perMeter: number): number => perMeter * 1000 * METERS_PER_FOOT;

// "5.212 Ω/km (1.589 Ω per 1,000 ft)".
export const RESISTANCE_PER_LENGTH = msg('{perKm} Ω/km ({perFt} Ω per 1,000 ft)');
export const resistancePerLengthValues = (perMeter: number): { perKm: string; perFt: string } => ({
  perKm: formatPlain(perMeter * 1000),
  perFt: formatPlain(ohmsPer1000Ft(perMeter)),
});
export const formatResistancePerLength = (perMeter: number): string =>
  interpolate(RESISTANCE_PER_LENGTH, resistancePerLengthValues(perMeter));

// The AWG size whose cross-section is nearest (on the gauge's geometric scale) and the smallest
// one at least as large, for a metric cable given in mm².
export const awgForArea = (areaMm2: number): { nearest: AwgDimensions; atLeast: AwgDimensions | null } => {
  const nearest = AWG_TABLE.reduce((best, row) =>
    Math.abs(Math.log(row.areaMm2 / areaMm2)) < Math.abs(Math.log(best.areaMm2 / areaMm2)) ? row : best,
  );
  // The table runs from largest to smallest, so the last row that's big enough is the smallest.
  return { nearest, atLeast: AWG_TABLE.findLast((row) => row.areaMm2 >= areaMm2) ?? null };
};

// The conductor length the current flows through, per metre of cable: out and back (2) for DC and
// single-phase; √3 for balanced three-phase, where the drop between two lines is √3 times one
// line's drop.
export const lengthFactor = (system: PowerSystem): { value: number; label: string } =>
  system === 'ac-three' ? { value: Math.sqrt(3), label: '√3' } : { value: 2, label: '2' };

export type VoltageDropResult = {
  ok: true;
  drop: number;
  percent: number;
  voltage: number;
  loadVoltage: number;
  // One conductor at the given temperature.
  resistancePerM: number;
  // R × factor × L: the resistance the drop is worked out from.
  loopResistance: number;
  // I² × R in every conductor: current × drop, times √3 for three-phase's three conductors.
  powerLoss: number;
  formula: string;
};

// The drop in the conductors' resistance. Reactance is left out: it matters for large cables and
// long AC runs, not for the sizes most people check.
export const voltageDrop = ({
  material,
  areaMm2,
  lengthM,
  current,
  voltage,
  system,
  temperatureC = REFERENCE_TEMPERATURE_C,
}: {
  material: ConductorMaterial;
  areaMm2: number | null;
  lengthM: number | null;
  current: number | null;
  voltage: number | null;
  system: PowerSystem;
  temperatureC?: number;
}): VoltageDropResult | Refusal => {
  if (!isPositive(areaMm2) || !isPositive(lengthM) || !isPositive(current) || !isPositive(voltage)) {
    return { ok: false, message: msg('Enter the wire size, length, current and voltage as positive numbers.') };
  }
  const resistancePerM = resistancePerMeter(material, areaMm2, temperatureC);
  // The straight-line temperature rule stops making sense where it reaches zero resistance.
  if (!isPositive(resistancePerM)) return { ok: false, message: msg('Enter a conductor temperature the wire can have.') };
  const factor = lengthFactor(system);
  const loopResistance = resistancePerM * factor.value * lengthM;
  const drop = current * loopResistance;
  return {
    ok: true,
    drop,
    percent: (drop / voltage) * 100,
    voltage,
    loadVoltage: voltage - drop,
    resistancePerM,
    loopResistance,
    powerLoss: current * drop * phaseFactor(system),
    formula: `VD = I × R × ${factor.label} × L`,
  };
};
