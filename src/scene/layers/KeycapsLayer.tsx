import { useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../../audio/soundEngine';
import { ArtisanId, KeyboardConfig, KeyDef } from '../../types/keyboard';
import { keyStateBus } from '../../utils/keyStateBus';
import { getKeycapBodyGeometry, getKeycapTopPlaneGeometry, UNIT } from '../geometries';
import { getKeycapLegendTexture } from '../textures';

interface KeycapsLayerProps {
  keys: KeyDef[];
  totalWidth: number;
  totalDepth: number;
  knobPos?: { x: number; y: number };
  config: KeyboardConfig;
  offset: number;
  paintMode: boolean;
  onPaintKey: (code: string) => void;
}

function getKeyBaseColor(key: KeyDef, config: KeyboardConfig): string {
  const custom = config.keycaps.perKeyColors[key.code];
  if (custom) return custom;
  if (key.zone === 'space') return config.keycaps.colors.space;
  if (key.zone === 'accent') return config.keycaps.colors.accent;
  if (key.zone === 'modifier') return config.keycaps.colors.modifier;
  return config.keycaps.colors.alpha;
}

function contrastLegend(hex: string, preferred: string): string {
  const c = new THREE.Color(hex);
  const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  const p = new THREE.Color(preferred);
  const plum = 0.299 * p.r + 0.587 * p.g + 0.114 * p.b;
  if (Math.abs(lum - plum) < 0.28) {
    return lum > 0.52 ? '#1E242B' : '#F4F4F0';
  }
  return preferred;
}

function ArtisanEscSculpt({ id }: { id: ArtisanId }) {
  if (id === 'resin-koi') {
    return (
      <group position={[0, 0.24, 0]}>
        {/* Clear domed resin block */}
        <mesh castShadow receiveShadow position={[0, 0.14, 0]}>
          <boxGeometry args={[0.84, 0.52, 0.84]} />
          <meshPhysicalMaterial
            color="#D4F0F8"
            transparent
            opacity={0.58}
            roughness={0.08}
            metalness={0.05}
            clearcoat={1}
          />
        </mesh>
        {/* Floating coral koi sculpt inside */}
        <mesh position={[-0.08, 0.14, 0.04]} rotation={[0.2, 0.6, 0]}>
          <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
          <meshStandardMaterial color="#EE6C4D" roughness={0.35} />
        </mesh>
        <mesh position={[0.14, 0.2, -0.1]} rotation={[-0.1, -0.4, 0.3]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
      </group>
    );
  }
  if (id === 'brass-paw') {
    return (
      <group position={[0, 0.02, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[0.82, 0.44, 0.82]} />
          <meshStandardMaterial color="#C8A252" metalness={0.92} roughness={0.22} />
        </mesh>
        {/* Paw pads */}
        <mesh position={[0, 0.46, 0.1]}>
          <sphereGeometry args={[0.14, 14, 10]} />
          <meshStandardMaterial color="#E6B2B8" roughness={0.35} />
        </mesh>
        {[
          [-0.18, -0.09],
          [-0.06, -0.16],
          [0.08, -0.16],
          [0.18, -0.08],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 0.46, pz]}>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshStandardMaterial color="#E6B2B8" roughness={0.35} />
          </mesh>
        ))}
      </group>
    );
  }
  if (id === 'titanium-geo') {
    return (
      <group position={[0, 0.02, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.2, 0]}>
          <boxGeometry args={[0.82, 0.4, 0.82]} />
          <meshStandardMaterial color="#586372" metalness={0.9} roughness={0.26} />
        </mesh>
        <mesh castShadow position={[0, 0.49, 0]} rotation={[0.2, 0.78, 0.1]}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial color="#9BB1C4" metalness={0.95} roughness={0.14} flatShading />
        </mesh>
      </group>
    );
  }
  // obsidian-peak
  return (
    <group position={[0, 0.02, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.18, 0]}>
        <boxGeometry args={[0.82, 0.36, 0.82]} />
        <meshStandardMaterial color="#21242A" roughness={0.72} metalness={0.1} />
      </mesh>
      <mesh castShadow position={[0, 0.56, 0]}>
        <coneGeometry args={[0.36, 0.48, 4]} />
        <meshStandardMaterial color="#343942" roughness={0.62} metalness={0.15} flatShading />
      </mesh>
      <mesh position={[0, 0.71, 0]}>
        <coneGeometry args={[0.14, 0.19, 4]} />
        <meshStandardMaterial color="#ECEEF2" roughness={0.5} flatShading />
      </mesh>
    </group>
  );
}

interface SingleKeycapProps {
  keyDef: KeyDef;
  x: number;
  z: number;
  config: KeyboardConfig;
  paintMode: boolean;
  onPaintKey: (code: string) => void;
}

