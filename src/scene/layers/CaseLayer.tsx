import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CASE_MATERIALS, WALNUT } from '../../data/catalog';
import { KeyboardConfig, LayoutGeometry, LayoutSection } from '../../types/keyboard';
import {
  getAliceCaseFrameGeometry,
  getAliceSlabGeometry,
  getSectionFrame,
  getSectionSlab,
  offsetOutline,
} from '../geometries';
import { getBrushedMetalRoughnessMap, getScreenTexture, getWoodTexture } from '../textures';

interface CaseLayerProps {
  config: KeyboardConfig;
  layout: LayoutGeometry;
  bottomOffset: number;
  topOffset: number;
  xray: boolean;
}

/** The cable between the halves. It lies on the desk and droops toward the typist, where the gap is widest. */
function BridgeCable({ left, right, y }: { left: LayoutSection; right: LayoutSection; y: number }) {
  const cableData = useMemo(() => {
    const toWorld = (sec: LayoutSection, lx: number, lz: number) => {
      const cos = Math.cos(sec.yaw);
      const sin = Math.sin(sec.yaw);
      return new THREE.Vector3(sec.offsetX + lx * cos + lz * sin, y, sec.offsetZ - lx * sin + lz * cos);
    };
    const end = (sec: LayoutSection, side: 1 | -1, out: number) => toWorld(sec, side * (sec.width / 2 + out), (sec.jackY ?? 0.55) - sec.depth / 2);
    const p0 = end(left, 1, 0.3);
    const p3 = end(right, -1, 0.3);
    const midX = (p0.x + p3.x) / 2;
    const reach = Math.abs(p3.x - p0.x);
    const low = y - 0.1;
    const curve = new THREE.CatmullRomCurve3([
      end(left, 1, 0.1),
      p0,
      new THREE.Vector3(midX - reach * 0.3, low, p0.z + 0.55),
      new THREE.Vector3(midX - reach * 0.24, low, p0.z + 1.9),
      new THREE.Vector3(midX, low, p0.z + 2.5),
      new THREE.Vector3(midX + reach * 0.24, low, p3.z + 1.9),
      new THREE.Vector3(midX + reach * 0.3, low, p3.z + 0.55),
      p3,
      end(right, -1, 0.1),
    ]);
    const tube = new THREE.TubeGeometry(curve, 72, 0.06, 10, false);
    return { tube, plugs: [{ at: end(left, 1, 0.42), yaw: left.yaw }, { at: end(right, -1, 0.42), yaw: right.yaw }] };
  }, [left, right, y]);

  return (
    <group>
      <mesh geometry={cableData.tube} castShadow receiveShadow>
        <meshStandardMaterial color="#2C3038" roughness={0.78} metalness={0.08} />
      </mesh>
      {cableData.plugs.map(({ at, yaw }, i) => (
        <mesh key={i} position={at} rotation={[0, yaw, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.34, 16]} />
          <meshStandardMaterial color="#A3AAB5" metalness={0.88} roughness={0.24} />
        </mesh>
      ))}
    </group>
  );
}

/** The controller board with a small screen on top, beside the inner column. */
function StatusScreen({ at, side, y }: { at: { x: number; y: number }; side: 'left' | 'right'; y: number }) {
  const tex = useMemo(() => getScreenTexture(side), [side]);
  const pins = useMemo(() => Array.from({ length: 11 }, (_, i) => -0.82 + i * 0.164), []);
  return (
    <group position={[at.x, y, at.y]}>
      <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.05, 1.94]} />
        <meshStandardMaterial color="#1B1E24" roughness={0.6} />
      </mesh>
      {[-0.41, 0.41].map((x) =>
        pins.map((z) => (
          <mesh key={`${x}${z}`} position={[x, -0.065, z]}>
            <boxGeometry args={[0.05, 0.03, 0.05]} />
            <meshStandardMaterial color="#C9A55C" metalness={0.9} roughness={0.3} />
          </mesh>
        ))
      )}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.66, 0.1, 1.72]} />
        <meshStandardMaterial color="#0C0E12" roughness={0.18} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.56, 1.4]} />
        <meshStandardMaterial color="#000000" emissive="#FFFFFF" emissiveMap={tex} roughness={0.12} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Four well-spread corners of an outline, pulled in far enough to sit under the case. */
