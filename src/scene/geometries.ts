import * as THREE from 'three';
import { KeycapProfile } from '../types/keyboard';

export const UNIT = 1.0; // 1U spacing in scene units
export const KEY_GAP = 0.08; // gap between adjacent keycaps

const geomCache = new Map<string, THREE.BufferGeometry>();

/**
 * Generates a realistic sculpted trapezoidal keycap geometry with row angle
 * and concave top dish. UV maps face 2 (+Y top face) cleanly to [0..1] for legends.
 */
export function getKeycapBodyGeometry(
  profile: KeycapProfile,
  widthU: number,
  heightU: number,
  row: number
): THREE.BufferGeometry {
  const key = `kcb_${profile}_${widthU}_${heightU}_${row}`;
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
  }

  const finalH = h + rowHeightBonus;
  const topW = baseW - (1 - taper) * (UNIT - KEY_GAP);
  const topD = baseD - (1 - taper) * (UNIT - KEY_GAP);

  const g = new THREE.BoxGeometry(baseW, finalH, baseD, 4, 2, 4);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const ty = THREE.MathUtils.clamp((v.y + finalH / 2) / finalH, 0, 1); // 0 bottom, 1 top
    const nx = v.x / (baseW / 2);
    const nz = v.z / (baseD / 2);

    // Taper smoothly toward top with a slight curved wall bulge
    const ease = Math.pow(ty, 1.08);
    const sx = THREE.MathUtils.lerp(1, topW / baseW, ease);
    const sz = THREE.MathUtils.lerp(1, topD / baseD, ease);

    // Corner rounding pinch
    const corner = Math.max(0, Math.abs(nx) * Math.abs(nz) - 0.52);
    const pinch = 1 - corner * 0.14 * (0.4 + ty * 0.6);

    v.x *= sx * pinch;
    v.z *= sz * pinch;

    // Top row tilt + concave finger dish
    if (ty > 0.9) {
      v.y += nz * rowTilt * 0.55;
      if (spherical) {
        const d2 = Math.min(1, nx * nx * 0.6 + nz * nz * 0.85);
        v.y -= (1 - d2) * dishDepth;
      } else {
        const d2 = Math.min(1, nx * nx * 0.72);
        v.y -= (1 - d2) * dishDepth;
      }
    }

    // Shift origin to bottom face (y = 0)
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
 * Generates the matching curved top legend inlay plane sitting flush on top of a keycap
 * so legends remain razor-sharp with clean UVs and zero Z-fighting.
 */
export function getKeycapTopPlaneGeometry(
  profile: KeycapProfile,
  widthU: number,
  heightU: number,
  row: number
): THREE.BufferGeometry {
  const key = `kctop_${profile}_${widthU}_${heightU}_${row}`;
  const cached = geomCache.get(key);
  if (cached) return cached;

  const body = getKeycapBodyGeometry(profile, widthU, heightU, row);
  const topW = (body.userData.topW as number) * 0.88;
  const topD = (body.userData.topD as number) * 0.88;
  const finalH = body.userData.topHeight as number;
  const rowTilt = body.userData.rowTilt as number;
  const dishDepth = body.userData.dishDepth as number;
  const spherical = profile === 'sa' || profile === 'xda';

  const plane = new THREE.PlaneGeometry(topW, topD, 4, 4);
  plane.rotateX(-Math.PI / 2);

  const pos = plane.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (topW / 2);
    const nz = z / (topD / 2);
    let y = finalH + 0.015 + nz * rowTilt * 0.55;
    if (spherical) {
      const d2 = Math.min(1, nx * nx * 0.6 + nz * nz * 0.85);
      y -= (1 - d2) * dishDepth;
    } else {
      const d2 = Math.min(1, nx * nx * 0.72);
      y -= (1 - d2) * dishDepth;
    }
    pos.setY(i, y);
  }
  plane.computeVertexNormals();
  geomCache.set(key, plane);
  return plane;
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
    bevelThickness: 0.045,
    bevelSize: 0.04,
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
    bevelThickness: Math.min(0.03, h * 0.22),
    bevelSize: Math.min(0.03, h * 0.22),
    bevelSegments: 2,
    curveSegments: 8,
  });
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  geomCache.set(key, g);
  return g;
}
