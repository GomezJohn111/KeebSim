import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KeycapProfile, LayoutSection } from '../types/keyboard';

export const UNIT = 1.0; // 1U spacing in scene units
export const KEY_GAP = 0.08; // gap between adjacent keycaps

const geomCache = new Map<string, THREE.BufferGeometry>();

interface KeycapSpec {
  h: number;
  taper: number;
  tilt: number[];
  bonus: number[];
  dish: number;
  spherical: boolean;
  cornerTop: number;
  edge: number;
  /** Outward belly of the side walls, strongest on tall spherical caps. */
  belly: number;
  /** Space around the cap, across and front to back, when it isn't the usual gap. */
  gap?: [number, number];
}

const FLAT = [0, 0, 0, 0, 0];

export const KEYCAP_SPECS: Record<KeycapProfile, KeycapSpec> = {
  cherry: { h: 0.42, taper: 0.7, tilt: [-0.1, -0.055, 0.015, 0.1, 0.06], bonus: [0.09, 0.04, 0, 0.01, 0.02], dish: 0.042, spherical: false, cornerTop: 0.1, edge: 0.026, belly: 0.01 },
  oem: { h: 0.51, taper: 0.7, tilt: [-0.11, -0.055, 0.015, 0.11, 0.07], bonus: [0.11, 0.05, 0, 0.01, 0.03], dish: 0.044, spherical: false, cornerTop: 0.1, edge: 0.028, belly: 0.012 },
  osa: { h: 0.505, taper: 0.69, tilt: [-0.11, -0.055, 0.01, 0.1, 0.06], bonus: [0.1, 0.045, 0, 0.01, 0.03], dish: 0.065, spherical: true, cornerTop: 0.18, edge: 0.04, belly: 0.018 },
  asa: { h: 0.62, taper: 0.71, tilt: [-0.14, -0.065, 0, 0.11, 0.05], bonus: [0.13, 0.06, 0, 0.02, 0.04], dish: 0.056, spherical: true, cornerTop: 0.15, edge: 0.045, belly: 0.022 },
  mda: { h: 0.46, taper: 0.75, tilt: [-0.07, -0.03, 0, 0.05, 0.02], bonus: [0.07, 0.03, 0, -0.01, -0.02], dish: 0.07, spherical: true, cornerTop: 0.19, edge: 0.032, belly: 0.018 },
  sal: { h: 0.56, taper: 0.7, tilt: [-0.12, -0.06, 0, 0.11, 0.05], bonus: [0.11, 0.05, 0, 0.01, 0.03], dish: 0.07, spherical: true, cornerTop: 0.2, edge: 0.048, belly: 0.024 },
  mao: { h: 0.585, taper: 0.73, tilt: [-0.1, -0.05, 0, 0.08, 0.04], bonus: [0.08, 0.035, 0, 0.01, 0.025], dish: 0.05, spherical: true, cornerTop: 0.27, edge: 0.065, belly: 0.04 },
  sa: { h: 0.68, taper: 0.66, tilt: [-0.13, -0.06, 0, 0.1, 0.03], bonus: [0.14, 0.07, 0, 0.03, 0.05], dish: 0.075, spherical: true, cornerTop: 0.16, edge: 0.04, belly: 0.035 },
  mt3: { h: 0.62, taper: 0.72, tilt: [-0.19, -0.08, 0.01, 0.13, 0.05], bonus: [0.13, 0.06, 0, 0.03, 0.05], dish: 0.1, spherical: true, cornerTop: 0.11, edge: 0.016, belly: 0.012 },
  kat: { h: 0.58, taper: 0.68, tilt: [-0.12, -0.05, 0, 0.09, 0.04], bonus: [0.12, 0.05, 0, 0.02, 0.04], dish: 0.06, spherical: true, cornerTop: 0.2, edge: 0.055, belly: 0.03 },
  moa: { h: 0.49, taper: 0.72, tilt: FLAT, bonus: FLAT, dish: 0.07, spherical: true, cornerTop: 0.23, edge: 0.055, belly: 0.034 },
  dsa: { h: 0.388, taper: 0.68, tilt: FLAT, bonus: FLAT, dish: 0.05, spherical: true, cornerTop: 0.13, edge: 0.026, belly: 0.01 },
  xda: { h: 0.45, taper: 0.8, tilt: FLAT, bonus: FLAT, dish: 0.036, spherical: true, cornerTop: 0.17, edge: 0.03, belly: 0.014 },
  'low-profile': { h: 0.23, taper: 0.85, tilt: FLAT, bonus: FLAT, dish: 0.024, spherical: true, cornerTop: 0.13, edge: 0.024, belly: 0.004 },
  ldsa: { h: 0.2, taper: 0.8, tilt: FLAT, bonus: FLAT, dish: 0.044, spherical: true, cornerTop: 0.16, edge: 0.022, belly: 0.004 },
  // 17.5 x 16.5 mm, so the gaps between rows are wider than between columns.
  mbk: { h: 0.222, taper: 0.84, tilt: FLAT, bonus: FLAT, dish: 0.034, spherical: false, cornerTop: 0.1, edge: 0.016, belly: 0.002, gap: [0.085, 0.135] },
};

