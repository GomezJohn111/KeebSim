import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CASE_FOAMS } from '../../data/catalog';
import { KeyboardConfig } from '../../types/keyboard';
import { getRoundedSlabGeometry } from '../geometries';
import { LayerOffsets } from '../layerOffsets';
import { getFoamTexture, getPaintersTapeTexture } from '../textures';

interface ModsLayerProps {
  config: KeyboardConfig;
  totalWidth: number;
  totalDepth: number;
  offsets: LayerOffsets;
}

export function ModsLayer({ config, totalWidth, totalDepth, offsets }: ModsLayerProps) {
  const caseFoamRef = useRef<THREE.Group>(null);
  const tapeRef = useRef<THREE.Group>(null);
  const midBaseRef = useRef<THREE.Group>(null);
  const peRef = useRef<THREE.Group>(null);
  const plateFoamRef = useRef<THREE.Group>(null);

  const w = totalWidth - 0.04;
  const d = totalDepth - 0.04;

  const caseFoamGeom = useMemo(() => getRoundedSlabGeometry(w, d, 0.14, 0.14), [w, d]);
  const tapeGeom = useMemo(() => getRoundedSlabGeometry(w - 0.08, d - 0.08, 0.028, 0.08), [w, d]);
  const midBaseGeom = useMemo(() => getRoundedSlabGeometry(w, d, 0.09, 0.12), [w, d]);
  const thinSheetGeom = useMemo(() => getRoundedSlabGeometry(w - 0.06, d - 0.06, 0.04, 0.1), [w, d]);

  const foamSpec = CASE_FOAMS.find((f) => f.id === config.mods.caseFoam) ?? CASE_FOAMS[0];
  const foamTex = useMemo(() => getFoamTexture(foamSpec.color), [foamSpec.color]);
  const tapeTex = useMemo(() => getPaintersTapeTexture(), []);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    if (caseFoamRef.current)
      caseFoamRef.current.position.y = THREE.MathUtils.lerp(caseFoamRef.current.position.y, -0.02 + offsets.caseFoam, k);
    if (tapeRef.current)
      tapeRef.current.position.y = THREE.MathUtils.lerp(tapeRef.current.position.y, 0.07 + offsets.tapeMod, k);
    if (midBaseRef.current)
      midBaseRef.current.position.y = THREE.MathUtils.lerp(midBaseRef.current.position.y, 0.14 + offsets.midBase, k);
    if (peRef.current)
      peRef.current.position.y = THREE.MathUtils.lerp(peRef.current.position.y, 0.21 + offsets.pePad, k);
    if (plateFoamRef.current)
      plateFoamRef.current.position.y = THREE.MathUtils.lerp(plateFoamRef.current.position.y, 0.27 + offsets.plateFoam, k);
  });

  return (
    <group>
      {/* Case Foam (Poron / EVA / Silicone) */}
      <group ref={caseFoamRef} position={[0, -0.02, 0]} visible={config.mods.caseFoam !== 'none'}>
        <mesh geometry={caseFoamGeom} castShadow receiveShadow>
          <meshStandardMaterial
            map={config.mods.caseFoam === 'silicone' ? undefined : foamTex}
            color={config.mods.caseFoam === 'silicone' ? '#7D8590' : '#FFFFFF'}
            roughness={config.mods.caseFoam === 'silicone' ? 0.55 : 0.94}
            metalness={0}
          />
        </mesh>
      </group>

      {/* Tempest Tape Mod (1-3 stacked blue painter's tape sheets) */}
      <group ref={tapeRef} position={[0, 0.07, 0]} visible={config.mods.tapeModLayers > 0}>
        {Array.from({ length: config.mods.tapeModLayers }).map((_, idx) => (
          <mesh
            key={idx}
            geometry={tapeGeom}
            position={[0, idx * 0.036, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              map={tapeTex}
              color={idx === 1 ? '#5CA0E0' : idx === 2 ? '#78B6EE' : '#FFFFFF'}
              roughness={0.86}
              metalness={0}
            />
          </mesh>
        ))}
      </group>

      {/* Structural Acoustic Mid-Base (neutral matte charcoal slate, no PCB clutter) */}
      <group ref={midBaseRef} position={[0, 0.14, 0]}>
        <mesh geometry={midBaseGeom} castShadow receiveShadow>
          <meshStandardMaterial color="#252930" roughness={0.62} metalness={0.18} />
        </mesh>
      </group>

      {/* PE Switch Pad (milky translucent acoustic sheet) */}
      <group ref={peRef} position={[0, 0.21, 0]} visible={config.mods.peSwitchPad}>
        <mesh geometry={thinSheetGeom} receiveShadow>
          <meshStandardMaterial
            color="#F0F3F6"
            roughness={0.68}
            metalness={0}
            transparent
            opacity={0.78}
          />
        </mesh>
      </group>

      {/* Plate Foam */}
      <group ref={plateFoamRef} position={[0, 0.27, 0]} visible={config.mods.plateFoam}>
        <mesh geometry={thinSheetGeom} castShadow receiveShadow>
          <meshStandardMaterial
            map={foamTex}
            color="#2F333B"
            roughness={0.95}
            metalness={0}
          />
        </mesh>
      </group>
    </group>
  );
}
