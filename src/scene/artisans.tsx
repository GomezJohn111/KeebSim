import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seededRandom } from '../audio/modalSynth';
import { ArtisanId } from '../types/keyboard';
import { getKeycapBodyGeometry, loft } from './geometries';

/**
 * Artisan Escape caps. Each is modelled the way the real thing is made: resin scenes are an opaque base,
 * the scene, then a clear pour; metal caps are machined; the peak is a sculpt.
 */

type Vec3 = [number, number, number];
/** Height of the cap's top face at its centre, and half the width of that face. */
const TOP = 0.52;
const FACE = 0.3;

const cache = new Map<string, THREE.BufferGeometry>();
function once(key: string, build: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    g = build();
    cache.set(key, g);
  }
  return g;
}

/** Colours every vertex from its position. */
function paint(g: THREE.BufferGeometry, color: (x: number, y: number, z: number, i: number) => THREE.Color) {
  const pos = g.attributes.position;
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) color(pos.getX(i), pos.getY(i), pos.getZ(i), i).toArray(out, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

function flatShape(shape: THREE.Shape, segments = 10): THREE.BufferGeometry {
  const g = new THREE.ShapeGeometry(shape, segments);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** The clear pour. Both sides are drawn so the far walls show through. */
function ClearResin({ tint }: { tint: string }) {
  const body = getKeycapBodyGeometry('oem', 1, 1, 1);
  return (
    <mesh geometry={body} renderOrder={3}>
      <meshPhysicalMaterial color={tint} transparent opacity={0.16} roughness={0.04} clearcoat={1} clearcoatRoughness={0.03} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Opaque lower pour that fills the cap up to `height`. */
function Base({ height, color, roughness = 0.5 }: { height: number; color: string; roughness?: number }) {
  const g = useMemo(
    () =>
      once(`base_${height}`, () => {
        const at = (t: number) => 0.455 - 0.13 * (t / 0.56);
        return loft([
          { hw: at(0), hd: at(0), r: 0.055, y: 0 },
          { hw: at(height), hd: at(height), r: 0.08, y: height, z: -0.028 * (height / 0.56) },
        ]);
      }),
    [height]
  );
  return (
    <mesh geometry={g} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={roughness} flatShading />
    </mesh>
  );
}

// ── Koi pond ────────────────────────────────────────────────────────────────

/** A swimming koi: a tapered body swept along an S-curve, with painted patches. */
function koiBody(seed: number): THREE.BufferGeometry {
  return once(`koi_${seed}`, () => {
    const N = 26;
    const M = 14;
    const rand = seededRandom(seed);
    const blotch = [rand() * 6, rand() * 6];
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const x = (0.5 - t) * 0.44;
      const bend = Math.sin(t * 4.1 + 0.4) * 0.045 * (0.35 + t);
      const r = 0.064 * Math.pow(Math.sin(Math.PI * Math.min(0.96, 0.1 + t * 0.9)), 0.75) * (1 - t * 0.38) + 0.006;
      for (let j = 0; j < M; j++) {
        const a = (j / M) * Math.PI * 2;
        pos.push(x, Math.sin(a) * r * 0.82, bend + Math.cos(a) * r);
      }
      if (i === 0) continue;
      for (let j = 0; j < M; j++) {
        const k = (j + 1) % M;
        const p = (i - 1) * M;
        const q = i * M;
        idx.push(p + j, p + k, q + j, p + k, q + k, q + j);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const white = new THREE.Color('#F7F3EA');
    const red = new THREE.Color(seed === 1 ? '#DE4A24' : '#E9852B');
    const ink = new THREE.Color('#22252B');
    return paint(g, (x, y, z) => {
      const v = Math.sin(x * 21 + blotch[0]) + Math.sin(z * 34 + x * 9 + blotch[1]) * 0.6;
      if (y > -0.01 && v > 0.15) return red;
      if (seed === 1 && y > 0.02 && v < -1.15) return ink;
      return white;
    });
  });
}

function koiFins(): THREE.BufferGeometry {
  return once('koi_fins', () => {
    const tail = new THREE.Shape();
    tail.moveTo(0, 0);
    tail.bezierCurveTo(-0.05, 0.01, -0.1, 0.05, -0.16, 0.095);
    tail.bezierCurveTo(-0.13, 0.03, -0.12, 0.01, -0.115, 0);
    tail.bezierCurveTo(-0.12, -0.02, -0.13, -0.04, -0.15, -0.085);
    tail.bezierCurveTo(-0.1, -0.05, -0.05, -0.01, 0, 0);
    const fin = (s: number) => {
      const f = new THREE.Shape();
      f.moveTo(0, 0);
      f.bezierCurveTo(-0.01, s * 0.05, -0.05, s * 0.08, -0.09, s * 0.085);
      f.bezierCurveTo(-0.08, s * 0.05, -0.06, s * 0.02, -0.05, 0);
      return flatShape(f).translate(0.1, -0.012, -s * 0.045);
    };
    const back = flatShape(tail).translate(-0.205, 0, -0.035);
    const dorsal = new THREE.Shape();
    dorsal.moveTo(0.06, 0);
    dorsal.quadraticCurveTo(0, 0.055, -0.07, 0.01);
    dorsal.lineTo(-0.06, 0);
    return mergeGeometries([back, fin(1), fin(-1), new THREE.ShapeGeometry(dorsal).translate(0, 0.045, 0.012)]);
  });
}

function Koi({ at, turn, scale = 1, seed }: { at: Vec3; turn: number; scale?: number; seed: number }) {
  return (
    <group position={at} rotation={[0, turn, 0]} scale={scale}>
      <mesh geometry={koiBody(seed)}>
        <meshPhysicalMaterial vertexColors roughness={0.3} clearcoat={0.8} />
      </mesh>
      <mesh geometry={koiFins()}>
        <meshStandardMaterial color={seed === 1 ? '#F6D9CC' : '#F8E6C9'} transparent opacity={0.8} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.172, 0.016, 0.022 + s * 0.029]}>
          <sphereGeometry args={[0.0095, 10, 8]} />
          <meshStandardMaterial color="#111317" roughness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

function lilyPad(): THREE.BufferGeometry {
  return once('lily', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.absarc(0, 0, 0.075, 0.28, Math.PI * 2 - 0.12, false);
    s.lineTo(0, 0);
    const g = new THREE.ShapeGeometry(s, 24);
    g.rotateX(-Math.PI / 2);
    return g;
  });
}

function petal(length: number, width: number, notch: number, cup: number): THREE.BufferGeometry {
  return once(`petal_${length}_${width}_${notch}_${cup}`, () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(width * 0.5, length * 0.18, width * 0.72, length * 0.72, width * 0.2, length);
    s.lineTo(0, length * (1 - notch));
    s.lineTo(-width * 0.2, length);
    s.bezierCurveTo(-width * 0.72, length * 0.72, -width * 0.5, length * 0.18, 0, 0);
    const g = new THREE.ShapeGeometry(s, 12);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const d = -p.getZ(i) / length;
      p.setY(i, d * d * cup + Math.abs(p.getX(i) / width) * cup * 0.4);
    }
    g.computeVertexNormals();
    return paint(g, (_x, _y, z) => new THREE.Color('#E8809E').lerp(new THREE.Color('#FFE9EF'), Math.min(1, (-z / length) * 1.35)));
  });
}

function KoiPond() {
  const pebbles = useMemo(
    () =>
      once('pebbles', () => {
        const rand = seededRandom(11);
        const tones = ['#5E676A', '#8B8F86', '#3F494C', '#A79F8D', '#6E7B78'].map((c) => new THREE.Color(c));
        const parts: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 90; i++) {
          const r = 0.016 + rand() * 0.026;
          const g = new THREE.SphereGeometry(r, 8, 6);
          g.scale(1, 0.55, 0.75 + rand() * 0.4);
          g.rotateY(rand() * 3);
          g.translate((rand() - 0.5) * 0.66, 0.205, (rand() - 0.5) * 0.66 - 0.02);
          const c = tones[Math.floor(rand() * tones.length)];
          parts.push(paint(g, () => c));
        }
        return mergeGeometries(parts);
      }),
    []
  );
  return (
    <>
      <Base height={0.2} color="#1F4A50" />
      <mesh geometry={pebbles}>
        <meshStandardMaterial vertexColors roughness={0.55} />
      </mesh>
      {/* Two tinted pours give the water depth */}
      {[0.27, 0.35].map((y, i) => (
        <mesh key={y} position={[0, y, -0.015]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <planeGeometry args={[0.77 - i * 0.05, 0.77 - i * 0.05]} />
          <meshStandardMaterial color={i ? '#8FD2CF' : '#3E9C9E'} transparent opacity={i ? 0.16 : 0.26} roughness={0.1} depthWrite={false} />
        </mesh>
      ))}
      <Koi at={[0.035, 0.42, 0.045]} turn={0.62} scale={0.94} seed={1} />
      <Koi at={[0.02, 0.33, -0.17]} turn={2.75} scale={0.74} seed={2} />
      {([[-0.2, 0.475, -0.17, 0.2, 1], [-0.1, 0.478, -0.25, 2.4, 0.66], [0.23, 0.465, 0.2, 4, 0.8]] as const).map(([x, y, z, turn, s]) => (
        <group key={x} position={[x, y, z]} rotation={[0, turn, 0]} scale={s}>
          <mesh geometry={lilyPad()}>
            <meshStandardMaterial color="#5E9A57" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          {[0.9, 1.9, 2.9, 3.9, 4.9].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.034, 0.002, Math.sin(a) * 0.034]} rotation={[0, -a, 0]}>
              <boxGeometry args={[0.062, 0.001, 0.003]} />
              <meshStandardMaterial color="#9CC88A" />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[-0.2, 0.485, -0.17]}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} geometry={petal(0.055, 0.03, 0, 0.03)} rotation={[i < 6 ? 0.15 : 0.7, (i * Math.PI) / 3 + (i < 6 ? 0 : 0.5), 0, 'YXZ']}>
            <meshStandardMaterial vertexColors roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <mesh position={[0, 0.012, 0]}>
          <sphereGeometry args={[0.011, 10, 8]} />
          <meshStandardMaterial color="#F2C14B" />
        </mesh>
      </group>
      <ClearResin tint="#D9F2F4" />
    </>
  );
}

// ── Sakura ──────────────────────────────────────────────────────────────────

function Blossom({ at, scale, turn, lean = 0 }: { at: Vec3; scale: number; turn: number; lean?: number }) {
  return (
    <group position={at} rotation={[lean, turn, 0]} scale={scale}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} geometry={petal(0.15, 0.15, 0.16, 0.035)} rotation={[0, (i * Math.PI * 2) / 5, 0]} castShadow>
          <meshPhysicalMaterial vertexColors roughness={0.5} sheen={0.4} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * Math.PI * 2;
        const r = 0.03 + (i % 3) * 0.009;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[r * 0.5, 0.018, 0]} rotation={[0, 0, -0.95]}>
              <cylinderGeometry args={[0.0018, 0.0018, r * 1.2, 5]} />
              <meshStandardMaterial color="#F6C6D2" />
            </mesh>
            <mesh position={[r, 0.03, 0]}>
              <sphereGeometry args={[0.0062, 8, 6]} />
              <meshStandardMaterial color="#E8B23A" roughness={0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Sakura() {
  const branch = useMemo(
    () =>
      once('branch', () => {
        const tube = (pts: Vec3[], r: number) =>
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 26, r, 7, false);
        return mergeGeometries([
          tube([[-0.34, 0.25, 0.24], [-0.16, 0.3, 0.1], [0.02, 0.3, 0.02], [0.17, 0.33, -0.14], [0.27, 0.33, -0.27]], 0.017),
          tube([[-0.1, 0.3, 0.07], [-0.14, 0.34, -0.09], [-0.2, 0.36, -0.2]], 0.01),
          tube([[0.06, 0.31, -0.01], [0.16, 0.33, 0.07], [0.23, 0.34, 0.17]], 0.009),
        ]);
      }),
    []
  );
  const leaf = useMemo(
    () =>
      once('goldleaf', () => {
        const rand = seededRandom(5);
        return mergeGeometries(
          Array.from({ length: 34 }, () => {
            const g = new THREE.CircleGeometry(0.005 + rand() * 0.013, 5);
            g.rotateX(-Math.PI / 2 + (rand() - 0.5) * 1.3);
            g.rotateY(rand() * 6);
            g.translate((rand() - 0.5) * 0.62, 0.25 + rand() * 0.2, (rand() - 0.5) * 0.6 - 0.02);
            return g;
          })
        );
      }),
    []
  );
  return (
    <>
      <Base height={0.2} color="#F3C9D3" roughness={0.35} />
      <mesh geometry={branch} castShadow>
        <meshStandardMaterial color="#4B342B" roughness={0.9} />
      </mesh>
      <mesh geometry={leaf}>
        <meshStandardMaterial color="#E3B54A" metalness={1} roughness={0.25} side={THREE.DoubleSide} />
      </mesh>
      <Blossom at={[-0.03, 0.42, 0.06]} scale={1.16} turn={0.2} lean={0.08} />
      <Blossom at={[0.19, 0.39, -0.17]} scale={0.74} turn={1.1} lean={-0.12} />
      <Blossom at={[-0.21, 0.395, -0.2]} scale={0.6} turn={2.3} />
      {([[0.24, 0.4, 0.2], [-0.25, 0.33, 0.24]] as Vec3[]).map((p, i) => (
        <mesh key={i} position={p} rotation={[0.3, i * 2 + 0.7, 0.1]} geometry={petal(0.15, 0.15, 0.16, 0.035)} scale={0.55}>
          <meshStandardMaterial vertexColors roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <ClearResin tint="#FFF0F4" />
    </>
  );
}

// ── Ringed planet ───────────────────────────────────────────────────────────

const PLANET_BANDS = ['#7A4E3A', '#B98660', '#E7CFA6', '#C99A6C', '#F0DDB8', '#A96E4C', '#D9B282', '#8C5A44', '#C08A62'].map((c) => new THREE.Color(c));

function RingedPlanet() {
  const { planet, rings, stars, body } = useMemo(
    () => ({
      planet: once('planet', () =>
        paint(new THREE.SphereGeometry(0.165, 48, 40), (x, y, z) => {
          // Wavy cloud bands, and one oval storm
          const lat = y / 0.165 + Math.sin(x * 40 + z * 17) * 0.018 + Math.sin(z * 55) * 0.012;
          if (Math.hypot((x - 0.05) / 0.045, (y - 0.045) / 0.02) < 1 && z > 0) return new THREE.Color('#B9502F');
          const v = THREE.MathUtils.clamp((lat + 1) / 2, 0, 1) * (PLANET_BANDS.length - 1);
          const i = Math.min(PLANET_BANDS.length - 2, Math.floor(v));
          return PLANET_BANDS[i].clone().lerp(PLANET_BANDS[i + 1], THREE.MathUtils.smoothstep(v - i, 0.3, 0.7));
        })
      ),
      rings: once('rings', () =>
        mergeGeometries(
          ([[0.196, 0.218, '#9C8467'], [0.221, 0.25, '#E6D2AC'], [0.253, 0.262, '#8B7358'], [0.268, 0.296, '#CDB48B']] as const).map(([a, b, c]) => {
            const color = new THREE.Color(c);
            const g = paint(new THREE.RingGeometry(a, b, 72), () => color);
            g.rotateX(-Math.PI / 2);
            return g;
          })
        )
      ),
      stars: once('stars', () => {
        const rand = seededRandom(23);
        const surface = getKeycapBodyGeometry('oem', 1, 1, 1).userData.surface as (x: number, z: number) => number;
        const parts: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 70; i++) {
          const x = (rand() - 0.5) * 0.58;
          const z = (rand() - 0.5) * 0.58 - 0.028;
          parts.push(new THREE.SphereGeometry(0.0022 + Math.pow(rand(), 4) * 0.007, 6, 5).translate(x, surface(x, z) + 0.001, z));
        }
        // and on the two sides that face the viewer
        for (let i = 0; i < 46; i++) {
          const t = rand() * 0.85 + 0.08;
          const across = (rand() - 0.5) * 0.66;
          const out = 0.462 - 0.128 * t;
          const r = 0.0022 + Math.pow(rand(), 4) * 0.006;
          const g = new THREE.SphereGeometry(r, 6, 5);
          if (i % 2) g.translate(across, t * 0.5, out - 0.028 * t);
          else g.translate(out, t * 0.5, across);
          parts.push(g);
        }
        return mergeGeometries(parts);
      }),
      body: once('nebula', () => {
        const g = getKeycapBodyGeometry('oem', 1, 1, 1).clone();
        const night = new THREE.Color('#0D1026');
        const violet = new THREE.Color('#47327A');
        const teal = new THREE.Color('#1F6A80');
        return paint(g, (x, y, z) => {
          const a = Math.max(0, Math.sin(x * 7 + z * 5 + y * 3 + 0.6)) ** 2;
          const b = Math.max(0, Math.sin(x * 5 - z * 8 + 2.1)) ** 3;
          return night.clone().lerp(violet, a * 0.75).lerp(teal, b * 0.6);
        });
      }),
    }),
    []
  );
  return (
    <>
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.3} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh geometry={stars}>
        <meshBasicMaterial color="#F6F3E4" />
      </mesh>
      <group position={[0, TOP + 0.125, -0.02]} rotation={[0.3, 0.3, -0.2]}>
        <mesh geometry={planet} castShadow>
          <meshStandardMaterial vertexColors roughness={0.65} />
        </mesh>
        <mesh geometry={rings} castShadow>
          <meshStandardMaterial vertexColors roughness={0.55} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <mesh position={[0.23, TOP + 0.045, 0.2]} castShadow>
        <icosahedronGeometry args={[0.036, 2]} />
        <meshStandardMaterial color="#C9CCD3" roughness={0.9} flatShading />
      </mesh>
    </>
  );
}

// ── Snowy peak ──────────────────────────────────────────────────────────────

function ridge(x: number, z: number): number {
  const d = Math.hypot(x * 1.05 + 0.02, z + 0.02) / FACE;
  const a = Math.atan2(z, x);
  const spurs = 0.5 + 0.5 * Math.cos(a * 5 + Math.sin(d * 5) * 0.9 + 0.5);
  const crag = Math.sin(x * 61 + z * 23) * Math.cos(z * 53 - x * 19);
  const peak = 0.47 * Math.pow(Math.max(0, 1 - d), 1.18) * (0.78 + spurs * 0.34);
  const second = 0.17 * Math.max(0, 1 - Math.hypot(x - 0.15, z + 0.12) / 0.14);
  return Math.max(peak, second) * (1 + crag * 0.05) + Math.max(0, crag) * 0.008;
}

function SnowyPeak() {
  const { land, pines } = useMemo(
    () => ({
      land: once('peak', () => {
        const surface = getKeycapBodyGeometry('oem', 1, 1, 1).userData.surface as (x: number, z: number) => number;
        const N = 46;
        const plane = new THREE.PlaneGeometry(FACE * 2.02, FACE * 2.02, N, N).rotateX(-Math.PI / 2).toNonIndexed();
        const p = plane.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i);
          const z = p.getZ(i);
          const edge = THREE.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), FACE * 0.84, FACE);
          p.setY(i, surface(x, z - 0.028) - 0.004 + (ridge(x, z) + 0.012) * (1 - edge));
          p.setZ(i, z - 0.028);
        }
        plane.computeVertexNormals();
        // One colour per facet, chosen by how high and how steep it is
        const n = plane.attributes.normal;
        const rock = ['#3A3F49', '#4A505C', '#2D3139'].map((c) => new THREE.Color(c));
        const snow = ['#F4F7FB', '#DFE7F0'].map((c) => new THREE.Color(c));
        const moss = new THREE.Color('#3E5245');
        return paint(plane, (_x, _y, _z, i) => {
          const f = Math.floor(i / 3) * 3;
          const h = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3 - TOP;
          const up = n.getY(f);
          if (h > 0.17 - up * 0.07 && (up > 0.36 || h > 0.33)) return snow[f % 2];
          if (h < 0.035 && up > 0.75) return moss;
          return rock[(f / 3) % 3];
        });
      }),
      pines: once('pines', () => {
        const surface = getKeycapBodyGeometry('oem', 1, 1, 1).userData.surface as (x: number, z: number) => number;
        const rand = seededRandom(9);
        const parts: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 34; i++) {
          const a = rand() * Math.PI * 2;
          const d = 0.205 + rand() * 0.06;
          const x = Math.cos(a) * d;
          const z = Math.sin(a) * d;
          const y = surface(x, z - 0.028) + ridge(x, z);
          const s = 0.7 + rand() * 0.7;
          for (let k = 0; k < 3; k++) {
            parts.push(new THREE.ConeGeometry((0.019 - k * 0.0045) * s, 0.03 * s, 6).translate(x, y + (0.014 + k * 0.016) * s, z - 0.028));
          }
        }
        return mergeGeometries(parts);
      }),
    }),
    []
  );
  return (
    <>
      <mesh castShadow receiveShadow geometry={getKeycapBodyGeometry('oem', 1, 1, 1)}>
        <meshStandardMaterial color="#2A2D34" roughness={0.78} />
      </mesh>
      <mesh geometry={land} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.82} flatShading />
      </mesh>
      <mesh geometry={pines} castShadow>
        <meshStandardMaterial color="#2F5140" roughness={0.9} flatShading />
      </mesh>
    </>
  );
}