interface Ring {
  /** Half extents and corner radius of a rounded rectangle, at height y. */
  hw: number;
  hd: number;
  r: number;
  y: number;
  z?: number;
}

/** Outline of a rounded rectangle, with enough points along the straights to follow a curved top. */
function outline(ring: Ring, along: number, across: number): Array<[number, number]> {
  const { hw, hd } = ring;
  const r = Math.min(ring.r, hw, hd);
  const pts: Array<[number, number]> = [];
  const CORNER = 5;
  const corners: Array<[number, number, number]> = [
    [hw - r, hd - r, 0],
    [-hw + r, hd - r, Math.PI / 2],
    [-hw + r, -hd + r, Math.PI],
    [hw - r, -hd + r, Math.PI * 1.5],
  ];
  corners.forEach(([cx, cz, start], ci) => {
    for (let i = 0; i <= CORNER; i++) {
      const a = start + (i / CORNER) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
    const [nx, nz, nextStart] = corners[(ci + 1) % 4];
    const from = pts[pts.length - 1];
    const to = [nx + Math.cos(nextStart) * r, nz + Math.sin(nextStart) * r];
    const n = ci % 2 === 0 ? along : across;
    for (let i = 1; i < n; i++) {
      pts.push([from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n]);
    }
  });
  return pts;
}

/**
 * Skins a stack of rounded rectangles, bottom to top, and closes the last one.
 * `height` can bend each ring vertically (used for dished and tilted tops).
 */
export function loft(
  rings: Ring[],
  { along = 2, across = 2, height }: { along?: number; across?: number; height?: (x: number, z: number, ring: number, y: number) => number } = {}
): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  let n = 0;
  rings.forEach((ring, ri) => {
    const pts = outline(ring, along, across);
    n = pts.length;
    for (const [x, z] of pts) {
      const zz = z + (ring.z ?? 0);
      pos.push(x, height ? height(x, zz, ri, ring.y) : ring.y, zz);
    }
    if (ri === 0) return;
    const a = (ri - 1) * n;
    const b = ri * n;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      idx.push(a + i, b + i, a + j, a + j, b + i, b + j);
    }
  });
  const last = (rings.length - 1) * n;
  const top = rings[rings.length - 1];
  const c = pos.length / 3;
  pos.push(0, height ? height(0, top.z ?? 0, rings.length - 1, top.y) : top.y, top.z ?? 0);
  for (let i = 0; i < n; i++) idx.push(last + i, c, last + ((i + 1) % n));

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * A sculpted keycap: tapered walls, a rolled edge and a dished top (convex on spacebars),
 * all in one mesh. UV 0..1 spans exactly the top face so legends sit on the real surface;
 * uv1 is in world units for surface grain.
 */
