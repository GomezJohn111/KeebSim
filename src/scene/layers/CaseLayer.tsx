import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CASE_MATERIALS, WALNUT } from '../../data/catalog';
import { KeyboardConfig, LayoutGeometry, LayoutSection } from '../../types/keyboard';
import {
  getAliceCaseFrameGeometry,
  getAliceSlabGeometry,
  getCaseFrameGeometry,
  getRoundedSlabGeometry,
} from '../geometries';
import { getBrushedMetalRoughnessMap, getWoodTexture } from '../textures';

interface CaseLayerProps {
  config: KeyboardConfig;
  layout: LayoutGeometry;
  bottomOffset: number;
  topOffset: number;
  xray: boolean;
}

function TrrsCable({ left, right, y }: { left: LayoutSection; right: LayoutSection; y: number }) {
  const cableData = useMemo(() => {
    const getRearInner = (sec: LayoutSection, side: 'left' | 'right') => {
      const lx = side === 'left' ? sec.width / 2 + 0.14 : -sec.width / 2 - 0.14;
      const lz = -sec.depth / 2 + 0.55;
      const cos = Math.cos(sec.yaw);
      const sin = Math.sin(sec.yaw);
      return new THREE.Vector3(
        sec.offsetX + lx * cos + lz * sin,
        y,
        sec.offsetZ - lx * sin + lz * cos
      );
    };
    const p0 = getRearInner(left, 'left');
    const p3 = getRearInner(right, 'right');
    const midX = (p0.x + p3.x) / 2;
    const minZ = Math.min(p0.z, p3.z);
    const curve = new THREE.CatmullRomCurve3([
      p0,
      new THREE.Vector3(p0.x + 0.65, y - 0.04, minZ - 0.55),
      new THREE.Vector3(midX, y - 0.07, minZ - 0.92),
      new THREE.Vector3(p3.x - 0.65, y - 0.04, minZ - 0.55),
      p3,
    ]);
    const tube = new THREE.TubeGeometry(curve, 32, 0.055, 8, false);
    return { tube, p0, p3 };
  }, [left, right, y]);

  return (
    <group>
      <mesh geometry={cableData.tube} castShadow receiveShadow>
        <meshStandardMaterial color="#2C3038" roughness={0.78} metalness={0.08} />
      </mesh>
      {[cableData.p0, cableData.p3].map((pt, i) => (
        <mesh key={i} position={[pt.x, pt.y, pt.z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.095, 0.095, 0.24, 12]} />
          <meshStandardMaterial color="#A3AAB5" metalness={0.88} roughness={0.24} />
        </mesh>
      ))}
    </group>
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
      return {
        sec,
        outerW,
        outerD,
        innerW,
        innerD,
        base:
          config.case.material === 'acrylic'
            ? getRoundedSlabGeometry(outerW, outerD, dims.baseH, 0.34)
            : getRoundedSlabGeometry(innerW + 0.12, innerD + 0.12, dims.baseH, 0.2),
        wall: getCaseFrameGeometry(outerW, outerD, innerW, innerD, lowerH, 0.34),
        acrylic: getCaseFrameGeometry(outerW, outerD, innerW, innerD, dims.acrylicH, 0.34),
        top: getCaseFrameGeometry(outerW, outerD, innerW - 0.02, innerD - 0.02, dims.topH, 0.34),
        underglow: getRoundedSlabGeometry(outerW + 0.08, outerD + 0.08, dims.underglowH, 0.36),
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
    isPC || isAcrylic ? (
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
        key={`${Boolean(woodTex)}_${Boolean(brushedMap)}`}
        map={woodTex ?? undefined}
        roughnessMap={brushedMap ?? undefined}
        color={woodTex ? '#FFFFFF' : config.case.color}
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
          <mesh position={[0, dims.weightY, -0.35]} castShadow receiveShadow>
            <boxGeometry args={[5.8, 0.055, 2.2]} />
            <meshStandardMaterial color="#C8A559" metalness={0.92} roughness={0.22} />
          </mesh>

          {/* 4 corner rubber feet */}
          {[
            [-7.4, -1.2],
            [7.4, -1.2],
            [-6.8, 2.2],
            [6.8, 2.2],
          ].map(([fx, fz], i) => (
            <mesh key={i} position={[fx, dims.feetY, fz]} receiveShadow>
              <boxGeometry args={[0.92, 0.07, 0.28]} />
              <meshStandardMaterial color="#25282E" roughness={0.92} metalness={0} />
            </mesh>
          ))}

          {/* Rear center USB-C port frame */}
          <group position={[0, dims.usbY, -3.55 - bezelPad]}>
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
        {sectionGeoms.map(({ sec, outerW, outerD, innerW, innerD, base, wall, acrylic, underglow }, secIdx) => {
          const sx = innerW / 2 - 0.16;
          const sz = innerD / 2 - 0.16;
          const standoffPositions =
            config.case.mount === 'gasket'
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
          const feetPositions: Array<[number, number]> = [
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
                <boxGeometry args={[outerW * 0.44, 0.055, outerD * 0.36]} />
                <meshStandardMaterial color="#C8A559" metalness={0.92} roughness={0.22} />
              </mesh>

              {/* 4 Silicone Rubber Feet */}
              {feetPositions.map(([fx, fz], i) => (
                <mesh key={i} position={[fx, dims.feetY, fz]} receiveShadow>
                  <boxGeometry args={[Math.min(0.92, outerW * 0.18), 0.07, 0.28]} />
                  <meshStandardMaterial color="#25282E" roughness={0.92} metalness={0} />
                </mesh>
              ))}

              {/* Rear recessed USB-C port frame */}
              <group position={[-outerW * 0.22, dims.usbY, -outerD / 2 - 0.02]}>
                <mesh>
                  <boxGeometry args={[0.68, isLowProfile ? 0.16 : 0.26, 0.1]} />
                  <meshStandardMaterial color="#1E2025" metalness={0.6} roughness={0.4} />
                </mesh>
                <mesh position={[0, 0, -0.02]}>
                  <boxGeometry args={[0.42, isLowProfile ? 0.08 : 0.11, 0.08]} />
                  <meshStandardMaterial color="#9BA3B0" metalness={0.9} roughness={0.22} />
                </mesh>
              </group>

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
              {!isTranslucentCase && (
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
          <TrrsCable left={layout.sections[0]} right={layout.sections[1]} y={dims.usbY} />
        )}
      </group>

      {/* Top Bezel Frame(s) */}
      <group ref={topRef} position={[0, dims.topY, 0]}>
        {sectionGeoms.map(({ sec, outerW, outerD, top }) => (
          <group key={sec.id} position={[sec.offsetX, 0, sec.offsetZ]} rotation={[0, sec.yaw, 0]}>
            <mesh geometry={top} castShadow={!xray} receiveShadow>
              {renderCaseMaterial(topOpacity, !xray)}
            </mesh>
            {config.mods.forceBreak &&
              [
                [-outerW / 2 + 0.35, -outerD / 2 + 0.35],
                [outerW / 2 - 0.35, -outerD / 2 + 0.35],
                [-outerW / 2 + 0.35, outerD / 2 - 0.35],
                [outerW / 2 - 0.35, outerD / 2 - 0.35],
              ].map(([fx, fz], i) => (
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
