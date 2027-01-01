import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PLATES } from '../../data/catalog';
import { KeyboardConfig, LayoutGeometry } from '../../types/keyboard';
import { getAliceSlabGeometry, getRoundedSlabGeometry } from '../geometries';
import { getCarbonFiberTexture } from '../textures';

interface PlateLayerProps {
  config: KeyboardConfig;
  layout: LayoutGeometry;
  offset: number;
}

export function PlateLayer({ config, layout, offset }: PlateLayerProps) {
  const ref = useRef<THREE.Group>(null);
  const spec = PLATES.find((p) => p.id === config.plate) ?? PLATES[0];
  const isLowProfile = config.formFactor === 'low-profile';
  const baseY = isLowProfile ? 0.18 : 0.34;
  const h = isLowProfile ? 0.05 : 0.08;

  const aliceGeom = useMemo(
    () => (layout.isAlice ? getAliceSlabGeometry(0.02, h) : null),
    [layout.isAlice, h]
  );

  const sectionGeoms = useMemo(() => {
    if (layout.isAlice) return [];
    return layout.sections.map((sec) => ({
      sec,
      geom: getRoundedSlabGeometry(sec.width + 0.04, sec.depth + 0.04, h, 0.14),
    }));
  }, [layout.isAlice, layout.sections, h]);

  const carbonTex = useMemo(
    () => (config.plate === 'carbon-fiber' ? getCarbonFiberTexture() : null),
    [config.plate]
  );

  useFrame((_, delta) => {
    if (!ref.current) return;
    const k = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, baseY + offset, k);
  });

  const mat = (
    <meshStandardMaterial
      key={String(Boolean(carbonTex))}
      map={carbonTex ?? undefined}
      color={carbonTex ? '#FFFFFF' : spec.color}
      metalness={spec.metalness}
      roughness={spec.roughness}
      transparent={spec.opacity < 1}
      opacity={spec.opacity}
    />
  );

  return (
    <group ref={ref} position={[0, baseY, 0]}>
      {layout.isAlice && aliceGeom ? (
        <mesh geometry={aliceGeom} castShadow receiveShadow>
          {mat}
        </mesh>
      ) : (
        sectionGeoms.map(({ sec, geom }) => (
          <group key={sec.id} position={[sec.offsetX, 0, sec.offsetZ]} rotation={[0, sec.yaw, 0]}>
            <mesh geometry={geom} castShadow receiveShadow>
              {mat}
            </mesh>
            {config.plate === 'fr4' && (
              <mesh position={[0, -0.005, 0]}>
                <boxGeometry args={[sec.width + 0.08, h * 0.5, sec.depth + 0.08]} />
                <meshStandardMaterial color="#C8A252" metalness={0.85} roughness={0.28} />
              </mesh>
            )}
          </group>
        ))
      )}
    </group>
  );
}