function SingleKeycap({ keyDef, x, z, config, paintMode, onPaintKey }: SingleKeycapProps) {
  const ref = useRef<THREE.Group>(null);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);

  const isArtisan = keyDef.code === 'Escape' && config.keycaps.artisan !== 'none';
  const baseColor = getKeyBaseColor(keyDef, config);
  const legendColor = contrastLegend(baseColor, config.keycaps.colors.legend);

  const bodyGeom = useMemo(
    () => getKeycapBodyGeometry(config.keycaps.profile, keyDef.width, keyDef.height, keyDef.row),
    [config.keycaps.profile, keyDef.width, keyDef.height, keyDef.row]
  );

  const topGeom = useMemo(
    () => getKeycapTopPlaneGeometry(config.keycaps.profile, keyDef.width, keyDef.height, keyDef.row),
    [config.keycaps.profile, keyDef.width, keyDef.height, keyDef.row]
  );

  const legendTex = useMemo(() => {
    if (isArtisan) return null;
    return getKeycapLegendTexture(
      keyDef.label,
      keyDef.subLabel,
      config.keycaps.legendStyle,
      baseColor,
      legendColor,
      keyDef.width,
      keyDef.height
    );
  }, [
    isArtisan,
    keyDef.label,
    keyDef.subLabel,
    config.keycaps.legendStyle,
    baseColor,
    legendColor,
    keyDef.width,
    keyDef.height,
  ]);

  const roughness = config.keycaps.material === 'pbt' ? 0.68 : 0.28;
  const metalness = config.keycaps.material === 'pbt' ? 0.02 : 0.05;

  useFrame((_, delta) => {
    if (!ref.current) return;
    const isPressed = keyStateBus.pressed.has(keyDef.code);
    const targetY = isPressed ? -0.2 : 0;
    const speed = isPressed ? 36 : 22;
    const k = 1 - Math.exp(-speed * Math.min(delta, 0.05));
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, targetY, k);
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
    if (paintMode) {
      e.stopPropagation();
      onPaintKey(keyDef.code);
      soundEngine.playKnobDetent();
      return;
    }
    e.stopPropagation();
    keyStateBus.press(keyDef.code);
    soundEngine.playKeyDown(keyDef, config);
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (paintMode) return;
    e.stopPropagation();
    if (keyStateBus.pressed.has(keyDef.code)) {
      keyStateBus.release(keyDef.code);
      soundEngine.playKeyUp(keyDef, config);
    }
    pointerDownPos.current = null;
  };

  const handlePointerLeave = () => {
    if (!paintMode && keyStateBus.pressed.has(keyDef.code)) {
      keyStateBus.release(keyDef.code);
    }
  };

  return (
    <group position={[x, 0, z]}>
      <group
        ref={ref}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
      >
        {isArtisan ? (
          <ArtisanEscSculpt id={config.keycaps.artisan} />
        ) : (
          <>
            <mesh geometry={bodyGeom} castShadow receiveShadow>
              <meshStandardMaterial
                color={baseColor}
                roughness={roughness}
                metalness={metalness}
              />
            </mesh>
            {legendTex && (
              <mesh geometry={topGeom}>
                <meshStandardMaterial
                  map={legendTex}
                  roughness={roughness}
                  metalness={metalness}
                />
              </mesh>
            )}
          </>
        )}
      </group>
    </group>
  );
}

function RotaryKnob({ pos, color }: { pos: { x: number; y: number }; color: string }) {
  const ref = useRef<THREE.Group>(null);
  const currentRot = useRef(0);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const k = 1 - Math.exp(-12 * Math.min(delta, 0.05));
    currentRot.current = THREE.MathUtils.lerp(currentRot.current, keyStateBus.knobRotation, k);
    ref.current.rotation.y = currentRot.current;
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    keyStateBus.pulseKnob(Math.PI / 4);
    soundEngine.playKnobDetent();
  };

  return (
    <group position={[pos.x, 0.06, pos.y]} ref={ref} onClick={handleClick}>
      <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.37, 0.39, 0.44, 24]} />
        <meshStandardMaterial color={color} metalness={0.86} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.45, 0.22]}>
        <boxGeometry args={[0.04, 0.03, 0.16]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
      </mesh>
    </group>
  );
}

export function KeycapsLayer({
  keys,
  totalWidth,
  totalDepth,
  knobPos,
  config,
  offset,
  paintMode,
  onPaintKey,
}: KeycapsLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const cx = totalWidth / 2;
  const cz = totalDepth / 2;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const k = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.71 + offset, k);
  });

  const knobColor = config.case.color === '#ECECE7' ? '#C8A559' : config.keycaps.colors.accent;

  return (
    <group ref={groupRef} position={[0, 0.71, 0]}>
      {keys.map((keyDef) => (
        <SingleKeycap
          key={keyDef.code}
          keyDef={keyDef}
          x={(keyDef.x + keyDef.width / 2 - cx) * UNIT}
          z={(keyDef.y + keyDef.height / 2 - cz) * UNIT}
          config={config}
          paintMode={paintMode}
          onPaintKey={onPaintKey}
        />
      ))}
      {knobPos && <RotaryKnob pos={knobPos} color={knobColor} />}
    </group>
  );
}
