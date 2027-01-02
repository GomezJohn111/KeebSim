import { useMemo } from 'react';
import { DESKMAT_MATERIALS } from '../../data/catalog';
import { KeyboardConfig } from '../../types/keyboard';
import { getRoundedSlabGeometry } from '../geometries';
import { getFabricTexture, getWoodTexture } from '../textures';

interface DeskmatLayerProps {
  config: KeyboardConfig;
  totalWidth: number;
  totalDepth: number;
}

export function DeskmatLayer({ config, totalWidth, totalDepth }: DeskmatLayerProps) {
  const matSpec =
    DESKMAT_MATERIALS.find((m) => m.id === config.deskmat.material) ?? DESKMAT_MATERIALS[0];

  const matW = totalWidth + 7.2;
  const matD = totalDepth + 5.0;

  const geom = useMemo(() => getRoundedSlabGeometry(matW, matD, 0.08, 0.5), [matW, matD]);
  const borderGeom = useMemo(
    () => getRoundedSlabGeometry(matW + 0.07, matD + 0.07, 0.055, 0.53),
    [matW, matD]
  );

  const texture = useMemo(() => {
    if (config.deskmat.material === 'wood-desk') {
      return getWoodTexture(config.deskmat.color, 4);
    }
    if (config.deskmat.material === 'cloth' || config.deskmat.material === 'felt') {
      return getFabricTexture(config.deskmat.color, config.deskmat.material);
    }
    return null;
  }, [config.deskmat.material, config.deskmat.color]);

  // Seamless pure Floating Studio — zero rectangular border around keyboard area!
  if (config.deskmat.material === 'none') {
    return null;
  }

  const isGlass = config.deskmat.material === 'glass';
  const isStitched = config.deskmat.material === 'cloth' || config.deskmat.material === 'felt';
  const matY = config.formFactor === 'low-profile' ? -0.4 : -0.61;

  return (
    <group position={[0, matY, 0]}>
      <mesh geometry={geom} receiveShadow position={[0, 0, 0]}>
        <meshStandardMaterial
          key={config.deskmat.material}
          map={texture ?? undefined}
          color={texture ? '#FFFFFF' : config.deskmat.color}
          roughness={matSpec.roughness}
          metalness={matSpec.metalness}
          transparent={isGlass}
          opacity={isGlass ? 0.52 : 1}
        />
      </mesh>
      {isStitched && (
        <mesh geometry={borderGeom} receiveShadow position={[0, -0.018, 0]}>
          <meshStandardMaterial
            color={config.deskmat.color}
            roughness={0.96}
            metalness={0}
          />
        </mesh>
      )}
    </group>
  );
}
