import { msg } from '@/i18n/translate';
import { refuse } from './electrical';
import { formatPlain, isNonNegative, isPositive, parseCalculatorNumber } from './format';

// Area and volume for the home and building calculators: square footage, cubic feet, concrete,
// gravel, paint and pool volume. Everything is worked out in metres, square metres and cubic
// metres; the fields and the results convert with the exact definitions in NIST Handbook 44,
// Appendix C (1 ft = 0.3048 m, 1 gal = 231 in³, 27 ft³ = 1 yd³, 1 acre = 43,560 ft², 1 short
// ton = 2,000 lb, 1 lb = 0.45359237 kg). A test checks them against unit-data's factors.

export const M_PER_FT = 0.3048;
export const M_PER_IN = M_PER_FT / 12;
export const M2_PER_FT2 = M_PER_FT ** 2;
export const M3_PER_FT3 = M_PER_FT ** 3;
export const FT3_PER_YD3 = 27;
export const M3_PER_YD3 = FT3_PER_YD3 * M3_PER_FT3;
export const L_PER_GAL = 231 * (M_PER_IN * 10) ** 3;
export const M3_PER_GAL = L_PER_GAL / 1000;
export const FT2_PER_ACRE = 43560;
export const KG_PER_LB = 0.45359237;
export const LB_PER_SHORT_TON = 2000;
const QUARTS_PER_GAL = 4;

// "US units" or "Metric": which units the fields take. Results show both.
export type MeasureSystem = 'us' | 'metric';
export const MEASURE_SYSTEMS: ReadonlyArray<{ key: MeasureSystem; label: string }> = [
  { key: 'us', label: msg('US units') },
  { key: 'metric', label: msg('Metric') },
];

// The units a field can be in, with what one of them is in metres, m², m²/L or kg/m³.
export const FIELD_UNITS = {
  ft: M_PER_FT,
  in: M_PER_IN,
  m: 1,
  cm: 0.01,
  'ft²': M2_PER_FT2,
  'm²': 1,
  'ft²/gal': M2_PER_FT2 / L_PER_GAL,
  'm²/L': 1,
  'lb/yd³': KG_PER_LB / M3_PER_YD3,
  'kg/m³': 1,
  '%': 1,
  '': 1,
} as const;
export type FieldUnit = keyof typeof FIELD_UNITS;