// ── Titanium gem ────────────────────────────────────────────────────────────

/** A square-cushion brilliant cut: girdle, crown facets, star facets and a flat table. */
function TitaniumGem() {
  const gem = useMemo(
    () =>
      once('gem', () => {
        const ringAt = (r: number, y: number, n: number, twist: number, square: number): Vec3[] =>
          Array.from({ length: n }, (_, i) => {
            const a = ((i + twist) / n) * Math.PI * 2;
            const k = r * (1 + square * (1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) - 1));
            return [Math.cos(a) * k, y, Math.sin(a) * k];
          });
        const rings = [
          ringAt(0.46, 0, 16, 0, 0.86),
          ringAt(0.448, 0.13, 16, 0, 0.86),
          ringAt(0.418, 0.25, 16, 0.5, 0.72),
          ringAt(0.345, 0.4, 16, 0, 0.55),
          ringAt(0.262, 0.5, 16, 0.5, 0.35),
          ringAt(0.18, 0.56, 16, 0, 0.2),
        ];
        const pos: number[] = [];
        const tri = (a: Vec3, b: Vec3, c: Vec3) => pos.push(...a, ...b, ...c);
        for (let r = 1; r < rings.length; r++) {
          const lo = rings[r - 1];
          const hi = rings[r];
          const shifted = (r === 2 || r === 4) as boolean;
          for (let i = 0; i < 16; i++) {
            const j = (i + 1) % 16;
            if (r === 1) {
              tri(lo[i], hi[i], lo[j]);
              tri(lo[j], hi[i], hi[j]);
            } else if (shifted) {
              tri(lo[i], hi[i], lo[j]);
              tri(hi[i], hi[j], lo[j]);
            } else {
              tri(lo[i], hi[i], hi[j]);
              tri(lo[i], hi[j], lo[j]);
            }
          }
        }
        const table = rings[rings.length - 1];
        for (let i = 0; i < 16; i++) tri(table[i], [0, 0.56, 0], table[(i + 1) % 16]);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        // Heat bluing runs straw, violet, blue with temperature, hottest along the edges of the cut
        const heat = ['#AEB6C1', '#C6AE86', '#8C6C9E', '#4D69B4', '#6FA6CE', '#AEB6C1'].map((c) => new THREE.Color(c));
        const p = g.attributes.position;
        return paint(g, (_x, _y, _z, i) => {
          const f = Math.floor(i / 3) * 3;
          const x = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3;
          const y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
          const z = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3;
          const v = THREE.MathUtils.clamp(y / 0.58 + (x - z) * 0.32, 0, 0.999) * (heat.length - 1);
          return heat[Math.floor(v)].clone().lerp(heat[Math.floor(v) + 1], v % 1).lerp(heat[0], 0.34);
        });
      }),
    []
  );
  return (
    <mesh geometry={gem} castShadow receiveShadow>
      <meshStandardMaterial vertexColors metalness={0.92} roughness={0.2} flatShading side={THREE.DoubleSide} />
    </mesh>
  );
}

