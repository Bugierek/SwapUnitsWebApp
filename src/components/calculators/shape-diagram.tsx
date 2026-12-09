import * as React from 'react';

import type { AreaShape, BaseShape } from '@/lib/calculators/measure';

// Drawings for the home and building calculators: the shape the visitor is measuring, in the
// proportions of what they typed and labelled with the formula's letters ("L = 12 ft"). A size
// that is missing or unreadable is drawn at a stand-in size and labelled with its letter alone.
// Very thin parts (a 4 in slab under a 10 ft square) are drawn thicker than to scale.

// `size` is in metres, null when the field is empty or unreadable (never zero or negative).
export type Dim = { symbol: string; size: number | null; text: string | null };

const label = (dim: Dim) => (dim.text ? `${dim.symbol} = ${dim.text}` : dim.symbol);

// Sizes relative to the largest, none under `min`; a missing one is drawn at 0.6 of the largest,
// so it doesn't turn a rectangle into a square.
function proportions(dims: Dim[], min = 0.12): number[] {
  const known = dims.flatMap((dim) => (dim.size === null ? [] : [dim.size]));
  const largest = known.length ? Math.max(...known) : 1;
  return dims.map((dim) => Math.max(dim.size === null ? 0.6 : dim.size / largest, min));
}

// The drawing is 400 wide with room for labels on each side; its height follows the shape (up to
// MAX_HEIGHT), so a flat slab doesn't sit in a tall empty frame.
const VIEW_WIDTH = 400;
const PAD = { left: 80, right: 80, top: 24, bottom: 28 };
const AREA_WIDTH = VIEW_WIDTH - PAD.left - PAD.right;
const MAX_HEIGHT = 160;

// The scale that fits a drawing `width` × `height` (in proportion units), its top-left corner
// (centred across) and the frame's height.
function fit(width: number, height: number) {
  const scale = Math.min(AREA_WIDTH / width, MAX_HEIGHT / height);
  return { scale, x: PAD.left + (AREA_WIDTH - width * scale) / 2, y: PAD.top, view: height * scale + PAD.top + PAD.bottom };
}

// Receding edges of the boxes: half length, at 30°.
const DEPTH_X = 0.5 * Math.cos(Math.PI / 6);
const DEPTH_Y = 0.5 * Math.sin(Math.PI / 6);

const SHAPE_CLASS = 'fill-primary/25 stroke-primary';
const SIDE_CLASS = 'fill-primary/40 stroke-primary';
const TOP_CLASS = 'fill-primary/15 stroke-primary';
const GUIDE_CLASS = 'stroke-muted-foreground';
const TEXT_CLASS = 'fill-foreground text-[13px]';

