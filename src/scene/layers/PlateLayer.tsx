import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PLATES } from '../../data/catalog';
import { KeyboardConfig } from '../../types/keyboard';
import { getRoundedSlabGeometry } from '../geometries';
import { getCarbonFiberTexture } from '../textures';

interface PlateLayerProps {
  config: KeyboardConfig;
  totalWidth: number;
  totalDepth: number;
  offset: number;
}

export function PlateLayer({ config, totalWidth, totalDepth, offset }: PlateLayerProps) {
  const ref = useRef<THREE.Group>(null);
  const spec = PLATES.find((p) => p.id === config.plate) ?? PLATES[0];

  const geom = useMemo(
    () => getRoundedSlabGeometry(totalWidth + 0.04, totalDepth + 0.04, 0.08, 0.14),
    [totalWidth, totalDepth]
  );

  const carbonTex = useMemo(
    () => (config.plate === 'carbon-fiber' ? getCarbonFiberTexture() : null),
    [config.plate]
  );

  useFrame((_, delta) => {
    if (!ref.current) return;
    const k = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, 0.34 + offset, k);
  });

  return (
    <group ref={ref} position={[0, 0.34, 0]}>
      <mesh geometry={geom} castShadow receiveShadow>
        <meshStandardMaterial
          map={carbonTex ?? undefined}
          color={carbonTex ? '#FFFFFF' : spec.color}
          metalness={spec.metalness}
          roughness={spec.roughness}
          transparent={spec.opacity < 1}
          opacity={spec.opacity}
        />
      </mesh>
      {/* Subtle FR4 gold accent perimeter */}
      {config.plate === 'fr4' && (
        <mesh position={[0, -0.005, 0]}>
          <boxGeometry args={[totalWidth + 0.08, 0.04, totalDepth + 0.08]} />
          <meshStandardMaterial color="#C8A252" metalness={0.85} roughness={0.28} />
        </mesh>
      )}
    </group>
  );
}