// ── Brass paw ───────────────────────────────────────────────────────────────

/** x, z, width, depth and turn of each pad. */
const PADS: Array<[number, number, number, number, number]> = [
  [-0.19, -0.06, 0.056, 0.076, 0.42],
  [-0.072, -0.17, 0.058, 0.082, 0.12],
  [0.072, -0.17, 0.058, 0.082, -0.12],
  [0.19, -0.06, 0.056, 0.076, -0.42],
];

function BrassPaw() {
  const body = getKeycapBodyGeometry('oem', 1, 1, 1);
  const surface = body.userData.surface as (x: number, z: number) => number;
  const { heel, heelRim, grooves, turning } = useMemo(() => {
    const outline = (grow: number) => {
      const s = new THREE.Shape();
      const k = 1 + grow;
      s.moveTo(0, 0.095 * k);
      s.bezierCurveTo(0.06 * k, 0.1 * k, 0.085 * k, 0.02 * k, 0.135 * k, -0.03 * k);
      s.bezierCurveTo(0.17 * k, -0.085 * k, 0.1 * k, -0.125 * k, 0.045 * k, -0.095 * k);
      s.quadraticCurveTo(0, -0.075 * k, -0.045 * k, -0.095 * k);
      s.bezierCurveTo(-0.1 * k, -0.125 * k, -0.17 * k, -0.085 * k, -0.135 * k, -0.03 * k);
      s.bezierCurveTo(-0.085 * k, 0.02 * k, -0.06 * k, 0.1 * k, 0, 0.095 * k);
      return s;
    };
    return {
      heel: once('heel', () => new THREE.ExtrudeGeometry(outline(-0.16), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.024, bevelSegments: 7, curveSegments: 22 }).rotateX(-Math.PI / 2)),
      heelRim: once('heelrim', () => new THREE.ExtrudeGeometry(outline(0.16), { depth: 0.002, bevelEnabled: false, curveSegments: 22 }).rotateX(-Math.PI / 2)),
      // Three lathe-cut grooves around the skirt
      grooves: once('grooves', () =>
        mergeGeometries(
          [0.07, 0.105, 0.14].map((y) => {
            const w = 0.4615 - 0.138 * (y / 0.535) + 0.0105;
            return loft([
              { hw: w, hd: w, r: 0.06, y, z: -0.028 * (y / 0.56) },
              { hw: w, hd: w, r: 0.06, y: y + 0.011, z: -0.028 * (y / 0.56) },
            ]);
          })
        )
      ),
      // Concentric tool marks left on the top by the cutter
      turning: once('turning', () =>
        mergeGeometries(
          Array.from({ length: 15 }, (_, i) => {
            const r = 0.03 + i * 0.0178;
            const g = new THREE.RingGeometry(r, r + 0.0022, 60);
            g.rotateX(-Math.PI / 2);
            const p = g.attributes.position;
            for (let k = 0; k < p.count; k++) p.setY(k, surface(p.getX(k), p.getZ(k) - 0.028) + 0.0012);
            g.translate(0, 0, -0.028);
            return g;
          })
        )
      ),
    };
  }, [surface]);
  const polished = <meshStandardMaterial color="#E9C877" metalness={1} roughness={0.13} />;
  const recess = <meshStandardMaterial color="#6B4E1E" metalness={0.8} roughness={0.55} />;
  return (
    <>
      <mesh castShadow receiveShadow geometry={body}>
        <meshStandardMaterial color="#C79F4E" metalness={0.96} roughness={0.3} />
      </mesh>
      <mesh geometry={grooves}>{recess}</mesh>
      <mesh geometry={turning}>
        <meshStandardMaterial color="#8D6A2C" metalness={0.9} roughness={0.4} transparent opacity={0.5} />
      </mesh>
      <mesh geometry={heelRim} position={[0, surface(0, 0.08) + 0.001, 0.075]}>{recess}</mesh>
      <mesh geometry={heel} position={[0, surface(0, 0.08) - 0.004, 0.075]} castShadow>{polished}</mesh>
      {PADS.map(([x, z, w, d, turn]) => (
        <group key={x} position={[x, surface(x, z), z]} rotation={[0, turn, 0]}>
          <mesh scale={[w * 1.22, 0.006, d * 1.17]}>
            <cylinderGeometry args={[1, 1, 1, 32]} />
            {recess}
          </mesh>
          <mesh scale={[w, 0.036, d]} castShadow>
            <sphereGeometry args={[1, 28, 18]} />
            {polished}
          </mesh>
        </group>
      ))}
    </>
  );
}