function getFootPositions(outline: Array<[number, number]>): Array<[number, number]> {
  const inset = offsetOutline(outline, -0.55);
  return ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sy]) =>
    inset.reduce((best, p) => (p[0] * sx + p[1] * sy > best[0] * sx + best[1] * sy ? p : best))
  );
}

export function CaseLayer({
  config,
  layout,
  bottomOffset,
  topOffset,
  xray,
}: CaseLayerProps) {
  const bottomRef = useRef<THREE.Group>(null);
  const topRef = useRef<THREE.Group>(null);
  const underglowMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const isLowProfile = config.formFactor === 'low-profile';
  const bezelPad = isLowProfile ? 0.31 : 0.48;
  const innerPad = 0.07;

  // Vertical stack dimensions (calibrated flush with keycaps & switches)
  const dims = isLowProfile
    ? {
        baseH: 0.24,
        baseY: -0.08,
        acrylicH: 0.09,
        acrylicYs: [0.01, 0.1, 0.19],
        topH: 0.22,
        topY: 0.39,
        cavityY: 0.185,
        weightY: -0.33,
        feetY: -0.355,
        usbY: -0.17,
        underglowY: -0.22,
        underglowH: 0.08,
        mountY: -0.01,
        breakY: -0.23,
      }
    : {
        baseH: 0.45,
        baseY: -0.08,
        acrylicH: 0.16,
        acrylicYs: [0.08, 0.24, 0.4],
        topH: 0.44,
        topY: 0.74,
        cavityY: 0.345,
        weightY: -0.54,
        feetY: -0.565,
        usbY: -0.18,
        underglowY: -0.34,
        underglowH: 0.11,
        mountY: 0.02,
        breakY: -0.45,
      };

  // The lower case is one machined piece that meets the top frame at a single parting line.
  const BEVEL = 0.048;
  const lowerY = dims.topY - dims.topH - BEVEL * 2 + 0.008;
  const lowerH = lowerY - (dims.baseY - dims.baseH);

  const matSpec = CASE_MATERIALS.find((m) => m.id === config.case.material) ?? CASE_MATERIALS[0];
  const woodTex = useMemo(
    () => (config.case.material === 'wood' ? getWoodTexture(WALNUT) : null),
    [config.case.material]
  );
  const brushedMap = useMemo(
    () => (config.case.finish === 'brushed' ? getBrushedMetalRoughnessMap() : null),
    [config.case.finish]
  );

  const finishRoughnessOffset =
    config.case.finish === 'glossy'
      ? -0.2
      : config.case.finish === 'frosted'
        ? 0.16
        : config.case.finish === 'matte'
          ? 0.12
          : config.case.finish === 'brushed'
            ? -0.04
            : 0;

  const roughness = Math.max(0.08, Math.min(0.95, matSpec.roughness + finishRoughnessOffset));
  const isAcrylic = config.case.material === 'acrylic';
  const isPC = config.case.material === 'polycarbonate';
  const isTranslucentCase = xray || isPC || isAcrylic;
  const topOpacity = xray ? 0.2 : matSpec.opacity;
  const bottomOpacity = xray ? 0.28 : matSpec.opacity;

  // Alice unibody chevron geometries
  const aliceGeoms = useMemo(() => {
    if (!layout.isAlice) return null;
    const outerPad = bezelPad;
    return {
      base: getAliceSlabGeometry(config.case.material === 'acrylic' ? outerPad : innerPad + 0.06, dims.baseH),
      wall: getAliceCaseFrameGeometry(outerPad, innerPad, lowerH),
      acrylic: getAliceCaseFrameGeometry(outerPad, innerPad, dims.acrylicH),
      top: getAliceCaseFrameGeometry(outerPad, innerPad - 0.01, dims.topH),
      cavity: getAliceSlabGeometry(innerPad - 0.04, 0.015),
      underglow: getAliceSlabGeometry(outerPad + 0.04, dims.underglowH),
    };
  }, [layout.isAlice, config.case.material, bezelPad, innerPad, lowerH, dims.baseH, dims.acrylicH, dims.topH, dims.underglowH]);

  // Standard / Compact / Split per-section geometries
  const sectionGeoms = useMemo(() => {
    if (layout.isAlice) return [];
    return layout.sections.map((sec) => {
      const outerW = sec.width + bezelPad * 2;
      const outerD = sec.depth + bezelPad * 2;
      const innerW = sec.width + innerPad * 2;
      const innerD = sec.depth + innerPad * 2;
      const footing = sec.outline ? getFootPositions(sec.outline) : null;
      return {
        footing,
        cavity: sec.outline ? getSectionSlab(sec, 0.04, 0.015) : null,
        sec,
        outerW,
        outerD,
        innerW,
        innerD,
        base:
          config.case.material === 'acrylic'
            ? getSectionSlab(sec, bezelPad, dims.baseH, 0.34)
            : getSectionSlab(sec, innerPad + 0.06, dims.baseH, 0.2),
        wall: getSectionFrame(sec, bezelPad, innerPad, lowerH),
        acrylic: getSectionFrame(sec, bezelPad, innerPad, dims.acrylicH),
        top: getSectionFrame(sec, bezelPad, innerPad - 0.01, dims.topH),
        underglow: getSectionSlab(sec, bezelPad + 0.04, dims.underglowH, 0.36),
      };
    });
  }, [layout.isAlice, layout.sections, config.case.material, bezelPad, innerPad, lowerH, dims.baseH, dims.acrylicH, dims.topH, dims.underglowH]);

  const tmpColor = useMemo(() => new THREE.Color(), []);
  const underglowMatsRef = useRef<Array<THREE.MeshStandardMaterial | null>>([]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const lerpSpeed = 1 - Math.exp(-9 * dt);
    if (bottomRef.current) {
      bottomRef.current.position.y = THREE.MathUtils.lerp(
        bottomRef.current.position.y,
        bottomOffset,
        lerpSpeed
      );
    }
    if (topRef.current) {
      topRef.current.position.y = THREE.MathUtils.lerp(
        topRef.current.position.y,
        dims.topY + topOffset,
        lerpSpeed
      );
    }

    const targets = [underglowMatRef.current, ...underglowMatsRef.current].filter(
      (m): m is THREE.MeshStandardMaterial => Boolean(m)
    );
    if (targets.length > 0) {
      const { underglowMode, underglowColor, underglowBrightness } = config.rgb;
      for (const mat of targets) {
        if (underglowMode === 'off' || underglowBrightness <= 0.01) {
          mat.emissiveIntensity = 0;
          mat.opacity = 0;
        } else {
          const t = state.clock.elapsedTime;
          let intensity = underglowBrightness * 2.0;
          if (underglowMode === 'breathing') {
            intensity *= 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2));
          }
          if (underglowMode === 'rainbow') {
            tmpColor.setHSL((t * 0.14) % 1, 0.85, 0.62);
          } else {
            tmpColor.set(underglowColor);
          }
          mat.emissive.copy(tmpColor);
          mat.color.copy(tmpColor);
          mat.emissiveIntensity = intensity;
          mat.opacity = 0.88;
        }
      }
    }
  });

  const renderCaseMaterial = (opacity: number, depthWrite = true) =>
    woodTex ? (
      // Oiled hardwood: a soft satin coat over the grain
      <meshPhysicalMaterial
        key="wood"
        map={woodTex}
        metalness={0}
        roughness={Math.max(0.3, roughness - 0.2)}
        clearcoat={config.case.finish === 'glossy' ? 0.9 : 0.35}
        clearcoatRoughness={config.case.finish === 'glossy' ? 0.08 : 0.32}
        transparent={isTranslucentCase}
        opacity={opacity}
        depthWrite={depthWrite}
      />
    ) : isPC || isAcrylic ? (
      <meshPhysicalMaterial
        color={config.case.color}
        metalness={matSpec.metalness}
        roughness={roughness}
        clearcoat={isAcrylic ? 0.55 : 0.32}
        clearcoatRoughness={0.18}
        transparent
        opacity={opacity}
        depthWrite={depthWrite}
      />
    ) : (
      <meshStandardMaterial
        // A texture only takes effect on a fresh material, so make one when it comes or goes
        key={`metal_${Boolean(brushedMap)}`}
        roughnessMap={brushedMap ?? undefined}
        color={config.case.color}
        metalness={matSpec.metalness}
        roughness={roughness}
        transparent={isTranslucentCase}
        opacity={opacity}
        depthWrite={depthWrite}
      />
    );

  if (layout.isAlice && aliceGeoms) {
    return (
      <group>
        <group ref={bottomRef} position={[0, 0, 0]}>
          <mesh geometry={aliceGeoms.base} castShadow receiveShadow position={[0, dims.baseY, 0]}>
            {renderCaseMaterial(bottomOpacity)}
          </mesh>

          {isAcrylic ? (
            dims.acrylicYs.map((ly, idx) => (
              <mesh key={idx} geometry={aliceGeoms.acrylic} castShadow receiveShadow position={[0, ly, 0]}>
                <meshPhysicalMaterial
                  color={idx === 1 ? '#FFFFFF' : config.case.color}
                  roughness={idx === 1 ? 0.48 : 0.18}
                  clearcoat={0.5}
                  transparent
                  opacity={xray ? 0.22 : idx === 1 ? 0.58 : 0.72}
                  depthWrite={!xray}
                />
              </mesh>
            ))
          ) : (
            <mesh geometry={aliceGeoms.wall} castShadow receiveShadow position={[0, lowerY, 0]}>
              {renderCaseMaterial(bottomOpacity)}
            </mesh>
          )}

          {/* Machined brass center accent weight */}
          <mesh position={[0, dims.weightY, 0.5]} castShadow receiveShadow>
            <boxGeometry args={[5.8, 0.055, 2.2]} />
            <meshStandardMaterial color="#C8A559" metalness={0.92} roughness={0.22} />
          </mesh>

          {/* 4 corner rubber feet */}
          {[
            [-6.9, -2.4],
            [6.9, -2.4],
            [-7.4, 1.3],
            [7.4, 1.3],
          ].map(([fx, fz], i) => (
            <mesh key={i} position={[fx, dims.feetY, fz]} receiveShadow>
              <boxGeometry args={[0.92, 0.07, 0.28]} />
              <meshStandardMaterial color="#25282E" roughness={0.92} metalness={0} />
            </mesh>
          ))}

          {/* Rear center USB-C port frame */}
          <group position={[-0.5, dims.usbY, -1.86 - bezelPad]}>
            <mesh>
              <boxGeometry args={[0.68, isLowProfile ? 0.16 : 0.26, 0.1]} />
              <meshStandardMaterial color="#1E2025" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, -0.02]}>
              <boxGeometry args={[0.42, isLowProfile ? 0.08 : 0.11, 0.08]} />
              <meshStandardMaterial color="#9BA3B0" metalness={0.9} roughness={0.22} />
            </mesh>
          </group>

          {/* Underglow diffuser */}
          <mesh geometry={aliceGeoms.underglow} position={[0, dims.underglowY, 0]}>
            <meshStandardMaterial
              ref={underglowMatRef}
              color="#7DD3FC"
              emissive="#7DD3FC"
              emissiveIntensity={0}
              transparent
              opacity={0}
              toneMapped={false}
            />
          </mesh>

          {/* Dark recessed keywell floor */}
          {!isTranslucentCase && (
            <mesh geometry={aliceGeoms.cavity} position={[0, dims.cavityY, 0]} receiveShadow>
              <meshStandardMaterial color="#16181D" roughness={0.95} metalness={0} />
            </mesh>
          )}
        </group>

        <group ref={topRef} position={[0, dims.topY, 0]}>
          <mesh geometry={aliceGeoms.top} castShadow={!xray} receiveShadow>
            {renderCaseMaterial(topOpacity, !xray)}
          </mesh>
        </group>
      </group>
    );
  }

  return (
    <group>
      {/* Bottom Housing(s) */}
      <group ref={bottomRef} position={[0, 0, 0]}>
        {sectionGeoms.map(({ sec, outerW, outerD, innerW, innerD, base, wall, acrylic, underglow, footing, cavity }, secIdx) => {
          const sx = innerW / 2 - 0.16;
          const sz = innerD / 2 - 0.16;
          const standoffPositions = footing
            ? footing
            : config.case.mount === 'gasket'
              ? [
                  [-sx + Math.min(1.4, sx * 0.45), -sz],
                  [0, -sz],
                  [sx - Math.min(1.4, sx * 0.45), -sz],
                  [-sx + Math.min(1.4, sx * 0.45), sz],
                  [0, sz],
                  [sx - Math.min(1.4, sx * 0.45), sz],
                ]
              : [
                  [-sx + 0.65, -sz + 0.25],
                  [sx - 0.65, -sz + 0.25],
                  [-sx + 0.65, sz - 0.25],
                  [sx - 0.65, sz - 0.25],
                ];

          const feetInsetX = Math.min(0.95, outerW * 0.22);
          const feetPositions: Array<[number, number]> = footing ?? [
            [-outerW / 2 + feetInsetX, -outerD / 2 + 0.65],
            [outerW / 2 - feetInsetX, -outerD / 2 + 0.65],
            [-outerW / 2 + feetInsetX, outerD / 2 - 0.65],
            [outerW / 2 - feetInsetX, outerD / 2 - 0.65],
          ];

          return (
            <group key={sec.id} position={[sec.offsetX, 0, sec.offsetZ]} rotation={[0, sec.yaw, 0]}>
              <mesh geometry={base} castShadow receiveShadow position={[0, dims.baseY, 0]}>
                {renderCaseMaterial(bottomOpacity)}
              </mesh>

              {isAcrylic ? (
                dims.acrylicYs.map((ly, idx) => (
                  <mesh key={idx} geometry={acrylic} castShadow receiveShadow position={[0, ly, 0]}>
                    <meshPhysicalMaterial
                      color={idx === 1 ? '#FFFFFF' : config.case.color}
                      roughness={idx === 1 ? 0.48 : 0.18}
                      clearcoat={0.5}
                      transparent
                      opacity={xray ? 0.22 : idx === 1 ? 0.58 : 0.72}
                      depthWrite={!xray}
                    />
                  </mesh>
                ))
              ) : (
                <mesh geometry={wall} castShadow receiveShadow position={[0, lowerY, 0]}>
                  {renderCaseMaterial(bottomOpacity)}
                </mesh>
              )}

              {/* Machined brass rear bottom weight */}
              <mesh position={[0, dims.weightY, -0.25]} castShadow receiveShadow>
                <boxGeometry args={[outerW * 0.44, 0.055, outerD * (sec.outline ? 0.28 : 0.36)]} />
                <meshStandardMaterial color="#C8A559" metalness={0.92} roughness={0.22} />
              </mesh>

              {/* 4 Silicone Rubber Feet */}
              {feetPositions.map(([fx, fz], i) => (
                <mesh key={i} position={[fx, dims.feetY, fz]} receiveShadow>
                  <boxGeometry args={[Math.min(0.92, outerW * 0.18), 0.07, 0.28]} />
                  <meshStandardMaterial color="#25282E" roughness={0.92} metalness={0} />
                </mesh>
              ))}

              {/* Rear USB-C port. Only the left half of a split board talks to the computer. */}
              {secIdx === 0 && (
              <group position={[sec.screen?.x ?? -outerW * 0.22, dims.usbY, -outerD / 2 + (sec.screen ? 0.08 : -0.02)]}>
                <mesh>
                  <boxGeometry args={[0.68, isLowProfile ? 0.16 : 0.26, 0.1]} />
                  <meshStandardMaterial color="#1E2025" metalness={0.6} roughness={0.4} />
                </mesh>
                <mesh position={[0, 0, -0.02]}>
                  <boxGeometry args={[0.42, isLowProfile ? 0.08 : 0.11, 0.08]} />
                  <meshStandardMaterial color="#9BA3B0" metalness={0.9} roughness={0.22} />
                </mesh>
              </group>
              )}

              {/* Mount hardware detail */}
              {standoffPositions.map(([x, z], i) => (
                <mesh key={i} position={[x, dims.mountY, z]}>
                  {config.case.mount === 'gasket' ? (
                    <boxGeometry args={[0.82, 0.08, 0.14]} />
                  ) : (
                    <cylinderGeometry args={[0.09, 0.09, isLowProfile ? 0.12 : 0.18, 12]} />
                  )}
                  <meshStandardMaterial
                    color={config.case.mount === 'gasket' ? '#363A42' : '#CFA958'}
                    metalness={config.case.mount === 'gasket' ? 0.05 : 0.88}
                    roughness={config.case.mount === 'gasket' ? 0.85 : 0.25}
                  />
                </mesh>
              ))}

              {/* Case Underglow RGB Diffuser Strip */}
              <mesh geometry={underglow} position={[0, dims.underglowY, 0]}>
                <meshStandardMaterial
                  ref={(el) => {
                    underglowMatsRef.current[secIdx] = el;
                  }}
                  color="#7DD3FC"
                  emissive="#7DD3FC"
                  emissiveIntensity={0}
                  transparent
                  opacity={0}
                  toneMapped={false}
                />
              </mesh>

              {/* Subtle dark recessed keywell floor */}
              {!isTranslucentCase && cavity && (
                <mesh geometry={cavity} position={[0, dims.cavityY, 0]} receiveShadow>
                  <meshStandardMaterial color="#16181D" roughness={0.95} metalness={0} />
                </mesh>
              )}
              {!isTranslucentCase && !cavity && (
                <mesh position={[0, dims.cavityY, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[innerW - 0.06, innerD - 0.06]} />
                  <meshStandardMaterial color="#16181D" roughness={0.95} metalness={0} />
                </mesh>
              )}
            </group>
          );
        })}

        {/* Braided TRRS interconnect cable for 2-piece split keyboards */}
        {layout.isSplit && layout.sections.length === 2 && (
          <BridgeCable left={layout.sections[0]} right={layout.sections[1]} y={dims.usbY} />
        )}
      </group>

      {/* Top Bezel Frame(s) */}
      <group ref={topRef} position={[0, dims.topY, 0]}>
        {sectionGeoms.map(({ sec, outerW, outerD, top, footing }) => (
          <group key={sec.id} position={[sec.offsetX, 0, sec.offsetZ]} rotation={[0, sec.yaw, 0]}>
            <mesh geometry={top} castShadow={!xray} receiveShadow>
              {renderCaseMaterial(topOpacity, !xray)}
            </mesh>
            {sec.screen && <StatusScreen at={sec.screen} side={sec.offsetX < 0 ? 'left' : 'right'} y={isLowProfile ? -0.04 : -0.1} />}
            {config.mods.forceBreak &&
              (footing ?? [
                [-outerW / 2 + 0.35, -outerD / 2 + 0.35],
                [outerW / 2 - 0.35, -outerD / 2 + 0.35],
                [-outerW / 2 + 0.35, outerD / 2 - 0.35],
                [outerW / 2 - 0.35, outerD / 2 - 0.35],
              ]).map(([fx, fz], i) => (
                <mesh key={i} position={[fx, dims.breakY, fz]}>
                  <boxGeometry args={[0.24, 0.035, 0.24]} />
                  <meshStandardMaterial color="#E07A5F" roughness={0.85} />
                </mesh>
              ))}
          </group>
        ))}
      </group>
    </group>
  );
}
