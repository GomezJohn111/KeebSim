import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CASE_FOAMS } from '../../data/catalog';
import { KeyboardConfig, LayoutGeometry } from '../../types/keyboard';
import { getAliceSlabGeometry, getRoundedSlabGeometry } from '../geometries';
import { LayerOffsets } from '../layerOffsets';
import { getFoamTexture, getPaintersTapeTexture } from '../textures';

interface ModsLayerProps {
  config: KeyboardConfig;
  layout: LayoutGeometry;
  offsets: LayerOffsets;
}

export function ModsLayer({ config, layout, offsets }: ModsLayerProps) {
  const caseFoamRef = useRef<THREE.Group>(null);
  const tapeRef = useRef<THREE.Group>(null);
  const midBaseRef = useRef<THREE.Group>(null);
  const peRef = useRef<THREE.Group>(null);
  const plateFoamRef = useRef<THREE.Group>(null);

  const isLowProfile = config.formFactor === 'low-profile';
  const yPos = isLowProfile
    ? { caseFoam: -0.04, tape: 0.01, midBase: 0.05, pe: 0.1, plateFoam: 0.14 }
    : { caseFoam: -0.02, tape: 0.07, midBase: 0.14, pe: 0.21, plateFoam: 0.27 };
  const h = isLowProfile
    ? { foam: 0.08, tape: 0.018, mid: 0.05, thin: 0.024 }
    : { foam: 0.14, tape: 0.028, mid: 0.09, thin: 0.04 };

  const aliceGeoms = useMemo(() => {
    if (!layout.isAlice) return null;
    return {
      caseFoam: getAliceSlabGeometry(-0.02, h.foam),
      tape: getAliceSlabGeometry(-0.06, h.tape),
      midBase: getAliceSlabGeometry(-0.02, h.mid),
      thin: getAliceSlabGeometry(-0.05, h.thin),
    };
  }, [layout.isAlice, h.foam, h.tape, h.mid, h.thin]);

  const sectionGeoms = useMemo(() => {
    if (layout.isAlice) return [];
    return layout.sections.map((sec) => {
      const w = sec.width - 0.04;
      const d = sec.depth - 0.04;
      return {
        sec,
        caseFoam: getRoundedSlabGeometry(w, d, h.foam, 0.14),
        tape: getRoundedSlabGeometry(w - 0.08, d - 0.08, h.tape, 0.08),
        midBase: getRoundedSlabGeometry(w, d, h.mid, 0.12),
        thin: getRoundedSlabGeometry(w - 0.06, d - 0.06, h.thin, 0.1),
      };
    });
  }, [layout.isAlice, layout.sections, h.foam, h.tape, h.mid, h.thin]);

  const foamSpec = CASE_FOAMS.find((f) => f.id === config.mods.caseFoam) ?? CASE_FOAMS[0];
  const foamTex = useMemo(() => getFoamTexture(foamSpec.color), [foamSpec.color]);
  const tapeTex = useMemo(() => getPaintersTapeTexture(), []);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    if (caseFoamRef.current)
      caseFoamRef.current.position.y = THREE.MathUtils.lerp(caseFoamRef.current.position.y, yPos.caseFoam + offsets.caseFoam, k);
    if (tapeRef.current)
      tapeRef.current.position.y = THREE.MathUtils.lerp(tapeRef.current.position.y, yPos.tape + offsets.tapeMod, k);
    if (midBaseRef.current)
      midBaseRef.current.position.y = THREE.MathUtils.lerp(midBaseRef.current.position.y, yPos.midBase + offsets.midBase, k);
    if (peRef.current)
      peRef.current.position.y = THREE.MathUtils.lerp(peRef.current.position.y, yPos.pe + offsets.pePad, k);
    if (plateFoamRef.current)
      plateFoamRef.current.position.y = THREE.MathUtils.lerp(plateFoamRef.current.position.y, yPos.plateFoam + offsets.plateFoam, k);
  });

  const renderForSections = (
    kind: 'caseFoam' | 'tape' | 'midBase' | 'thin',
    renderMesh: (geom: THREE.BufferGeometry, keyPrefix: string) => React.ReactNode
  ) => {
    if (layout.isAlice && aliceGeoms) {
      return renderMesh(aliceGeoms[kind], 'alice');
    }
    return sectionGeoms.map((sg) => (
      <group key={sg.sec.id} position={[sg.sec.offsetX, 0, sg.sec.offsetZ]} rotation={[0, sg.sec.yaw, 0]}>
        {renderMesh(sg[kind], sg.sec.id)}
      </group>
    ));
  };

  return (
    <group>
      {/* Case Foam (Poron / EVA / Silicone) */}
      <group ref={caseFoamRef} position={[0, yPos.caseFoam, 0]} visible={config.mods.caseFoam !== 'none'}>
        {renderForSections('caseFoam', (geom) => (
          <mesh geometry={geom} castShadow receiveShadow>
            <meshStandardMaterial
              key={config.mods.caseFoam}
              map={config.mods.caseFoam === 'silicone' ? undefined : foamTex}
              color={config.mods.caseFoam === 'silicone' ? '#7D8590' : '#FFFFFF'}
              roughness={config.mods.caseFoam === 'silicone' ? 0.55 : 0.94}
              metalness={0}
            />
          </mesh>
        ))}
      </group>

      {/* Tempest Tape Mod (1-3 stacked blue painter's tape sheets) */}
      <group ref={tapeRef} position={[0, yPos.tape, 0]} visible={config.mods.tapeModLayers > 0}>
        {renderForSections('tape', (geom, keyPrefix) =>
          Array.from({ length: config.mods.tapeModLayers }).map((_, idx) => (
            <mesh
              key={`${keyPrefix}_${idx}`}
              geometry={geom}
              position={[0, idx * (isLowProfile ? 0.022 : 0.036), 0]}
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
          ))
        )}
      </group>

      {/* Structural Acoustic Mid-Base */}
      <group ref={midBaseRef} position={[0, yPos.midBase, 0]}>
        {renderForSections('midBase', (geom) => (
          <mesh geometry={geom} castShadow receiveShadow>
            <meshStandardMaterial color="#252930" roughness={0.62} metalness={0.18} />
          </mesh>
        ))}
      </group>

      {/* PE Switch Pad */}
      <group ref={peRef} position={[0, yPos.pe, 0]} visible={config.mods.peSwitchPad}>
        {renderForSections('thin', (geom) => (
          <mesh geometry={geom} receiveShadow>
            <meshStandardMaterial
              color="#F0F3F6"
              roughness={0.68}
              metalness={0}
              transparent
              opacity={0.78}
            />
          </mesh>
        ))}
      </group>

      {/* Plate Foam */}
      <group ref={plateFoamRef} position={[0, yPos.plateFoam, 0]} visible={config.mods.plateFoam}>
        {renderForSections('thin', (geom) => (
          <mesh geometry={geom} castShadow receiveShadow>
            <meshStandardMaterial
              map={foamTex}
              color="#2F333B"
              roughness={0.95}
              metalness={0}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