export function getKeycapBodyGeometry(
  profile: KeycapProfile,
  widthU: number,
  heightU: number,
  row: number,
  isSpacebar = false
): THREE.BufferGeometry {
  const key = `kcb_${profile}_${widthU}_${heightU}_${row}_${isSpacebar ? 'sp' : 'st'}`;
  const cached = geomCache.get(key);
  if (cached) return cached;

  const spec = KEYCAP_SPECS[profile];
  const r = Math.min(4, Math.max(0, row));
  const finalH = spec.h + spec.bonus[r];
  const tilt = spec.tilt[r];

  const [gapX, gapZ] = spec.gap ?? [KEY_GAP, KEY_GAP];
  const baseHW = (widthU * UNIT - gapX) / 2;
  const baseHD = (heightU * UNIT - gapZ) / 2;
  const inset = ((1 - spec.taper) * (UNIT - KEY_GAP)) / 2;
  const topHW = baseHW - inset;
  const topHD = baseHD - inset;
  // The front wall is shallower than the back, as on real sculpted caps.
  const shift = profile === 'cherry' || profile === 'oem' || profile === 'osa' ? -0.028 : 0;

  const surface = (x: number, z: number) => {
    const nx = x / topHW;
    const nz = (z - shift) / topHD;
    let y = finalH + nz * tilt * 0.62;
    if (isSpacebar) y += 0.05 * (1 - nz * nz) - 0.012;
    else if (spec.spherical) y -= spec.dish * Math.max(0, 1 - (nx * nx + nz * nz) * 0.5);
    else y -= spec.dish * Math.max(0, 1 - nx * nx);
    return y;
  };

  const rings: Ring[] = [];
  const WALL = 6;
  for (let i = 0; i <= WALL; i++) {
    const t = i / WALL;
    const bulge = Math.sin(t * Math.PI) * spec.belly;
    rings.push({
      hw: baseHW + (topHW + spec.edge * 0.5 - baseHW) * t + bulge,
      hd: baseHD + (topHD + spec.edge * 0.5 - baseHD) * t + bulge,
      r: 0.055 + (spec.cornerTop - 0.055) * t,
      y: t,
      z: shift * t,
    });
  }
  const ROLL = 4;
  for (let i = 1; i <= ROLL; i++) {
    const a = (i / ROLL) * (Math.PI / 2);
    const back = spec.edge * (1 - Math.cos(a)) * 1.2;
    rings.push({ hw: topHW + spec.edge * 0.5 - back, hd: topHD + spec.edge * 0.5 - back, r: spec.cornerTop, y: 1 + i, z: shift });
  }
  const FACE = 6;
  const faceHW = topHW - spec.edge * 0.7;
  const faceHD = topHD - spec.edge * 0.7;
  for (let i = 1; i <= FACE; i++) {
    const k = 1 - (i / (FACE + 1)) * 0.98;
    rings.push({ hw: faceHW * k, hd: faceHD * k, r: spec.cornerTop * k, y: 99, z: shift });
  }

  const g = loft(rings, {
    along: Math.min(20, Math.ceil(widthU * 6)),
    across: Math.min(12, Math.ceil(heightU * 6)),
    height: (x, z, _ring, code) => {
      const top = surface(THREE.MathUtils.clamp(x, -topHW, topHW), THREE.MathUtils.clamp(z, shift - topHD, shift + topHD));
      if (code <= 1) return (top - spec.edge) * code;
      if (code < 99) return top - spec.edge * (1 - Math.sin(((code - 1) / ROLL) * (Math.PI / 2)));
      return top;
    },
  });

  const pos = g.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  const uv1 = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv[i * 2] = x / (topHW * 2) + 0.5;
    uv[i * 2 + 1] = 0.5 - (z - shift) / (topHD * 2);
    uv1[i * 2] = x + pos.getY(i) * 0.7;
    uv1[i * 2 + 1] = z + pos.getY(i) * 0.7;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));

  g.userData.topHeight = finalH;
  g.userData.topAspect = topHW / topHD;
  g.userData.surface = surface;
  g.userData.topHalfWidth = topHW;
  // A point on the front wall, t running from the foot (0) to the lip (1). Used for side-printed legends.
  g.userData.front = (x: number, t: number): [number, number, number] => {
    const z = baseHD + (topHD + spec.edge * 0.5 - baseHD) * t + Math.sin(t * Math.PI) * spec.belly + shift * t;
    const top = surface(THREE.MathUtils.clamp(x, -topHW, topHW), shift + topHD);
    return [x, (top - spec.edge) * t, z];
  };
  // Walls and top are separate groups, so a pudding cap can give them different plastics.
  const perRing = g.index!.count / ((rings.length - 1) * 6 + 3);
  const wallCount = WALL * perRing * 6;
  g.addGroup(0, wallCount, 0);
  g.addGroup(wallCount, g.index!.count - wallCount, 1);
  geomCache.set(key, g);
  return g;
}

