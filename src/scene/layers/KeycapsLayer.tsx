import { useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../../audio/soundEngine';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { ArtisanId, KeyboardConfig, KeyDef, LayoutGeometry } from '../../types/keyboard';
import { keyStateBus } from '../../utils/keyStateBus';
import { getKeycapBodyGeometry, getKeycapTopPlaneGeometry, UNIT } from '../geometries';
import { getKeycapLegendTexture } from '../textures';

interface KeycapsLayerProps {
  layout: LayoutGeometry;
  config: KeyboardConfig;
  offset: number;
  hideKeycaps: boolean;
  paintMode: boolean;
  paintTool: 'brush' | 'eraser';
  onPaintKey: (code: string) => void;
  onEraseKey: (code: string) => void;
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
    return lum > 0.52 ? '#1D1D1F' : '#F5F5F2';
  }
  return preferred;
}

function ArtisanEscSculpt({ id }: { id: ArtisanId }) {
  if (id === 'resin-koi') {
    return (
      <group position={[0, 0, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.26, 0]}>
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
        <mesh position={[-0.08, 0.26, 0.04]} rotation={[0.2, 0.6, 0]}>
          <capsuleGeometry args={[0.09, 0.28, 6, 12]} />
          <meshStandardMaterial color="#EE6C4D" roughness={0.35} />
        </mesh>
        <mesh position={[0.14, 0.32, -0.1]} rotation={[-0.1, -0.4, 0.3]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
        </mesh>
      </group>
    );
  }
  if (id === 'brass-paw') {
    return (
      <group position={[0, 0, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.24, 0]}>
          <boxGeometry args={[0.82, 0.48, 0.82]} />
          <meshStandardMaterial color="#C8A252" metalness={0.92} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.5, 0.1]}>
          <sphereGeometry args={[0.14, 14, 10]} />
          <meshStandardMaterial color="#E6B2B8" roughness={0.35} />
        </mesh>
        {[
          [-0.18, -0.09],
          [-0.06, -0.16],
          [0.08, -0.16],
          [0.18, -0.08],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 0.5, pz]}>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshStandardMaterial color="#E6B2B8" roughness={0.35} />
          </mesh>
        ))}
      </group>
    );
  }
  if (id === 'titanium-geo') {
    return (
      <group position={[0, 0, 0]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[0.82, 0.44, 0.82]} />
          <meshStandardMaterial color="#586372" metalness={0.9} roughness={0.26} />
        </mesh>
        <mesh castShadow position={[0, 0.52, 0]} rotation={[0.2, 0.78, 0.1]}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshStandardMaterial color="#9BB1C4" metalness={0.95} roughness={0.14} flatShading />
        </mesh>
      </group>
    );
  }
  return (
    <group position={[0, 0, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.19, 0]}>
        <boxGeometry args={[0.82, 0.38, 0.82]} />
        <meshStandardMaterial color="#21242A" roughness={0.72} metalness={0.1} />
      </mesh>
      <mesh castShadow position={[0, 0.58, 0]}>
        <coneGeometry args={[0.36, 0.48, 4]} />
        <meshStandardMaterial color="#343942" roughness={0.62} metalness={0.15} flatShading />
      </mesh>
      <mesh position={[0, 0.73, 0]}>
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
  paintTool: 'brush' | 'eraser';
  onPaintKey: (code: string) => void;
  onEraseKey: (code: string) => void;
}

function SingleKeycap({
  keyDef,
  x,
  z,
  config,
  paintMode,
  paintTool,
  onPaintKey,
  onEraseKey,
}: SingleKeycapProps) {
  const ref = useRef<THREE.Group>(null);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);

  const isArtisan = keyDef.code === 'Escape' && config.keycaps.artisan !== 'none';
  const isSpacebar = keyDef.zone === 'space' && keyDef.width >= 2;
  const hasHomingBar = keyDef.code === 'KeyF' || keyDef.code === 'KeyJ' || keyDef.code === 'Numpad5';
  const isLowProfile = config.formFactor === 'low-profile';

  const baseColor = getKeyBaseColor(keyDef, config);
  const legendColor = contrastLegend(baseColor, config.keycaps.colors.legend);

  const bodyGeom = useMemo(
    () => getKeycapBodyGeometry(config.keycaps.profile, keyDef.width, keyDef.height, keyDef.row, isSpacebar),
    [config.keycaps.profile, keyDef.width, keyDef.height, keyDef.row, isSpacebar]
  );

  const topGeom = useMemo(
    () => getKeycapTopPlaneGeometry(config.keycaps.profile, keyDef.width, keyDef.height, keyDef.row, isSpacebar),
    [config.keycaps.profile, keyDef.width, keyDef.height, keyDef.row, isSpacebar]
  );

  const topH = (bodyGeom.userData.topHeight as number) ?? 0.44;

  const legendTex = useMemo(() => {
    if (isArtisan) return null;
    return getKeycapLegendTexture(
      keyDef.code,
      keyDef.label,
      keyDef.subLabel,
      config.keycaps.legendStyle,
      config.keycaps.osLegends,
      baseColor,
      legendColor,
      keyDef.width,
      keyDef.height
    );
  }, [
    isArtisan,
    keyDef.code,
    keyDef.label,
    keyDef.subLabel,
    config.keycaps.legendStyle,
    config.keycaps.osLegends,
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
    const targetY = isPressed ? (isLowProfile ? -0.1 : -0.19) : 0;
    const speed = isPressed ? 36 : 22;
    const k = 1 - Math.exp(-speed * Math.min(delta, 0.05));
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, targetY, k);
  });

  const applyPaint = () => {
    if (paintTool === 'eraser') {
      onEraseKey(keyDef.code);
    } else {
      onPaintKey(keyDef.code);
    }
    soundEngine.playKnobDetent();
  };

  // Drag-safe orbit vs click-to-type!
  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
    if (paintMode) {
      e.stopPropagation();
      applyPaint();
    }
  };

  const handlePointerEnter = (e: ThreeEvent<PointerEvent>) => {
    if (paintMode && e.buttons === 1) {
      e.stopPropagation();
      applyPaint();
    }
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (paintMode) return;
    const start = pointerDownPos.current;
    pointerDownPos.current = null;
    if (!start) return;
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist > 6) return; // User was orbiting camera, do not trigger key!

    e.stopPropagation();
    keyStateBus.press(keyDef.code);
    soundEngine.playKeyDown(keyDef, config);
    window.setTimeout(() => {
      keyStateBus.release(keyDef.code);
      soundEngine.playKeyUp(keyDef, config);
    }, 85);
  };

  return (
    <group position={[x, 0, z]} rotation={[0, keyDef.rotY ?? 0, 0]}>
      <group
        ref={ref}
        onPointerDown={handlePointerDown}
        onPointerEnter={handlePointerEnter}
        onPointerUp={handlePointerUp}
      >
        {isArtisan ? (
          <group scale={[1, isLowProfile ? 0.65 : 1, 1]}>
            <ArtisanEscSculpt id={config.keycaps.artisan} />
          </group>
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
            {/* Physical 3D tactile homing bars on F, J, and Numpad 5 */}
            {hasHomingBar && (
              <mesh position={[0, topH + 0.008, 0.2]} castShadow>
                <boxGeometry args={[0.24, 0.022, 0.036]} />
                <meshStandardMaterial color={baseColor} roughness={0.48} />
              </mesh>
            )}
          </>
        )}
      </group>
    </group>
  );
}

