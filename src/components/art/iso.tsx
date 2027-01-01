import { ReactNode, useId } from 'react';

/**
 * Drawing kit for the part illustrations. Everything is placed in 3D, projected at one angle and
 * lit from the upper left, so a switch, a plate and a keycap all look like they share a table.
 */

const CX = 0.866;
const CZ = 0.46;
const CY = 0.92;

export type Pt = [number, number];

export function project(x: number, y: number, z: number): Pt {
  return [(x - z) * CX, (x + z) * CZ - y * CY];
}

/** SVG transform that lays flat x/z artwork onto a horizontal surface at height y. */
export const onPlane = (y: number) => `matrix(${CX} ${CZ} ${-CX} ${CZ} 0 ${-y * CY})`;

export const toPath = (pts: Pt[]) =>
  `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;

function parse(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Blend toward white (positive) or black (negative). */
export function tone(hex: string, amount: number): string {
  const target = amount > 0 ? 255 : 0;
  const k = Math.abs(amount);
  const mixed = parse(hex).map((v) => Math.round(v + (target - v) * k));
  return `rgb(${mixed.join(' ')})`;
}

function luminance(hex: string): number {
  const [r, g, b] = parse(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function ring(w: number, d: number, r: number, y: number, x = 0, z = 0): Pt[] {
  const pts: Pt[] = [];
  const hw = w / 2;
  const hd = d / 2;
  const rr = Math.min(r, hw, hd);
  const corners: Array<[number, number, number]> = [
    [hw - rr, hd - rr, 0],
    [-hw + rr, hd - rr, 1],
    [-hw + rr, -hd + rr, 2],
    [hw - rr, -hd + rr, 3],
  ];
  for (const [cx, cz, q] of corners) {
    for (let i = 0; i <= 6; i++) {
      const a = ((q + i / 6) * Math.PI) / 2;
      pts.push(project(x + cx + Math.cos(a) * rr, y, z + cz + Math.sin(a) * rr));
    }
  }
  return pts;
}

function hull(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Pt[]) => {
    const out: Pt[] = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half(p.reverse())];
}

export interface BlockProps {
  w: number;
  d: number;
  /** Bottom and top heights. */
  y0: number;
  y1: number;
  color: string;
  r?: number;
  /** Top size, when the walls slope. */
  w1?: number;
  d1?: number;
  x?: number;
  z?: number;
  opacity?: number;
  /** Brightness of the lit edge: higher for metal and gloss. */
  shine?: number;
}

/** A solid with rounded corners. Its walls are one smooth shape, shaded as they turn from the light. */
export function Block({ w, d, y0, y1, color, r = 1.5, w1 = w, d1 = d, x = 0, z = 0, opacity = 1, shine = 0.5 }: BlockProps) {
  const id = useId();
  const top = ring(w1, d1, r, y1, x, z);
  const body = hull([...ring(w, d, r, y0, x, z), ...top]);
  const turn = (w / (w + d)) * 100;
  const dark = luminance(color) < 0.3;
  const lift = dark ? 0.1 : 0;
  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`${id}s`}>
          <stop offset="0" stopColor={tone(color, lift - 0.14)} />
          <stop offset={`${turn - 9}%`} stopColor={tone(color, lift - 0.05)} />
          <stop offset={`${turn}%`} stopColor={tone(color, lift + 0.05)} />
          <stop offset={`${turn + 9}%`} stopColor={tone(color, -0.24)} />
          <stop offset="1" stopColor={tone(color, -0.36)} />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor={tone(color, dark ? 0.24 : 0.34)} />
          <stop offset="1" stopColor={tone(color, dark ? 0.1 : 0.06)} />
        </linearGradient>
      </defs>
      <path d={toPath(body)} fill={`url(#${id}s)`} />
      <path d={toPath(top)} fill={`url(#${id}t)`} stroke="#fff" strokeOpacity={shine * (dark ? 0.55 : 1)} strokeWidth="0.35" />
    </g>
  );
}

export type Pt3 = [number, number, number];

/** One flat face in space, shaded by which way it points. Used for cut and sloped moulded walls. */
export function Facet({ pts, color, edge = 0, shade = 0 }: { pts: Pt3[]; color: string; edge?: number; shade?: number }) {
  const [a, b, c] = pts;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  // Only faces turned toward the viewer are ever drawn, so flip the normal to match.
  const flip = n[0] + n[1] + n[2] < 0 ? -1 : 1;
  n = n.map((k) => (k / len) * flip);
  const dark = luminance(color) < 0.3;
  const light = n[1] * (dark ? 0.2 : 0.26) - n[2] * (dark ? -0.04 : 0.06) - n[0] * (dark ? 0.16 : 0.28) + shade;
  const fill = tone(color, Math.max(-0.85, Math.min(0.85, light)));
  const d = toPath(pts.map((q) => project(q[0], q[1], q[2])));
  return (
    <>
      <path d={d} fill={fill} stroke={fill} strokeWidth="0.28" strokeLinejoin="round" />
      {edge > 0 && <path d={d} stroke="#fff" strokeOpacity={edge} strokeWidth="0.22" strokeLinejoin="round" />}
    </>
  );
}

/** An upright extrusion of any outline, drawn face by face. Used for cross stems. */
export function Prism({ outline, y0, y1, color }: { outline: Pt[]; y0: number; y1: number; color: string }) {
  const faces = outline
    .map((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const nx = b[1] - a[1];
      const nz = a[0] - b[0];
      return { a, b, nx, nz, depth: a[0] + a[1] + b[0] + b[1] };
    })
    .filter((f) => f.nx + f.nz > 1e-6)
    .sort((p, q) => p.depth - q.depth);
  const dark = luminance(color) < 0.3;
  return (
    <g>
      {faces.map(({ a, b, nx }, i) => (
        <path
          key={i}
          d={toPath([project(a[0], y0, a[1]), project(b[0], y0, b[1]), project(b[0], y1, b[1]), project(a[0], y1, a[1])])}
          fill={tone(color, nx > 0 ? (dark ? -0.1 : -0.3) : dark ? 0.1 : -0.1)}
        />
      ))}
      <path
        d={toPath(outline.map(([x, z]) => project(x, y1, z)))}
        fill={tone(color, dark ? 0.3 : 0.34)}
        stroke="#fff"
        strokeOpacity={dark ? 0.3 : 0.6}
        strokeWidth="0.25"
      />
    </g>
  );
}

/** Soft contact shadow under a part. */
export function Shadow({ w, d, r = 3, y = 0 }: { w: number; d: number; r?: number; y?: number }) {
  const id = useId();
  return (
    <g>
      <filter id={id} x="-30%" y="-50%" width="160%" height="200%">
        <feGaussianBlur stdDeviation={Math.min(w, d) * 0.05} />
      </filter>
      <path d={toPath(ring(w, d, r, y))} fill="#000" opacity="0.2" filter={`url(#${id})`} />
    </g>
  );
}

export function Art({
  box,
  size,
  children,
  className,
}: {
  /** viewBox as [x, y, width, height]. */
  box: [number, number, number, number];
  size: number | string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg viewBox={box.join(' ')} width={size} className={`block shrink-0 ${className ?? ''}`} fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}
