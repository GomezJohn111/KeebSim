import * as THREE from 'three';
import { KeycapProfile } from '../types/keyboard';

export const UNIT = 1.0; // 1U spacing in scene units
export const KEY_GAP = 0.08; // gap between adjacent keycaps

const geomCache = new Map<string, THREE.BufferGeometry>();

/**
 * Generates a realistic sculpted trapezoidal keycap geometry with row angle
 * and concave finger dish (or convex domed top for ergonomic spacebars!).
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

  const baseW = widthU * UNIT - KEY_GAP;
  const baseD = heightU * UNIT - KEY_GAP;

  let h = 0.46;
  let taper = 0.72;
  let rowTilt = 0;
  let rowHeightBonus = 0;
  let dishDepth = 0.04;
  let spherical = false;

  switch (profile) {
    case 'cherry':
      h = 0.42;
      taper = 0.72;
      rowTilt = [-0.08, -0.04, 0.02, 0.09, 0.04][Math.min(4, row)] ?? 0;
      rowHeightBonus = [0.09, 0.04, 0, 0.01, 0.02][Math.min(4, row)] ?? 0;
      dishDepth = 0.036;
      break;
    case 'oem':
      h = 0.51;
      taper = 0.71;
      rowTilt = [-0.09, -0.04, 0.02, 0.1, 0.05][Math.min(4, row)] ?? 0;
      rowHeightBonus = [0.11, 0.05, 0, 0.01, 0.03][Math.min(4, row)] ?? 0;
      dishDepth = 0.04;
      break;
    case 'sa':
      h = 0.68;
      taper = 0.66;
      rowTilt = [-0.11, -0.05, 0.01, 0.09, 0.02][Math.min(4, row)] ?? 0;
      rowHeightBonus = [0.14, 0.07, 0, 0.03, 0.05][Math.min(4, row)] ?? 0;
      dishDepth = 0.06;
      spherical = true;
      break;
    case 'xda':
      h = 0.39;
      taper = 0.79;
      rowTilt = 0;
      rowHeightBonus = 0;
      dishDepth = 0.026;
      spherical = true;
      break;
    case 'low-profile':
      h = 0.23;
      taper = 0.84;
      rowTilt = 0;
      rowHeightBonus = 0;
      dishDepth = 0.018;
      spherical = true;
      break;
  }

  const finalH = h + rowHeightBonus;
  const topW = baseW - (1 - taper) * (UNIT - KEY_GAP);
  const topD = baseD - (1 - taper) * (UNIT - KEY_GAP);

  const g = new THREE.BoxGeometry(baseW, finalH, baseD, 4, 2, 4);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ty = THREE.MathUtils.clamp((v.y + finalH / 2) / finalH, 0, 1);
    const nx = v.x / (baseW / 2);
    const nz = v.z / (baseD / 2);

    const ease = Math.pow(ty, 1.08);
    const sx = THREE.MathUtils.lerp(1, topW / baseW, ease);
    const sz = THREE.MathUtils.lerp(1, topD / baseD, ease);

    const corner = Math.max(0, Math.abs(nx) * Math.abs(nz) - 0.52);
    const pinch = 1 - corner * 0.14 * (0.4 + ty * 0.6);

    v.x *= sx * pinch;
    v.z *= sz * pinch;

    if (ty > 0.9) {
      if (isSpacebar) {
        // Real ergonomic convex domed spacebar!
        const arch = Math.max(0, 1 - nz * nz * 0.95);
        v.y += arch * 0.055;
      } else {
        v.y += nz * rowTilt * 0.55;
        if (spherical) {
          const d2 = Math.min(1, nx * nx * 0.6 + nz * nz * 0.85);
          v.y -= (1 - d2) * dishDepth;
        } else {
          const d2 = Math.min(1, nx * nx * 0.72);
          v.y -= (1 - d2) * dishDepth;
        }
      }
    }

    v.y += finalH / 2;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  g.computeVertexNormals();
  g.userData.topHeight = finalH;
  g.userData.topW = topW;
  g.userData.topD = topD;
  g.userData.rowTilt = rowTilt;
  g.userData.dishDepth = dishDepth;
  geomCache.set(key, g);
  return g;
}

/**
 * Generates matching curved top legend inlay plane sitting flush on top of a keycap.
 */
export function getKeycapTopPlaneGeometry(
  profile: KeycapProfile,
  widthU: number,
  heightU: number,
  row: number,
  isSpacebar = false
): THREE.BufferGeometry {
  const key = `kctop_${profile}_${widthU}_${heightU}_${row}_${isSpacebar ? 'sp' : 'st'}`;
  const cached = geomCache.get(key);
  if (cached) return cached;

  const body = getKeycapBodyGeometry(profile, widthU, heightU, row, isSpacebar);
  const topW = (body.userData.topW as number) * 0.88;
  const topD = (body.userData.topD as number) * 0.88;
  const finalH = body.userData.topHeight as number;
  const rowTilt = body.userData.rowTilt as number;
  const dishDepth = body.userData.dishDepth as number;
  const spherical = profile === 'sa' || profile === 'xda' || profile === 'low-profile';

  const plane = new THREE.PlaneGeometry(topW, topD, 4, 4);
  plane.rotateX(-Math.PI / 2);

  const pos = plane.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (topW / 2);
    const nz = z / (topD / 2);
    let y = finalH + 0.015;
    if (isSpacebar) {
      const arch = Math.max(0, 1 - nz * nz * 0.95);
      y += arch * 0.055;
    } else {
      y += nz * rowTilt * 0.55;
      if (spherical) {
        const d2 = Math.min(1, nx * nx * 0.6 + nz * nz * 0.85);
        y -= (1 - d2) * dishDepth;
      } else {
        const d2 = Math.min(1, nx * nx * 0.72);
        y -= (1 - d2) * dishDepth;
      }
    }
    pos.setY(i, y);
  }
  plane.computeVertexNormals();
  geomCache.set(key, plane);
  return plane;
}