function RotaryKnob({
  pos,
  color,
  isLowProfile,
}: {
  pos: { x: number; y: number };
  color: string;
  isLowProfile: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const currentRot = useRef(0);
  const volume = useKeyboardStore((s) => s.volume);
  const setVolume = useKeyboardStore((s) => s.setVolume);
  const toggleMuted = useKeyboardStore((s) => s.toggleMuted);
  const muted = useKeyboardStore((s) => s.muted);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const k = 1 - Math.exp(-12 * Math.min(delta, 0.05));
    currentRot.current = THREE.MathUtils.lerp(currentRot.current, keyStateBus.knobRotation, k);
    ref.current.rotation.y = currentRot.current;
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    keyStateBus.pulseKnob(Math.PI / 6);
    toggleMuted();
    soundEngine.setMuted(!muted);
    soundEngine.playKnobDetent();
  };

  const handleWheel = (e: ThreeEvent<WheelEvent>) => {
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    const next = Math.max(0, Math.min(1, volume + delta));
    setVolume(next);
    soundEngine.setVolume(next);
    keyStateBus.pulseKnob(delta > 0 ? Math.PI / 10 : -Math.PI / 10);
    soundEngine.playKnobDetent();
  };

  const flutes = useMemo(() => Array.from({ length: 16 }).map((_, i) => (i / 16) * Math.PI * 2), []);
  const hScale = isLowProfile ? 0.62 : 1;

  return (
    <group
      position={[pos.x, isLowProfile ? -0.02 : 0.06, pos.y]}
      scale={[1, hScale, 1]}
      ref={ref}
      onClick={handleClick}
      onWheel={handleWheel}
    >
      <mesh castShadow receiveShadow position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.365, 0.385, 0.44, 28]} />
        <meshStandardMaterial color={color} metalness={0.88} roughness={0.26} />
      </mesh>
      {/* Fluted knurling ridges */}
      {flutes.map((ang, i) => (
        <mesh
          key={i}
          position={[Math.cos(ang) * 0.37, 0.22, Math.sin(ang) * 0.37]}
          rotation={[0, -ang, 0]}
        >
          <boxGeometry args={[0.025, 0.4, 0.04]} />
          <meshStandardMaterial color={color} metalness={0.92} roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, 0.45, 0.2]}>
        <boxGeometry args={[0.045, 0.028, 0.16]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.28} />
      </mesh>
    </group>
  );
}

export function KeycapsLayer({
  layout,
  config,
  offset,
  hideKeycaps,
  paintMode,
  paintTool,
  onPaintKey,
  onEraseKey,
}: KeycapsLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const isLowProfile = config.formFactor === 'low-profile';
  const baseY = isLowProfile ? 0.3 : 0.57;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const k = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, baseY + offset, k);
  });

  const knobColor = config.case.color === '#ECECE7' ? '#C8A559' : config.keycaps.colors.accent;

  return (
    <group ref={groupRef} position={[0, baseY, 0]}>
      {layout.sections.map((sec, secIdx) => {
        const secKeys = layout.keys.filter((k) => (k.section ?? 0) === secIdx);
        const cx = sec.width / 2;
        const cz = sec.depth / 2;
        return (
          <group key={sec.id} position={[sec.offsetX, 0, sec.offsetZ]} rotation={[0, sec.yaw, 0]}>
            {!hideKeycaps &&
              secKeys.map((keyDef) => (
                <SingleKeycap
                  key={keyDef.code}
                  keyDef={keyDef}
                  x={(keyDef.x + keyDef.width / 2 - cx) * UNIT}
                  z={(keyDef.y + keyDef.height / 2 - cz) * UNIT}
                  config={config}
                  paintMode={paintMode}
                  paintTool={paintTool}
                  onPaintKey={onPaintKey}
                  onEraseKey={onEraseKey}
                />
              ))}
            {sec.knobPos && <RotaryKnob pos={sec.knobPos} color={knobColor} isLowProfile={isLowProfile} />}
          </group>
        );
      })}
    </group>
  );
}