/** MX-style upper housing: a stepped skirt, sloped walls and an open stem well. */
export function getSwitchTopHousingGeometry(): THREE.BufferGeometry {
  return cachedGeometry('sw_top', () => {
    const flange = loft([
      { hw: 0.288, hd: 0.288, r: 0.03, y: -0.085 },
      { hw: 0.29, hd: 0.29, r: 0.035, y: -0.03 },
      { hw: 0.282, hd: 0.282, r: 0.035, y: -0.018 },
    ]);
    // The tower stops short of the front, leaving the light well between its two corner buttresses.
    const tower = loft([
      { hw: 0.262, hd: 0.212, r: 0.02, y: -0.03, z: -0.058 },
      { hw: 0.214, hd: 0.19, r: 0.022, y: 0.076, z: -0.034 },
      { hw: 0.204, hd: 0.181, r: 0.02, y: 0.086, z: -0.034 },
      { hw: 0.142, hd: 0.118, r: 0.016, y: 0.086 },
      { hw: 0.138, hd: 0.114, r: 0.014, y: 0.0 },
    ]);
    const buttress = (side: 1 | -1) => {
      const g = new THREE.BufferGeometry();
      const ring = (x: number, lean: number) =>
        [[x + lean, -0.02, 0.27], [x, 0.082, 0.145], [x + lean, -0.02, 0.145]] as const;
      const outer = ring(side * 0.208, side * 0.05);
      const inner = ring(side * 0.172, side * 0.03);
      const quad = (p: readonly number[], q: readonly number[], r: readonly number[], t: readonly number[]) => [p, q, r, p, r, t];
      let tris = [
        outer[0], outer[2], outer[1],
        inner[0], inner[1], inner[2],
        ...quad(outer[0], outer[1], inner[1], inner[0]),
      ];
      if (side < 0) tris = tris.map((_, i) => tris[i - (i % 3) + (2 - (i % 3))]);
      g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
      g.computeVertexNormals();
      return g;
    };
    return mergeGeometries([flange.toNonIndexed(), tower.toNonIndexed(), buttress(1), buttress(-1)]);
  });
}

/** Lower housing with the lip that rests on the plate. */
export function getSwitchBottomHousingGeometry(): THREE.BufferGeometry {
  return cachedGeometry('sw_bottom', () =>
    loft([
      { hw: 0.25, hd: 0.25, r: 0.03, y: -0.08 },
      { hw: 0.272, hd: 0.272, r: 0.03, y: 0.02 },
      { hw: 0.276, hd: 0.276, r: 0.03, y: 0.03 },
      { hw: 0.302, hd: 0.302, r: 0.03, y: 0.034 },
      { hw: 0.304, hd: 0.304, r: 0.03, y: 0.062 },
      { hw: 0.298, hd: 0.298, r: 0.03, y: 0.07 },
      { hw: 0.28, hd: 0.28, r: 0.03, y: 0.072 },
    ])
  );
}

