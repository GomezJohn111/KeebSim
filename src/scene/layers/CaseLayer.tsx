import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CASE_MATERIALS } from '../../data/catalog';
import { KeyboardConfig } from '../../types/keyboard';
import { getCaseFrameGeometry, getRoundedSlabGeometry } from '../geometries';
import { getBrushedMetalRoughnessMap, getWoodTexture } from '../textures';

interface CaseLayerProps {
  config: KeyboardConfig;
  totalWidth: number;
  totalDepth: number;
  bottomOffset: number;
  topOffset: number;
  xray: boolean;
}

export function CaseLayer({
  config,
  totalWidth,
  totalDepth,
  bottomOffset,
  topOffset,
  xray,
}: CaseLayerProps) {
  const bottomRef = useRef<THREE.Group>(null);
  const topRef = useRef<THREE.Group>(null);
  const underglowMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const outerW = totalWidth + 0.96;
  const outerD = totalDepth + 0.96;
  const innerW = totalWidth + 0.14;
  const innerD = totalDepth + 0.14;

  const baseGeom = useMemo(
    () => getRoundedSlabGeometry(outerW, outerD, 0.42, 0.34),
    [outerW, outerD]
  );
  const lowerWallGeom = useMemo(
    () => getCaseFrameGeometry(outerW, outerD, innerW, innerD, 0.32, 0.34),
    [outerW, outerD, innerW, innerD]
  );
  const acrylicSheetGeom = useMemo(
    () => getCaseFrameGeometry(outerW, outerD, innerW, innerD, 0.15, 0.34),
    [outerW, outerD, innerW, innerD]
  );
  const topBezelGeom = useMemo(
    () => getCaseFrameGeometry(outerW + 0.02, outerD + 0.02, innerW - 0.02, innerD - 0.02, 0.42, 0.34),
    [outerW, outerD, innerW, innerD]
  );
  const underglowGeom = useMemo(
    () => getRoundedSlabGeometry(outerW + 0.08, outerD + 0.08, 0.11, 0.36),
    [outerW, outerD]
  );

  const matSpec = CASE_MATERIALS.find((m) => m.id === config.case.material) ?? CASE_MATERIALS[0];
  const woodTex = useMemo(
    () => (config.case.material === 'wood' ? getWoodTexture(config.case.color) : null),
    [config.case.material, config.case.color]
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

  const tmpColor = useMemo(() => new THREE.Color(), []);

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
        0.5 + topOffset,
        lerpSpeed
      );
    }
    if (underglowMatRef.current) {
      const { underglowMode, underglowColor, underglowBrightness } = config.rgb;
      if (underglowMode === 'off' || underglowBrightness <= 0.01) {
        underglowMatRef.current.emissiveIntensity = 0;
        underglowMatRef.current.opacity = 0;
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
        underglowMatRef.current.emissive.copy(tmpColor);
        underglowMatRef.current.color.copy(tmpColor);
        underglowMatRef.current.emissiveIntensity = intensity;
        underglowMatRef.current.opacity = 0.88;
      }
    }
  });

  const standoffPositions = useMemo(() => {
    const sx = innerW / 2 - 0.16;
    const sz = innerD / 2 - 0.16;
    if (config.case.mount === 'gasket') {
      return [
        [-sx + 1.8, -sz], [0, -sz], [sx - 1.8, -sz],
        [-sx + 1.8, sz], [0, sz], [sx - 1.8, sz],
        [-sx, 0], [sx, 0],
      ];
    }
    return [
      [-sx + 0.9, -sz + 0.3], [0, -sz + 0.3], [sx - 0.9, -sz + 0.3],
      [-sx + 0.9, sz - 0.3], [0, sz - 0.3], [sx - 0.9, sz - 0.3],
    ];
  }, [innerW, innerD, config.case.mount]);

  const feetPositions: Array<[number, number]> = [
    [-outerW / 2 + 0.95, -outerD / 2 + 0.72],
    [outerW / 2 - 0.95, -outerD / 2 + 0.72],
    [-outerW / 2 + 0.95, outerD / 2 - 0.72],
    [outerW / 2 - 0.95, outerD / 2 - 0.72],
  ];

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

  return (
    <group>
      {/* Bottom Housing */}
      <group ref={bottomRef} position={[0, 0, 0]}>
        <mesh geometry={baseGeom} castShadow receiveShadow position={[0, -0.1, 0]}>
          {renderCaseMaterial(bottomOpacity)}
        </mesh>

        {/* Lower wall cavity (stacked sheets for Acrylic!) */}
        {isAcrylic ? (
          [0.06, 0.22, 0.38].map((ly, idx) => (
            <mesh key={idx} geometry={acrylicSheetGeom} castShadow receiveShadow position={[0, ly, 0]}>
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
          <mesh geometry={lowerWallGeom} castShadow receiveShadow position={[0, 0.22, 0]}>
            {renderCaseMaterial(bottomOpacity)}
          </mesh>
        )}

        {/* Machined brass rear bottom weight */}
        <mesh position={[0, -0.535, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[outerW * 0.44, 0.06, outerD * 0.36]} />
          <meshStandardMaterial color="#C8A559" metalness={0.92} roughness={0.22} />
        </mesh>

        {/* 4 Silicone Rubber Feet */}
        {feetPositions.map(([fx, fz], i) => (
          <mesh key={i} position={[fx, -0.56, fz]} receiveShadow>
            <boxGeometry args={[0.92, 0.07, 0.28]} />
            <meshStandardMaterial color="#25282E" roughness={0.92} metalness={0} />
          </mesh>
        ))}

        {/* Rear recessed USB-C port frame */}
        <group position={[-outerW * 0.28, -0.18, -outerD / 2 - 0.02]}>
          <mesh>
            <boxGeometry args={[0.68, 0.26, 0.1]} />
            <meshStandardMaterial color="#1E2025" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <boxGeometry args={[0.42, 0.11, 0.08]} />
            <meshStandardMaterial color="#9BA3B0" metalness={0.9} roughness={0.22} />
          </mesh>
        </group>

        {/* Mount hardware detail */}
        {standoffPositions.map(([x, z], i) => (
          <mesh key={i} position={[x, 0.02, z]}>
            {config.case.mount === 'gasket' ? (
              <boxGeometry args={[0.95, 0.1, 0.16]} />
            ) : (
              <cylinderGeometry args={[0.1, 0.1, 0.2, 12]} />
            )}
            <meshStandardMaterial
              color={config.case.mount === 'gasket' ? '#363A42' : '#CFA958'}
              metalness={config.case.mount === 'gasket' ? 0.05 : 0.88}
              roughness={config.case.mount === 'gasket' ? 0.85 : 0.25}
            />
          </mesh>
        ))}

        {/* Case Underglow RGB Diffuser Strip */}
        <mesh geometry={underglowGeom} position={[0, -0.34, 0]}>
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
      </group>

      {/* Top Bezel Frame */}
      <group ref={topRef} position={[0, 0.5, 0]}>
        <mesh geometry={topBezelGeom} castShadow={!xray} receiveShadow>
          {renderCaseMaterial(topOpacity, !xray)}
        </mesh>
        {config.mods.forceBreak &&
          [
            [-outerW / 2 + 0.35, -outerD / 2 + 0.35],
            [outerW / 2 - 0.35, -outerD / 2 + 0.35],
            [-outerW / 2 + 0.35, outerD / 2 - 0.35],
            [outerW / 2 - 0.35, outerD / 2 - 0.35],
          ].map(([fx, fz], i) => (
            <mesh key={i} position={[fx, -0.45, fz]}>
              <boxGeometry args={[0.26, 0.04, 0.26]} />
              <meshStandardMaterial color="#E07A5F" roughness={0.85} />
            </mesh>
          ))}
      </group>
    </group>
  );
}