// A length typed in feet may carry inches: 12' 6", 12′ 6″, 12'6, 12 ft 6 in, 12ft6in.
const FEET_AND_INCHES = /^(\d+(?:\.\d+)?)\s*(?:'|’|′|ft|feet|foot)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|”|″|''|in|inch|inches)?)?$/i;
const INCH_MARK = /["”″]$/;

// Whether a feet field's text holds inches too (5' 6"), so a separate inches field is left out.
export const carriesInches = (raw: string): boolean => FEET_AND_INCHES.exec(raw.trim())?.[2] !== undefined;

// What a field reads as, in its own unit: feet and inches in a feet field, a trailing " in an
// inch field, otherwise the calculators' usual numbers ("1,500", "1,5", the unit after it).
export const parseMeasure = (raw: string, unit: FieldUnit): number | null => {
  const text = raw.trim();
  if (unit === 'ft') {
    const match = text.match(FEET_AND_INCHES);
    if (match) return Number(match[1]) + (match[2] ? Number(match[2]) / 12 : 0);
  }
  if (unit === 'in' && INCH_MARK.test(text)) return parseCalculatorNumber(text.replace(INCH_MARK, ''));
  return parseCalculatorNumber(text, { unit: unit || undefined });
};

// A value moved from one unit to another, written short enough for a field: 12 ft → "3.658".
export const convertFieldText = (raw: string, from: FieldUnit, to: FieldUnit): string => {
  const value = parseMeasure(raw, from);
  if (value === null) return raw;
  return String(Number(((value * FIELD_UNITS[from]) / FIELD_UNITS[to]).toPrecision(4)));
};

// Amounts in results: whole numbers from 1,000 up (22,024 gal), four significant digits below.
const wholeNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
export const formatAmount = (value: number): string =>
  Math.abs(value) >= 1000 ? wholeNumber.format(value) : formatPlain(value, 4);

// The flat shapes the calculators measure. Oval is a pool's shape: straight sides with
// half-circle ends, as long as `length` and as wide as `width`. A triangle's length is its base
// and its width its height.
export type AreaShape = 'rectangle' | 'circle' | 'triangle' | 'oval';
// What the solids stand on: a box, slab or bed on a rectangle, a cylinder or post hole on a circle.
export type BaseShape = 'rectangle' | 'circle';
export type ShapeDimensions = { length?: number | null; width?: number | null; diameter?: number | null };

const SHAPE_DIMENSIONS: Record<AreaShape, ReadonlyArray<keyof ShapeDimensions>> = {
  rectangle: ['length', 'width'],
  circle: ['diameter'],
  triangle: ['length', 'width'],
  oval: ['length', 'width'],
};

export const AREA_FORMULAS: Record<AreaShape, string> = {
  rectangle: 'A = L × W',
  circle: 'A = π × D² ÷ 4',
  triangle: 'A = B × H ÷ 2',
  oval: 'A = (L − W) × W + π × W² ÷ 4',
};
export const VOLUME_FORMULAS: Record<BaseShape, string> = {
  rectangle: 'V = L × W × H',
  circle: 'V = π × D² ÷ 4 × H',
};

// Each calculator's shapes, as its toggle and its page's formula list show them.
type ShapeOption<K extends string> = { key: K; label: string; formula: string };
const areaShape = <K extends AreaShape>(key: K, label: string): ShapeOption<K> => ({ key, label, formula: AREA_FORMULAS[key] });
const solidShape = (key: BaseShape, label: string): ShapeOption<BaseShape> => ({ key, label, formula: VOLUME_FORMULAS[key] });

export const SQUARE_FOOTAGE_SHAPES = [
  areaShape('rectangle', msg('Rectangle')),
  areaShape('circle', msg('Circle')),
  areaShape('triangle', msg('Triangle')),
];
export const GRAVEL_SHAPES = [areaShape('rectangle', msg('Rectangle')), areaShape('circle', msg('Circle'))];
export const POOL_SHAPES = [areaShape('rectangle', msg('Rectangle')), areaShape('circle', msg('Round')), areaShape('oval', msg('Oval'))];
export const CUBIC_SHAPES = [solidShape('rectangle', msg('Box')), solidShape('circle', msg('Cylinder'))];
export const CONCRETE_SHAPES = [solidShape('rectangle', msg('Slab or footing')), solidShape('circle', msg('Round column or post hole'))];

const ENTER_POSITIVE = msg('Enter every measurement as a positive number.');

// The area of a shape in m², from its dimensions in metres.
export const shapeArea = (shape: AreaShape, dims: ShapeDimensions) => {
  const values = SHAPE_DIMENSIONS[shape].map((key) => dims[key]);
  if (!values.every(isPositive)) return refuse(ENTER_POSITIVE);
  const [a, b] = values as number[];
  if (shape === 'oval' && b > a) return refuse(msg('An oval is at least as long as it is wide: enter the longer side as the length.'));
  const area = {
    rectangle: () => a * b,
    circle: () => (Math.PI * a * a) / 4,
    triangle: () => (a * b) / 2,
    oval: () => (a - b) * b + (Math.PI * b * b) / 4,
  }[shape]();
  return { ok: true as const, area, formula: AREA_FORMULAS[shape] };
};

// Square metres in the units the results show.
export const areaIn = (m2: number) => ({
  ft2: m2 / M2_PER_FT2,
  yd2: m2 / (9 * M2_PER_FT2),
  m2,
  acres: m2 / M2_PER_FT2 / FT2_PER_ACRE,
  hectares: m2 / 10000,
});

// Cubic metres in the units the results show.
export const volumeIn = (m3: number) => ({
  ft3: m3 / M3_PER_FT3,
  yd3: m3 / M3_PER_YD3,
  m3,
  liters: m3 * 1000,
  gallons: m3 / M3_PER_GAL,
});

// A box or cylinder: its base times its height (a slab's thickness, a hole's or a bed's depth).
export const solidVolume = (shape: BaseShape, dims: ShapeDimensions & { height: number | null }) => {
  const base = shapeArea(shape, dims);
  if (!base.ok) return base;
  if (!isPositive(dims.height)) return refuse(ENTER_POSITIVE);
  return { ok: true as const, area: base.area, volume: base.area * dims.height, formula: VOLUME_FORMULAS[shape] };
};

// Concrete. Bag yields are those of QUIKRETE Concrete Mix (No. 1101) on its data sheet; every size
// works out to the same 133⅓ lb of dry mix per cubic foot of concrete.
export const CONCRETE_BAGS = [
  { lb: 80, kg: 36.2, ft3: 0.6, liters: 17 },
  { lb: 60, kg: 27.2, ft3: 0.45, liters: 12.7 },
  { lb: 40, kg: 18.1, ft3: 0.3, liters: 8.5 },
] as const;
export const DRY_MIX_LB_PER_FT3 = CONCRETE_BAGS[0].lb / CONCRETE_BAGS[0].ft3;
// NRMCA's CIP 8: order at least 4 to 10 percent more than the estimate.
export const CONCRETE_OVERAGE_RANGE = { min: 4, max: 10 } as const;

export const concrete = ({
  shape,
  depth,
  count = 1,
  overagePercent = 0,
  ...dims
}: ShapeDimensions & {
  shape: BaseShape;
  depth: number | null;
  count?: number | null;
  overagePercent?: number | null;
}) => {
  const solid = solidVolume(shape, { ...dims, height: depth });
  if (!solid.ok) return solid;
  if (!isPositive(count) || !Number.isInteger(count)) return refuse(msg('Enter how many as a whole number.'));
  if (!isNonNegative(overagePercent)) return refuse(msg('Enter the extra to order as a percentage, 0 or more.'));
  const volume = solid.volume * count;
  const order = volume * (1 + overagePercent / 100);
  const orderFt3 = order / M3_PER_FT3;
  return {
    ok: true as const,
    volume,
    order,
    dryMixLb: orderFt3 * DRY_MIX_LB_PER_FT3,
    bags: CONCRETE_BAGS.map((bag) => ({ ...bag, count: Math.ceil(orderFt3 / bag.ft3 - 1e-9) })),
    formula: solid.formula,
  };
};

// Gravel and other loose materials: volume × weight per cubic yard. The weights are Los Angeles
// County Public Works' table (the California Integrated Waste Management Board's factors).
export const GRAVEL_MATERIALS = (
  [
    { key: 'gravel', name: msg('Stone or gravel'), lbPerYd3: 2632.5 },
    { key: 'rock', name: msg('Rock, loose'), lbPerYd3: 2570 },
    { key: 'soil-dry', name: msg('Soil, dry'), lbPerYd3: 2025 },
    { key: 'soil-wet', name: msg('Soil, wet'), lbPerYd3: 2106 },
  ] as const
).map((material) => ({ ...material, kgPerM3: material.lbPerYd3 * FIELD_UNITS['lb/yd³'] }));
export type GravelMaterial = (typeof GRAVEL_MATERIALS)[number]['key'] | 'custom';

export const gravel = ({
  shape,
  depth,
  density,
  ...dims
}: ShapeDimensions & { shape: BaseShape; depth: number | null; density: number | null }) => {
  const solid = solidVolume(shape, { ...dims, height: depth });
  if (!solid.ok) return solid;
  if (!isPositive(density)) return refuse(msg('Enter the weight per cubic yard or cubic meter as a positive number.'));
  const mass = solid.volume * density;
  return {
    ok: true as const,
    area: solid.area,
    volume: solid.volume,
    shortTons: mass / KG_PER_LB / LB_PER_SHORT_TON,
    tonnes: mass / 1000,
    areaFormula: AREA_FORMULAS[shape],
    formula: 'V = A × h',
  };
};

// Paint for the walls of a rectangular room, and its ceiling if asked: area ÷ coverage per coat.
// Sherwin-Williams gives a gallon about 350 to 400 ft²; the calculator starts at 350.
export const PAINT_COVERAGE_FT2_PER_GAL = { min: 350, max: 400 } as const;

export const paint = ({
  length,
  width,
  height,
  includeCeiling,
  leaveOut = 0,
  coats,
  coverage,
}: {
  length: number | null;
  width: number | null;
  height: number | null;
  includeCeiling: boolean;
  leaveOut?: number | null;
  coats: number | null;
  // m² per litre.
  coverage: number | null;
}) => {
  if (!isPositive(length) || !isPositive(width) || !isPositive(height)) return refuse(ENTER_POSITIVE);
  if (!isNonNegative(leaveOut)) return refuse(msg('Enter the area to leave out as 0 or more.'));
  if (!isPositive(coats) || !Number.isInteger(coats)) return refuse(msg('Enter the number of coats as a whole number.'));
  if (!isPositive(coverage)) return refuse(msg('Enter the coverage as a positive number.'));
  const walls = 2 * (length + width) * height;
  const ceiling = includeCeiling ? length * width : 0;
  const area = walls + ceiling - leaveOut;
  if (area <= 0) return refuse(msg('The area to leave out is as large as the surface.'));
  const liters = (area * coats) / coverage;
  const gallons = liters / L_PER_GAL;
  const quarts = Math.ceil(gallons * QUARTS_PER_GAL - 1e-9);
  return {
    ok: true as const,
    walls,
    ceiling,
    area,
    liters,
    gallons,
    // Rounded up to whole quarts: 2 gal and 1 qt.
    buy: { gallons: Math.floor(quarts / QUARTS_PER_GAL), quarts: quarts % QUARTS_PER_GAL },
    formula: includeCeiling ? 'A = 2 × (L + W) × H + L × W − O' : 'A = 2 × (L + W) × H − O',
  };
};

// Pool volume: surface area × average depth. A floor sloping evenly from the shallow end to the
// deep end has the average of the two; with no deep end given, the depth is the same throughout.
export type PoolShape = (typeof POOL_SHAPES)[number]['key'];

export const poolVolume = ({
  shape,
  shallow,
  deep,
  ...dims
}: ShapeDimensions & { shape: PoolShape; shallow: number | null; deep?: number | null }) => {
  const surface = shapeArea(shape, dims);
  if (!surface.ok) return surface;
  if (!isPositive(shallow) || (deep !== null && deep !== undefined && !isPositive(deep))) return refuse(ENTER_POSITIVE);
  const averageDepth = isPositive(deep) ? (shallow + deep) / 2 : shallow;
  return {
    ok: true as const,
    area: surface.area,
    averageDepth,
    volume: surface.area * averageDepth,
    areaFormula: surface.formula,
    formula: isPositive(deep) ? 'V = A × (h₁ + h₂) ÷ 2' : 'V = A × h',
  };
};