// ── Jellyfish ───────────────────────────────────────────────────────────────

function Jellyfish({ at, scale, color }: { at: Vec3; scale: number; color: string }) {
  const arms = useMemo(
    () =>
      once('arms', () => {
        const rand = seededRandom(31);
        return mergeGeometries(
          Array.from({ length: 11 }, (_, i) => {
            const a = (i / 11) * Math.PI * 2;
            const r = i % 3 === 0 ? 0.03 : 0.09;
            const pts = [0, 1, 2, 3, 4].map(
              (k) => new THREE.Vector3(Math.cos(a) * r * (1 - k * 0.12) + Math.sin(k * 2.1 + i) * 0.018, -k * (0.035 + rand() * 0.008), Math.sin(a) * r * (1 - k * 0.12) + Math.cos(k * 1.7 + i) * 0.018)
            );
            return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, i % 3 === 0 ? 0.008 : 0.0032, 6, false);
          })
        );
      }),
    []
  );
  return (
    <group position={at} scale={scale}>
      <mesh>
        <sphereGeometry args={[0.12, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.35} transparent opacity={0.72} roughness={0.15} clearcoat={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.012, 0]} scale={[1, 0.6, 1]}>
        <sphereGeometry args={[0.055, 20, 14]} />
        <meshStandardMaterial color="#FFF1F7" emissive="#F7B6D8" emissiveIntensity={0.5} />
      </mesh>
      <mesh geometry={arms}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

/** Small spheres scattered through the pour: bubbles, dots or pebbles. */
function scatter(key: string, seed: number, count: number, size: [number, number], y: [number, number], spread = 0.6, squash = 1) {
  return once(key, () => {
    const rand = seededRandom(seed);
    return mergeGeometries(
      Array.from({ length: count }, () => {
        const r = size[0] + Math.pow(rand(), 2) * (size[1] - size[0]);
        return new THREE.SphereGeometry(r, 8, 6).scale(1, squash, 1).translate((rand() - 0.5) * spread, y[0] + rand() * (y[1] - y[0]), (rand() - 0.5) * spread - 0.02);
      })
    );
  });
}

function JellyfishTank() {
  return (
    <>
      <Base height={0.18} color="#101B45" roughness={0.35} />
      <mesh geometry={scatter('bubbles', 17, 46, [0.004, 0.016], [0.2, 0.5], 0.56)}>
        <meshStandardMaterial color="#DDF4FF" transparent opacity={0.7} roughness={0.05} />
      </mesh>
      <Jellyfish at={[-0.01, 0.4, 0.04]} scale={1.08} color="#F58FC4" />
      <Jellyfish at={[0.18, 0.34, -0.17]} scale={0.6} color="#8FD8FF" />
      <ClearResin tint="#6F8BE8" />
    </>
  );
}

// ── Toadstools ──────────────────────────────────────────────────────────────

function Toadstool({ at, scale, lean }: { at: Vec3; scale: number; lean: number }) {
  const dots: Array<[number, number]> = [[0, 0], [0.75, 0.4], [0.7, 2.1], [0.85, 3.6], [0.65, 5.1], [1.15, 1.2], [1.2, 4.4]];
  return (
    <group position={at} rotation={[lean, 0, lean * 0.6]} scale={scale}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.026, 0.044, 0.15, 16]} />
        <meshStandardMaterial color="#F2E9D6" roughness={0.75} />
      </mesh>
      <group position={[0, 0.13, 0]} scale={[1, 0.72, 1]}>
        <mesh castShadow>
          <sphereGeometry args={[0.11, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#C4302B" roughness={0.3} clearcoat={0.8} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.11, 30]} />
          <meshStandardMaterial color="#E8D8BC" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        {dots.map(([polar, turn], i) => (
          <mesh key={i} position={[Math.sin(polar) * Math.cos(turn) * 0.11, Math.cos(polar) * 0.11, Math.sin(polar) * Math.sin(turn) * 0.11]}>
            <sphereGeometry args={[i % 2 ? 0.012 : 0.017, 10, 8]} />
            <meshStandardMaterial color="#FBF7EC" roughness={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Toadstools() {
  return (
    <>
      <Base height={0.19} color="#4A3423" roughness={0.9} />
      <mesh geometry={scatter('moss', 41, 190, [0.016, 0.044], [0.188, 0.2], 0.66, 0.42)}>
        <meshStandardMaterial color="#5C8A3E" roughness={1} flatShading />
      </mesh>
      <mesh geometry={scatter('buds', 43, 22, [0.005, 0.01], [0.215, 0.245])}>
        <meshStandardMaterial color="#F4E27A" roughness={0.6} />
      </mesh>
      <Toadstool at={[-0.07, 0.21, 0.02]} scale={1.2} lean={0.06} />
      <Toadstool at={[0.16, 0.21, -0.1]} scale={0.84} lean={-0.14} />
      <Toadstool at={[0.14, 0.21, 0.17]} scale={0.52} lean={0.18} />
      <ClearResin tint="#EAF6E4" />
    </>
  );
}

// ── Volcano ─────────────────────────────────────────────────────────────────

/** Height of the cone above the cap face, with a crater cut into the summit. */
function cone(x: number, z: number): number {
  const d = Math.hypot(x, z) / FACE;
  const gully = Math.sin(Math.atan2(z, x) * 9 + d * 7) * 0.014 + Math.sin(x * 70 + z * 31) * 0.006;
  const slope = 0.36 * Math.pow(Math.max(0, 1 - d), 1.05);
  return d < 0.24 ? 0.27 - (0.24 - d) * 0.4 : slope + gully * Math.min(1, slope * 12);
}

function Volcano() {
  const land = useMemo(
    () =>
      once('volcano', () => {
        const surface = getKeycapBodyGeometry('oem', 1, 1, 1).userData.surface as (x: number, z: number) => number;
        const N = 64;
        const plane = new THREE.PlaneGeometry(FACE * 2.02, FACE * 2.02, N, N).rotateX(-Math.PI / 2).toNonIndexed();
        const p = plane.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i);
          const z = p.getZ(i);
          const edge = THREE.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), FACE * 0.84, FACE);
          p.setY(i, surface(x, z - 0.028) - 0.004 + (cone(x, z) + 0.012) * (1 - edge));
          p.setZ(i, z - 0.028);
        }
        plane.computeVertexNormals();
        const rock = ['#2B2628', '#3A3234', '#211E21'].map((c) => new THREE.Color(c));
        const flows = [0.5, 2.3, 4.1];
        return paint(plane, (_x, _y, _z, i) => {
          const f = Math.floor(i / 3) * 3;
          const x = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3;
          const z = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3 + 0.028;
          const d = Math.hypot(x, z) / FACE;
          const a = Math.atan2(z, x);
          // Three streams run down from the rim, thinning as they go
          const stream = flows.some((at, k) => Math.abs(Math.atan2(Math.sin(a - at - Math.sin(d * 11 + k) * 0.18), Math.cos(a - at))) * d < 0.085 * (1 - d * 0.7) && d < 0.9 - k * 0.14);
          if (d < 0.25) return new THREE.Color(d < 0.14 ? '#FFC23D' : '#F2661F');
          if (stream) return new THREE.Color(d < 0.5 ? '#F2661F' : '#C7341B');
          // Broad patches of old flow, rather than a speckle
          const patch = Math.sin(a * 7 + d * 9) + Math.sin(x * 47 - z * 39) * 0.7;
          return rock[patch > 0.6 ? 1 : patch < -0.6 ? 2 : 0];
        });
      }),
    []
  );
  return (
    <>
      <mesh castShadow receiveShadow geometry={getKeycapBodyGeometry('oem', 1, 1, 1)}>
        <meshStandardMaterial color="#2A2527" roughness={0.85} />
      </mesh>
      <mesh geometry={land} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.75} flatShading />
      </mesh>
      <mesh geometry={scatter('embers', 53, 14, [0.004, 0.012], [TOP + 0.24, TOP + 0.38], 0.14)}>
        <meshBasicMaterial color="#FF8A2A" />
      </mesh>
      <pointLight position={[0, TOP + 0.3, 0]} color="#FF6A1F" intensity={0.25} distance={0.8} />
    </>
  );
}

// ── Moonscape ───────────────────────────────────────────────────────────────

function Moon() {
  const { moon, stars } = useMemo(
    () => ({
      moon: once('moon', () => {
        const rand = seededRandom(61);
        const craters = Array.from({ length: 26 }, () => ({
          at: new THREE.Vector3(rand() - 0.5, rand() - 0.35, rand() - 0.35).normalize(),
          r: 0.1 + Math.pow(rand(), 2) * 0.34,
        }));
        const g = new THREE.SphereGeometry(0.23, 72, 54);
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        const shade: number[] = [];
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).normalize();
          let lift = Math.sin(v.x * 23 + v.y * 17) * Math.sin(v.z * 29) * 0.004;
          let tone = 0;
          for (const c of craters) {
            const t = v.distanceTo(c.at) / c.r;
            if (t < 1) {
              lift -= (1 - t * t) * 0.018 * c.r * 4;
              tone -= 0.35 + (1 - t) * 0.65;
            } else if (t < 1.3) {
              lift += Math.sin(((t - 1) / 0.3) * Math.PI) * 0.007;
              tone += 0.22;
            }
          }
          shade.push(tone + Math.max(0, Math.sin(v.x * 4 + v.z * 3)) * -0.18);
          v.multiplyScalar(0.23 + lift);
          p.setXYZ(i, v.x, v.y, v.z);
        }
        g.computeVertexNormals();
        const grey = new THREE.Color('#B9B8B4');
        return paint(g, (_x, _y, _z, i) => grey.clone().multiplyScalar(THREE.MathUtils.clamp(0.86 + shade[i] * 0.7, 0.3, 1.15)));
      }),
      stars: once('moonstars', () => {
        const surface = getKeycapBodyGeometry('oem', 1, 1, 1).userData.surface as (x: number, z: number) => number;
        const rand = seededRandom(67);
        return mergeGeometries(
          Array.from({ length: 60 }, () => {
            const x = (rand() - 0.5) * 0.58;
            const z = (rand() - 0.5) * 0.58 - 0.028;
            return new THREE.SphereGeometry(0.002 + Math.pow(rand(), 4) * 0.007, 6, 5).translate(x, surface(x, z) + 0.001, z);
          })
        );
      }),
    }),
    []
  );
  return (
    <>
      <mesh castShadow receiveShadow geometry={getKeycapBodyGeometry('oem', 1, 1, 1)}>
        <meshPhysicalMaterial color="#121528" roughness={0.3} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh geometry={stars}>
        <meshBasicMaterial color="#F6F3E4" />
      </mesh>
      <mesh geometry={moon} position={[0, TOP + 0.03, -0.02]} castShadow>
        <meshStandardMaterial vertexColors roughness={0.92} />
      </mesh>
    </>
  );
}

const CAPS: Record<Exclude<ArtisanId, 'none'>, () => JSX.Element> = {
  'resin-koi': KoiPond,
  sakura: Sakura,
  'ringed-planet': RingedPlanet,
  'obsidian-peak': SnowyPeak,
  'titanium-geo': TitaniumGem,
  'brass-paw': BrassPaw,
  jellyfish: JellyfishTank,
  mushroom: Toadstools,
  volcano: Volcano,
  moon: Moon,
};

export function ArtisanCap({ id }: { id: ArtisanId }) {
  if (id === 'none') return null;
  const Cap = CAPS[id] ?? CAPS['resin-koi'];
  return <Cap />;
}
