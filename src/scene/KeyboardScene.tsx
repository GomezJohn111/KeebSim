import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { getLayoutGeometry } from '../data/layouts';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { computeLayerOffsets } from './layerOffsets';
import { CaseLayer } from './layers/CaseLayer';
import { DeskmatLayer } from './layers/DeskmatLayer';
import { KeycapsLayer } from './layers/KeycapsLayer';
import { ModsLayer } from './layers/ModsLayer';
import { PlateLayer } from './layers/PlateLayer';
import { SwitchesAndStabsLayer } from './layers/SwitchesAndStabsLayer';

function CameraController({
  totalWidth,
  exploded,
  uiMode,
  resetTick,
}: {
  totalWidth: number;
  exploded: boolean;
  uiMode: 'build' | 'soundtest';
  resetTick: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 12.2, 13.5));
  const targetLook = useRef(new THREE.Vector3(0, 0.2, 0));
  const userInteracted = useRef(false);

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const widthScale = Math.max(0.95, totalWidth / 15.5);
    const portraitMult = aspect < 1 ? Math.min(3.1, 1.48 / Math.max(0.42, aspect)) : 1;
    const isNarrow = size.width < 768;
    const scale = widthScale * portraitMult * (uiMode === 'build' && !isNarrow ? 1.12 : 1);

    if (uiMode === 'soundtest') {
      targetPos.current.set(0, 11.4 * scale, 10.8 * scale);
      targetLook.current.set(0, 0.3, -0.15);
    } else if (exploded) {
      targetPos.current.set((isNarrow ? 4 : 5.5) * scale, 10.5 * scale, 16.5 * scale);
      targetLook.current.set(isNarrow ? 0 : -2.6, 2.2, 0);
    } else {
      targetPos.current.set((isNarrow ? 0 : -2.8) * widthScale, 11.8 * scale, 13.4 * scale);
      targetLook.current.set(isNarrow ? 0 : -2.6, 0.25, 0.15);
    }
    userInteracted.current = false;
  }, [totalWidth, exploded, uiMode, resetTick, size.width, size.height]);

  useFrame((_, delta) => {
    if (userInteracted.current || !controlsRef.current) return;
    const k = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
    camera.position.lerp(targetPos.current, k);
    controlsRef.current.target.lerp(targetLook.current, k);
    controlsRef.current.update();
    if (camera.position.distanceTo(targetPos.current) < 0.05) {
      userInteracted.current = true;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={56}
      maxPolarAngle={Math.PI * 0.47}
      onStart={() => {
        userInteracted.current = true;
      }}
    />
  );
}

function KeyboardAssembly() {
  const config = useKeyboardStore((s) =>
    s.abActiveSlot === 'snapshot' && s.abSnapshot ? s.abSnapshot.config : s.config
  );
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const activeTab = useKeyboardStore((s) => s.activeTab);
  const exploded = useKeyboardStore((s) => s.exploded);
  const xray = useKeyboardStore((s) => s.xray);
  const paintMode = useKeyboardStore((s) => s.paintMode);
  const paintKey = useKeyboardStore((s) => s.paintKey);
  const theme = useKeyboardStore((s) => s.theme);
  const cameraResetTick = useKeyboardStore((s) => s.cameraResetTick);

  const layout = useMemo(
    () => getLayoutGeometry(config.layout, config.hasKnob),
    [config.layout, config.hasKnob]
  );

  const offsets = useMemo(
    () => computeLayerOffsets(exploded, uiMode, activeTab),
    [exploded, uiMode, activeTab]
  );

  const showLabels = exploded && uiMode === 'build';
  const badgeClass =
    theme === 'dark'
      ? 'bg-[#1C2029]/85 text-[#E5E9F0] border-white/10'
      : 'bg-white/88 text-[#1E2430] border-black/10';

  return (
    <>
      <CameraController
        totalWidth={layout.totalWidth}
        exploded={exploded}
        uiMode={uiMode}
        resetTick={cameraResetTick}
      />

      {/* Keyboard angled slightly toward user with realistic 6 deg typing wedge */}
      <group rotation={[exploded ? 0 : 0.1, 0, 0]} position={[0, 0.2, 0]}>
        <DeskmatLayer
          config={config}
          totalWidth={layout.totalWidth}
          totalDepth={layout.totalDepth}
        />

        <CaseLayer
          config={config}
          totalWidth={layout.totalWidth}
          totalDepth={layout.totalDepth}
          bottomOffset={offsets.caseBottom}
          topOffset={offsets.caseTop}
          xray={xray}
        />

        <ModsLayer
          config={config}
          totalWidth={layout.totalWidth}
          totalDepth={layout.totalDepth}
          offsets={offsets}
        />

        <PlateLayer
          config={config}
          totalWidth={layout.totalWidth}
          totalDepth={layout.totalDepth}
          offset={offsets.plate}
        />

        <SwitchesAndStabsLayer
          keys={layout.keys}
          totalWidth={layout.totalWidth}
          totalDepth={layout.totalDepth}
          config={config}
          offset={offsets.switches}
        />

        <KeycapsLayer
          keys={layout.keys}
          totalWidth={layout.totalWidth}
          totalDepth={layout.totalDepth}
          knobPos={layout.knobPos}
          config={config}
          offset={offsets.keycaps}
          paintMode={paintMode}
          onPaintKey={(code) => paintKey(code)}
        />

        {/* Crisp minimal layer badges in Exploded View */}
        {showLabels && (
          <>
            {[
              { y: offsets.keycaps + 0.9, label: 'Keycaps & Artisan' },
              { y: offsets.caseTop + 0.6, label: 'Top Frame' },
              { y: offsets.switches + 0.6, label: 'Switches & Stabs' },
              { y: offsets.plate + 0.4, label: `${config.plate.toUpperCase()} Plate` },
              config.mods.plateFoam ? { y: offsets.plateFoam + 0.28, label: 'Plate Foam' } : null,
              config.mods.peSwitchPad ? { y: offsets.pePad + 0.22, label: 'PE Switch Pad' } : null,
              config.mods.tapeModLayers > 0
                ? { y: offsets.tapeMod + 0.1, label: `Tape Mod (${config.mods.tapeModLayers}L)` }
                : null,
              config.mods.caseFoam !== 'none'
                ? { y: offsets.caseFoam, label: `${config.mods.caseFoam.toUpperCase()} Case Foam` }
                : null,
              { y: offsets.caseBottom - 0.15, label: 'Bottom Case' },
            ]
              .filter((x): x is { y: number; label: string } => Boolean(x))
              .map((item) => (
                <Html
                  key={item.label}
                  position={[layout.totalWidth / 2 + 1.15, item.y, 0]}
                  center={false}
                  style={{ pointerEvents: 'none' }}
                >
                  <div
                    className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide backdrop-blur-md shadow-xs ${badgeClass}`}
                  >
                    {item.label}
                  </div>
                </Html>
              ))}
          </>
        )}
      </group>
    </>
  );
}

export function KeyboardScene() {
  const theme = useKeyboardStore((s) => s.theme);
  const layout = useKeyboardStore((s) => s.config.layout);
  const bg = theme === 'dark' ? '#111318' : '#F4F4F6';

  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [-2.8, 11.8, 13.4], fov: 33, near: 0.5, far: 160 }}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      >
        <color attach="background" args={[bg]} />
        <fog attach="fog" args={[bg, 30, 75]} />

        {/* Studio Lighting */}
        <ambientLight intensity={theme === 'dark' ? 0.36 : 0.62} />
        <hemisphereLight
          intensity={theme === 'dark' ? 0.3 : 0.55}
          color="#FFFFFF"
          groundColor={theme === 'dark' ? '#181B24' : '#D4D6DC'}
        />
        <directionalLight
          position={[8, 16, 10]}
          intensity={theme === 'dark' ? 1.05 : 1.35}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-bias={-0.0004}
        />
        <directionalLight
          position={[-10, 9, -8]}
          intensity={theme === 'dark' ? 0.55 : 0.42}
          color={theme === 'dark' ? '#93C5FD' : '#EEF2FF'}
        />

        {/* Procedural Studio Environment (zero external HDR fetches) */}
        <Environment resolution={128} frames={1} environmentIntensity={theme === 'dark' ? 0.55 : 0.8}>
          <Lightformer form="rect" intensity={2.0} position={[0, 10, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[20, 10, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.1} position={[-12, 4, 4]} rotation={[0, Math.PI / 2, 0]} scale={[14, 6, 1]} color="#EFF6FF" />
          <Lightformer form="rect" intensity={0.9} position={[12, 4, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[14, 6, 1]} color="#FFFBEB" />
        </Environment>

        <KeyboardAssembly />

        <ContactShadows
          key={`${layout}_${theme}`}
          frames={1}
          resolution={256}
          position={[0, -0.78, 0]}
          opacity={theme === 'dark' ? 0.5 : 0.28}
          scale={38}
          blur={2.1}
          far={8}
        />
      </Canvas>
    </div>
  );
}