/**
 * How the top of the stem is built:
 * `mx` a bare cross on a slab, `box` a full square dust wall, `walled` a wall at each corner,
 * `round` a circular dust wall, `choc` a flat slab with two slots for the keycap's legs.
 */
export type StemShape = 'mx' | 'box' | 'walled' | 'round' | 'choc';

export function getStemShape(switchId: string, walled = false): StemShape {
  if (switchId.startsWith('box-')) return 'box';
  if (switchId.startsWith('choc-')) return 'choc';
  if (switchId.startsWith('gateron-lp-')) return 'round';
  if (walled || switchId.startsWith('lichicx-')) return 'walled';
  return 'mx';
}

export function getStemGeometry(shape: StemShape): THREE.BufferGeometry {
  return cachedGeometry(`sw_stem_${shape}`, () => {
    const block = (w: number, d: number, y0: number, y1: number, x = 0, z = 0, r = 0.006) => {
      const g = loft([
        { hw: w, hd: d, r, y: y0 },
        { hw: w, hd: d, r, y: y1 - 0.006 },
        { hw: w - 0.006, hd: d - 0.006, r: Math.max(0.002, r - 0.004), y: y1 },
      ]);
      g.translate(x, 0, z);
      return g;
    };
    if (shape === 'choc') {
      // Three bars with the slots left open between them, tied together front and back.
      const parts = [
        block(0.19, 0.084, -0.12, 0.0, 0, 0, 0.014),
        block(0.086, 0.084, -0.02, 0.06),
        block(0.03, 0.084, -0.02, 0.06, 0.16),
        block(0.03, 0.084, -0.02, 0.06, -0.16),
      ];
      for (const x of [-0.108, 0.108]) for (const z of [-0.07, 0.07]) parts.push(block(0.024, 0.014, -0.02, 0.06, x, z));
      return mergeGeometries(parts.map((p) => p.toNonIndexed()));
    }
    const parts = [
      block(0.134, 0.108, -0.12, -0.036, 0, 0, 0.012),
      block(0.021, 0.079, -0.05, 0.095),
      block(0.079, 0.025, -0.05, 0.095),
    ];
    if (shape === 'box') {
      parts.push(block(0.126, 0.014, -0.05, 0.092, 0, 0.112), block(0.126, 0.014, -0.05, 0.092, 0, -0.112));
      parts.push(block(0.014, 0.112, -0.05, 0.092, 0.112), block(0.014, 0.112, -0.05, 0.092, -0.112));
    } else if (shape === 'walled') {
      for (const sz of [-1, 1]) {
        parts.push(block(0.126, 0.012, -0.05, 0.092, 0, sz * 0.112));
        for (const sx of [-1, 1]) parts.push(block(0.012, 0.036, -0.05, 0.092, sx * 0.114, sz * 0.08));
      }
    } else if (shape === 'round') {
      const wall = new THREE.LatheGeometry(
        [[0.1, -0.05], [0.1, 0.088], [0.122, 0.088], [0.122, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(),
        36
      );
      wall.deleteAttribute('uv');
      parts.push(wall);
    }
    return mergeGeometries(parts.map((p) => p.toNonIndexed()));
  });
}

/** Round dial with fine straight knurling and a polished chamfer. */
export function getKnobGeometry(): THREE.BufferGeometry {
  return cachedGeometry('knob', () => {
    const TEETH = 54;
    const shape = new THREE.Shape();
    for (let i = 0; i <= TEETH * 2; i++) {
      const a = (i / (TEETH * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.372 : 0.358;
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.38, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.022, bevelOffset: -0.022, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    return toCreasedNormals(g, 0.35);
  });
}

function cachedGeometry(key: string, build: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = geomCache.get(key);
  if (!g) {
    g = build();
    geomCache.set(key, g);
  }
  return g;
}

export function getRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw * 0.4, hh * 0.4);
  s.moveTo(-hw + rad, -hh);
  s.lineTo(hw - rad, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  s.lineTo(hw, hh - rad);
  s.quadraticCurveTo(hw, hh, hw - rad, hh);
  s.lineTo(-hw + rad, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  s.lineTo(-hw, -hh + rad);
  s.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  return s;
}

export function getCaseFrameGeometry(
  outerW: number,
  outerD: number,
  innerW: number,
  innerD: number,
  height: number,
  radius = 0.28
): THREE.BufferGeometry {
  const key = `frame_${outerW.toFixed(2)}_${outerD.toFixed(2)}_${innerW.toFixed(2)}_${innerD.toFixed(2)}_${height.toFixed(2)}`;
  const cached = geomCache.get(key);
  if (cached) return cached;

  const shape = getRoundedRectShape(outerW, outerD, radius);
  const hole = new THREE.Path();
  const hw = innerW / 2;
  const hh = innerD / 2;
  const hr = 0.1;
  hole.moveTo(-hw + hr, -hh);
  hole.lineTo(hw - hr, -hh);
  hole.quadraticCurveTo(hw, -hh, hw, -hh + hr);
  hole.lineTo(hw, hh - hr);
  hole.quadraticCurveTo(hw, hh, hw - hr, hh);
  hole.lineTo(-hw + hr, hh);
  hole.quadraticCurveTo(-hw, hh, -hw, hh - hr);
  hole.lineTo(-hw, -hh + hr);
  hole.quadraticCurveTo(-hw, -hh, -hw + hr, -hh);
  shape.holes.push(hole);

  const extruded = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.048,
    bevelSize: 0.042,
    bevelSegments: 5,
    curveSegments: 16,
  });
  extruded.rotateX(Math.PI / 2);
  const g = toCreasedNormals(extruded, 0.6);
  geomCache.set(key, g);
  return g;
}

export function getRoundedSlabGeometry(
  w: number,
  d: number,
  h: number,
  radius = 0.22
): THREE.BufferGeometry {
  const key = `slab_${w.toFixed(2)}_${d.toFixed(2)}_${h.toFixed(2)}_${radius.toFixed(2)}`;
  const cached = geomCache.get(key);
  if (cached) return cached;

  const shape = getRoundedRectShape(w, d, radius);
  const extruded = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: Math.min(0.032, h * 0.22),
    bevelSize: Math.min(0.032, h * 0.22),
    bevelSegments: 2,
    curveSegments: 8,
  });
  extruded.rotateX(Math.PI / 2);
  const g = toCreasedNormals(extruded, 0.6);
  geomCache.set(key, g);
  return g;
}

/**
 * Builds a closed THREE.Shape with quadratic corner rounding around arbitrary vertices.
 */
function buildRoundedPolygonPoints(pts: Array<[number, number]>, radius: number, target: THREE.Shape | THREE.Path) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y) || 1;

    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const l2 = Math.hypot(v2x, v2y) || 1;

    const r = Math.min(radius, l1 * 0.28, l2 * 0.28);
    const p1x = curr[0] + (v1x / l1) * r;
    const p1y = curr[1] + (v1y / l1) * r;
    const p2x = curr[0] + (v2x / l2) * r;
    const p2y = curr[1] + (v2y / l2) * r;

    if (i === 0) target.moveTo(p1x, p1y);
    else target.lineTo(p1x, p1y);
    target.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  target.closePath();
}