function Frame({ height, children }: { height: number; children: React.ReactNode }) {
  return (
    <div className="flex justify-center rounded-xl border border-border/60 bg-muted/30 px-2 py-2">
      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${Math.round(height)}`}
        className="h-auto w-full max-w-md"
        strokeWidth={1.5}
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {children}
      </svg>
    </div>
  );
}

function Label({ x, y, anchor = 'middle', children }: { x: number; y: number; anchor?: 'start' | 'middle' | 'end'; children: string }) {
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="middle" className={TEXT_CLASS}>
      {children}
    </text>
  );
}

const points = (list: Array<[number, number]>) => list.map(([x, y]) => `${x},${y}`).join(' ');

// The sizes a shape is drawn from, as measure.ts measures it: a circle by its diameter, the others
// by length and width (a triangle's base and height). Missing sizes for the shape draw nothing.
type ShapeDims = { length?: Dim; width?: Dim; diameter?: Dim };

// A shape seen from above.
export function PlanDiagram({ shape, length, width, diameter }: ShapeDims & { shape: AreaShape }) {
  if (shape === 'circle') {
    if (!diameter) return null;
    const { scale, x, y, view } = fit(1, 1);
    const r = scale / 2;
    const cx = x + r;
    const cy = y + r;
    return (
      <Frame height={view}>
        <circle cx={cx} cy={cy} r={r} className={SHAPE_CLASS} />
        <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} className={GUIDE_CLASS} strokeDasharray="4 3" />
        <Label x={cx} y={cy - 10}>{label(diameter)}</Label>
      </Frame>
    );
  }
  if (!length || !width) return null;
  const [l, wd] = proportions([length, width], shape === 'oval' ? 0.3 : 0.12);
  const { scale, x, y, view } = fit(l, wd);
  const w = l * scale;
  const h = wd * scale;
  if (shape === 'triangle') {
    // The apex over a point a third of the way along, so the height reads as its own line.
    const apexX = x + w / 3;
    return (
      <Frame height={view}>
        <polygon points={points([[x, y + h], [x + w, y + h], [apexX, y]])} className={SHAPE_CLASS} />
        <line x1={apexX} y1={y} x2={apexX} y2={y + h} className={GUIDE_CLASS} strokeDasharray="4 3" />
        <Label x={x + w / 2} y={y + h + 14}>{label(length)}</Label>
        {/* Low down, where the triangle is wide enough for the label. */}
        <Label x={apexX + 6} y={y + h * 0.72} anchor="start">{label(width)}</Label>
      </Frame>
    );
  }
  return (
    <Frame height={view}>
      {/* An oval has straight sides and half-circle ends, as in measure.ts. */}
      <rect x={x} y={y} width={w} height={h} rx={shape === 'oval' ? Math.min(w, h) / 2 : 0} className={SHAPE_CLASS} />
      <Label x={x + w / 2} y={y + h + 14}>{label(length)}</Label>
      <Label x={x + w + 6} y={y + h / 2} anchor="start">{label(width)}</Label>
    </Frame>
  );
}

function Count({ x, y, count }: { x: number; y: number; count?: number | null }) {
  if (!count || count <= 1 || !Number.isInteger(count)) return null;
  return <Label x={x} y={y} anchor="start">{`× ${count}`}</Label>;
}

// The front face's corner and size and the receding edge's run, for what is drawn on a box.
type BoxFace = { x: number; y: number; width: number; height: number; dx: number; dy: number };

// A box: length along the front, width going back, height up. `extra` draws on top of it.
function Box({
  length,
  width,
  height,
  min,
  topClass = TOP_CLASS,
  topDash,
  extra,
}: {
  length: Dim;
  width: Dim;
  height: Dim;
  min?: number;
  topClass?: string;
  topDash?: string;
  extra?: (face: BoxFace) => React.ReactNode;
}) {
  const [l, wd, hh] = proportions([length, width, height], min);
  const { scale, x, y: top, view } = fit(l + wd * DEPTH_X, hh + wd * DEPTH_Y);
  const L = l * scale;
  const H = hh * scale;
  const dx = wd * DEPTH_X * scale;
  const dy = wd * DEPTH_Y * scale;
  const y = top + dy;
  return (
    <Frame height={view}>
      <polygon points={points([[x, y], [x + dx, y - dy], [x + L + dx, y - dy], [x + L, y]])} className={topClass} strokeDasharray={topDash} />
      <polygon points={points([[x + L, y], [x + L + dx, y - dy], [x + L + dx, y - dy + H], [x + L, y + H]])} className={SIDE_CLASS} />
      <rect x={x} y={y} width={L} height={H} className={SHAPE_CLASS} />
      <Label x={x + L / 2} y={y + H + 14}>{label(length)}</Label>
      <Label x={x - 6} y={y + H / 2} anchor="end">{label(height)}</Label>
      <Label x={x + L + dx / 2 + 6} y={y + H - dy / 2 + 8} anchor="start">{label(width)}</Label>
      {extra?.({ x, y, width: L, height: H, dx, dy })}
    </Frame>
  );
}

// A box or an upright cylinder, with "× n" when there are several.
export function SolidDiagram({ shape, length, width, diameter, height, count }: ShapeDims & { shape: BaseShape; height: Dim; count?: number | null }) {
  if (shape === 'rectangle') {
    if (!length || !width) return null;
    return (
      <Box
        length={length}
        width={width}
        height={height}
        extra={(face) => <Count x={face.x + face.width + face.dx + 8} y={face.y - face.dy + 4} count={count} />}
      />
    );
  }
  if (!diameter) return null;
  const [d, hh] = proportions([diameter, height]);
  // The ellipses are 0.35 as tall as wide.
  const { scale, x, y, view } = fit(d, hh + 0.35 * d);
  const rx = (d * scale) / 2;
  const ry = 0.35 * rx;
  const cx = x + rx;
  const top = y + ry;
  const bottom = top + hh * scale;
  return (
    <Frame height={view}>
      <path d={`M ${cx - rx} ${top} L ${cx - rx} ${bottom} A ${rx} ${ry} 0 0 0 ${cx + rx} ${bottom} L ${cx + rx} ${top}`} className={SIDE_CLASS} />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} className={TOP_CLASS} />
      <line x1={cx - rx} y1={top} x2={cx + rx} y2={top} className={GUIDE_CLASS} strokeDasharray="4 3" />
      <Label x={cx} y={y - 9}>{label(diameter)}</Label>
      <Label x={cx - rx - 6} y={(top + bottom) / 2} anchor="end">{label(height)}</Label>
      <Count x={cx + rx + 8} y={(top + bottom) / 2} count={count} />
    </Frame>
  );
}

// A room: the walls shaded, the ceiling shaded when it's painted too (dashed when not), and a door
// on the front wall when doors and windows are left out.
export function RoomDiagram({ length, width, height, ceiling, door }: { length: Dim; width: Dim; height: Dim; ceiling: boolean; door: boolean }) {
  return (
    <Box
      length={length}
      width={width}
      height={height}
      min={0.2}
      topClass={ceiling ? SIDE_CLASS : 'fill-none stroke-primary'}
      topDash={ceiling ? undefined : '4 3'}
      extra={(face) =>
        door && (
          <rect
            x={face.x + face.width * 0.2}
            y={face.y + face.height * 0.25}
            width={Math.min(face.width * 0.18, face.height * 0.4)}
            height={face.height * 0.75}
            className="fill-card stroke-primary"
          />
        )
      }
    />
  );
}

// A pool cut lengthwise: the water from the shallow end (left) to the deep end (right). Without
// a deep-end depth the bottom is flat and only `shallow` is labelled.
export function PoolSectionDiagram({ length, shallow, deep }: { length: Dim; shallow: Dim; deep: Dim | null }) {
  const [l, h1, h2] = proportions([length, shallow, deep ?? shallow]);
  const depth = Math.max(h1, h2);
  const { scale, x, y, view } = fit(l, depth);
  const L = l * scale;
  const left = h1 * scale;
  const right = h2 * scale;
  return (
    <Frame height={view}>
      <polygon points={points([[x, y], [x + L, y], [x + L, y + right], [x, y + left]])} className={SHAPE_CLASS} />
      <line x1={x - 4} y1={y} x2={x + L + 4} y2={y} className="stroke-primary" strokeWidth={2.5} />
      <Label x={x + L / 2} y={y - 11}>{label(length)}</Label>
      <Label x={x - 6} y={y + left / 2} anchor="end">{label(shallow)}</Label>
      {deep && <Label x={x + L + 6} y={y + right / 2} anchor="start">{label(deep)}</Label>}
    </Frame>
  );
}
