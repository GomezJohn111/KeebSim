import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../../audio/soundEngine';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { KeyboardConfig, KeyDef, LayoutGeometry } from '../../types/keyboard';
import { keyStateBus } from '../../utils/keyStateBus';
import { ArtisanCap } from '../artisans';
import { getKeycapBodyGeometry, getKnobGeometry, UNIT } from '../geometries';
import { getGrainTexture, getFrontLegendTexture, getKeycapLegendTexture } from '../textures';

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
  const { gradient } = config.keycaps.colors;
  if (gradient) return `#${new THREE.Color(gradient[0]).lerp(new THREE.Color(gradient[1]), Math.min(1, key.row / 4)).getHexString()}`;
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

const CAP_FINISH: Record<KeyboardConfig['keycaps']['material'], THREE.MeshPhysicalMaterialParameters> = {
  pbt: { roughness: 0.66, clearcoat: 0, specularIntensity: 0.55 },
  abs: { roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.3, specularIntensity: 0.9 },
  pc: { roughness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.12, transparent: true, opacity: 0.56, specularIntensity: 1 },
  ceramic: { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, specularIntensity: 1 },
  pudding: { roughness: 0.6, clearcoat: 0.1, specularIntensity: 0.6 },
  pom: { roughness: 0.42, clearcoat: 0.15, clearcoatRoughness: 0.5, specularIntensity: 0.75 },
  wood: { roughness: 0.52, clearcoat: 0.25, clearcoatRoughness: 0.35, specularIntensity: 0.6 },
  metal: { roughness: 0.3, metalness: 0.78, clearcoat: 0.3, clearcoatRoughness: 0.25, specularIntensity: 1 },
  jelly: { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.76, specularIntensity: 1 },
  frosted: { roughness: 0.58, clearcoat: 0.2, clearcoatRoughness: 0.6, transparent: true, opacity: 0.7, specularIntensity: 0.7 },
  marble: { roughness: 0.14, clearcoat: 0.8, clearcoatRoughness: 0.08, specularIntensity: 1 },
};

/** Caps you can see into draw after the plate, which can be see-through too. */
const SEE_THROUGH: Partial<Record<KeyboardConfig['keycaps']['material'], true>> = {
  pc: true,
  pudding: true,
  jelly: true,
  frosted: true,
};

/** A thin sheet laid on the front wall of a cap, carrying a side-printed legend. */
function frontDecal(cap: THREE.BufferGeometry): { geometry: THREE.BufferGeometry; aspect: number } {
  const front = cap.userData.front as (x: number, t: number) => [number, number, number];
  const half = (cap.userData.topHalfWidth as number) * 0.92;
  const [lo, hi] = [0.14, 0.86];
  const geometry = new THREE.PlaneGeometry(1, 1, 8, 5);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = front((uv.getX(i) - 0.5) * 2 * half, lo + uv.getY(i) * (hi - lo));
    pos.setXYZ(i, x, y, z + 0.004);
  }
  geometry.computeVertexNormals();
  const a = front(0, lo);
  const b = front(0, hi);
  return { geometry, aspect: (half * 2) / Math.hypot(b[1] - a[1], b[2] - a[2]) };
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
      bodyGeom.userData.topAspect as number,
      config.keycaps.material === 'wood' || config.keycaps.material === 'marble' ? config.keycaps.material : null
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
    bodyGeom,
    config.keycaps.material,
  ]);

  const sidePrinted = config.keycaps.legendStyle === 'front' && !isArtisan;
  const decal = useMemo(() => (sidePrinted ? frontDecal(bodyGeom) : null), [sidePrinted, bodyGeom]);
  useEffect(() => () => decal?.geometry.dispose(), [decal]);
  const frontTex = useMemo(
    () => (decal && keyDef.label.trim() ? getFrontLegendTexture(keyDef.code, keyDef.label, keyDef.subLabel, config.keycaps.osLegends, legendColor, decal.aspect) : null),
    [decal, keyDef.code, keyDef.label, keyDef.subLabel, config.keycaps.osLegends, legendColor]
  );
  const isPudding = config.keycaps.material === 'pudding';
  const puddingWall = useMemo(() => new THREE.Color(baseColor).lerp(new THREE.Color('#F4F7F8'), 0.82), [baseColor]);

  const isPbt = config.keycaps.material === 'pbt' || config.keycaps.material === 'pudding';
  const surface = bodyGeom.userData.surface as (x: number, z: number) => number;
  const grain = useMemo(() => (isPbt ? getGrainTexture('keycap') : null), [isPbt]);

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
            <ArtisanCap id={config.keycaps.artisan} />
          </group>
        ) : (
          <>
            <mesh key={config.keycaps.material} geometry={bodyGeom} castShadow receiveShadow renderOrder={SEE_THROUGH[config.keycaps.material] ? 2 : 0}>
              {isPudding && (
                <meshPhysicalMaterial attach="material-0" color={puddingWall} transparent opacity={0.6} roughness={0.22} clearcoat={0.7} clearcoatRoughness={0.15} />
              )}
              <meshPhysicalMaterial
                attach={isPudding ? 'material-1' : 'material'}
                map={legendTex}
                bumpMap={grain}
                bumpScale={isPbt ? 0.35 : 0}
                {...CAP_FINISH[config.keycaps.material]}
              />
            </mesh>
            {decal && frontTex && (
              <mesh geometry={decal.geometry} renderOrder={3}>
                <meshStandardMaterial map={frontTex} transparent roughness={0.6} polygonOffset polygonOffsetFactor={-2} />
              </mesh>
            )}
            {/* Raised homing bars on F, J and numpad 5 */}
            {hasHomingBar && (
              <mesh position={[0, surface(0, 0.17) + 0.002, 0.17]} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.014, 0.17, 4, 10]} />
                <meshPhysicalMaterial color={baseColor} {...CAP_FINISH[config.keycaps.material]} />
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

  const knobGeom = useMemo(() => getKnobGeometry(), []);
  const hScale = isLowProfile ? 0.62 : 1;

  return (
    <group
      position={[pos.x, isLowProfile ? -0.02 : 0.06, pos.y]}
      scale={[1, hScale, 1]}
      ref={ref}
      onClick={handleClick}
      onWheel={handleWheel}
    >
      <mesh castShadow receiveShadow geometry={knobGeom}>
        <meshStandardMaterial color={color} metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.404, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.306, 48]} />
        <meshStandardMaterial color="#000000" transparent opacity={0.28} />
      </mesh>
      <mesh position={[0, 0.404, -0.23]}>
        <cylinderGeometry args={[0.022, 0.022, 0.006, 16]} />
        <meshStandardMaterial color="#1A1B1E" roughness={0.5} />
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

  const knobColor = config.case.material === 'wood' ? '#C9A86A' : config.case.color;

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