export function getRoundedPolygonShape(pts: Array<[number, number]>, radius = 0.28): THREE.Shape {
  const s = new THREE.Shape();
  buildRoundedPolygonPoints(pts, radius, s);
  return s;
}

type Outline = Array<[number, number]>;

/** One-piece Alice case: the back edge dips in the middle and the front edge comes to a shallow point. */
export const ALICE_OUTLINE: Outline = [
  [-0.5, -1.88],
  [7.59, -3.22],
  [8.47, 1.72],
  [0.34, 3.17],
  [-1.57, 3.06],
  [-8.47, 1.83],
  [-7.59, -3.1],
];

/** Moves every edge of a clockwise outline outward by the same distance, keeping the corners sharp. */
export function offsetOutline(base: Outline, pad: number): Outline {
  if (Math.abs(pad) < 1e-4) return base;
  const n = base.length;
  const lines = base.map((p, i) => {
    const q = base[(i + 1) % n];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const len = Math.hypot(dx, dy) || 1;
    return { px: p[0] + (dy / len) * pad, py: p[1] - (dx / len) * pad, dx, dy };
  });
  return lines.map((l2, i): [number, number] => {
    const l1 = lines[(i - 1 + n) % n];
    const det = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(det) < 1e-6) return [l2.px, l2.py];
    const t = ((l2.px - l1.px) * l2.dy - (l2.py - l1.py) * l2.dx) / det;
    return [l1.px + l1.dx * t, l1.py + l1.dy * t];
  });
}