/**
 * Genuine tapered mechanical switch top housing (pyramidal frustum like Cherry/JWK).
 */
export function getSwitchTopHousingGeometry(): THREE.BufferGeometry {
  const key = 'sw_top_tapered';
  const cached = geomCache.get(key);
  if (cached) return cached;

  const g = new THREE.BoxGeometry(0.55, 0.17, 0.55, 1, 1, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > 0) {
      pos.setX(i, pos.getX(i) * 0.76);
      pos.setZ(i, pos.getZ(i) * 0.76);
    }
  }
  g.computeVertexNormals();
  geomCache.set(key, g);
  return g;
}

/**
 * Genuine extruded "+" MX cross stem!
 */
export function getMxCrossStemGeometry(): THREE.BufferGeometry {
  const key = 'sw_mx_cross';
  const cached = geomCache.get(key);
  if (cached) return cached;

  const arm = 0.042;
  const len = 0.128;
  const s = new THREE.Shape();
  s.moveTo(-arm, -len);
  s.lineTo(arm, -len);
  s.lineTo(arm, -arm);
  s.lineTo(len, -arm);
  s.lineTo(len, arm);
  s.lineTo(arm, arm);
  s.lineTo(arm, len);
  s.lineTo(-arm, len);
  s.lineTo(-arm, arm);
  s.lineTo(-len, arm);
  s.lineTo(-len, -arm);
  s.lineTo(-arm, -arm);
  s.closePath();

  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -0.09, 0);
  g.computeVertexNormals();
  geomCache.set(key, g);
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

  const g = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.048,
    bevelSize: 0.042,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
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
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: Math.min(0.032, h * 0.22),
    bevelSize: Math.min(0.032, h * 0.22),
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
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

/**
 * Exact mitered uniform outward offset for the clockwise 6-vertex Alice/Arisu chevron hull.
 */
export function getAlicePoints(pad: number): Array<[number, number]> {
  const base: Array<[number, number]> = [
    [0, -3.55],
    [9.35, -2.02],
    [8.6, 3.45],
    [0, 1.98],
    [-8.6, 3.45],
    [-9.35, -2.02],
  ];
  if (Math.abs(pad) < 1e-4) return base;

  const n = base.length;
  // Build offset line (px, py, dx, dy) for each edge using outward normal (dy, -dx)/len
  const lines = base.map((p, i) => {
    const q = base[(i + 1) % n];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = dy / len;
    const ny = -dx / len;
    return {
      px: p[0] + nx * pad,
      py: p[1] + ny * pad,
      dx,
      dy,
    };
  });

  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    const l1 = lines[(i - 1 + n) % n];
    const l2 = lines[i];
    const det = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(det) < 1e-6) {
      out.push([l2.px, l2.py]);
      continue;
    }
    const rx = l2.px - l1.px;
    const ry = l2.py - l1.py;
    const t = (rx * l2.dy - ry * l2.dx) / det;
    out.push([l1.px + l1.dx * t, l1.py + l1.dy * t]);
  }
  return out;
}

export function getAliceCaseFrameGeometry(
  outerPad: number,
  innerPad: number,
  height: number
): THREE.BufferGeometry {
  const key = `alice_frame_${outerPad.toFixed(2)}_${innerPad.toFixed(2)}_${height.toFixed(2)}`;
  const cached = geomCache.get(key);
  if (cached) return cached;

  const shape = getRoundedPolygonShape(getAlicePoints(outerPad), 0.34);
  const hole = new THREE.Path();
  buildRoundedPolygonPoints(getAlicePoints(innerPad), 0.14, hole);
  shape.holes.push(hole);

  const g = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.036,
    bevelSegments: 3,
    curveSegments: 8,
  });
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  geomCache.set(key, g);
  return g;
}

export function getAliceSlabGeometry(pad: number, height: number): THREE.BufferGeometry {
  const key = `alice_slab_${pad.toFixed(2)}_${height.toFixed(2)}`;
  const cached = geomCache.get(key);
  if (cached) return cached;

  const shape = getRoundedPolygonShape(getAlicePoints(pad), Math.max(0.14, 0.28 + pad * 0.1));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: Math.min(0.03, height * 0.22),
    bevelSize: Math.min(0.03, height * 0.22),
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  geomCache.set(key, g);
  return g;
}