function extrudeFlat(shape: THREE.Shape, depth: number, bevelThickness: number, bevelSize: number, bevelSegments: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness, bevelSize, bevelSegments, curveSegments: 8 });
  g.rotateX(Math.PI / 2);
  return toCreasedNormals(g, 0.6);
}

function getOutlineFrameGeometry(base: Outline, outerPad: number, innerPad: number, height: number) {
  return cachedGeometry(`oframe_${base.join('_')}_${outerPad.toFixed(2)}_${innerPad.toFixed(2)}_${height.toFixed(2)}`, () => {
    const shape = getRoundedPolygonShape(offsetOutline(base, outerPad), 0.34);
    const hole = new THREE.Path();
    buildRoundedPolygonPoints(offsetOutline(base, innerPad), 0.14, hole);
    shape.holes.push(hole);
    return extrudeFlat(shape, height, 0.042, 0.036, 5);
  });
}

function getOutlineSlabGeometry(base: Outline, pad: number, height: number) {
  return cachedGeometry(`oslab_${base.join('_')}_${pad.toFixed(2)}_${height.toFixed(2)}`, () =>
    extrudeFlat(
      getRoundedPolygonShape(offsetOutline(base, pad), Math.max(0.14, 0.28 + pad * 0.1)),
      height,
      Math.min(0.03, height * 0.22),
      Math.min(0.03, height * 0.22),
      2
    )
  );
}

export function getAliceCaseFrameGeometry(outerPad: number, innerPad: number, height: number): THREE.BufferGeometry {
  return getOutlineFrameGeometry(ALICE_OUTLINE, outerPad, innerPad, height);
}

export function getAliceSlabGeometry(pad: number, height: number): THREE.BufferGeometry {
  return getOutlineSlabGeometry(ALICE_OUTLINE, pad, height);
}

/** Case wall around one section, following its outline when it has one. */
export function getSectionFrame(sec: LayoutSection, outerPad: number, innerPad: number, height: number): THREE.BufferGeometry {
  if (sec.outline) return getOutlineFrameGeometry(sec.outline, outerPad, innerPad, height);
  return getCaseFrameGeometry(sec.width + outerPad * 2, sec.depth + outerPad * 2, sec.width + innerPad * 2, sec.depth + innerPad * 2, height, 0.34);
}

/** Flat part under one section (plate, foam, case floor). `pad` is how far it reaches past the keys. */
export function getSectionSlab(sec: LayoutSection, pad: number, height: number, radius = 0.14): THREE.BufferGeometry {
  if (sec.outline) return getOutlineSlabGeometry(sec.outline, pad, height);
  return getRoundedSlabGeometry(sec.width + pad * 2, sec.depth + pad * 2, height, radius);
}
