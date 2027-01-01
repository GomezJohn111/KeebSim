import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { getLayoutGeometry } from '../data/layouts';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { CameraPreset } from '../types/keyboard';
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
  sidebarCollapsed,
  cameraPreset,
  resetTick,
}: {
  totalWidth: number;
  exploded: boolean;
  uiMode: 'build' | 'soundtest';
  sidebarCollapsed: boolean;
  cameraPreset: CameraPreset;
  resetTick: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const targetPos = useRef(new THREE.Vector3(-2.8, 12.2, 13.8));
  const targetLook = useRef(new THREE.Vector3(-2.8, 0.25, 0.15));
  const userInteracted = useRef(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (size.width === 0 || size.height === 0) return;
    const aspect = size.width / Math.max(1, size.height);
    const isNarrow = size.width < 768;
    const showSidebar = uiMode === 'build' && !isNarrow && !sidebarCollapsed;
    const vFovRad = THREE.MathUtils.degToRad(32);
    const hFovHalfTan = Math.tan(vFovRad / 2) * Math.max(0.35, aspect);

    // Compute exact distance required for full keyboard width (with generous side margin)
    const usableFraction = showSidebar ? 0.66 : isNarrow ? 0.88 : 0.84;
    const neededHalfW = ((totalWidth + (exploded ? 5.6 : 1.8)) / 2) / usableFraction;
    const distFromWidth = neededHalfW / hFovHalfTan;

    const widthScale = Math.max(1.0, totalWidth / 15.5);
    const xShift = showSidebar ? -3.4 : 0;

    if (cameraPreset === 'top') {
      const topDist = Math.max(18 * widthScale, distFromWidth * 0.98);
      targetPos.current.set(xShift, topDist, 0.6);
      targetLook.current.set(xShift, 0.2, 0);
    } else if (cameraPreset === 'side') {
      targetPos.current.set(Math.max(17 * widthScale, distFromWidth * 0.85), 3.8 * widthScale, 4.5);
      targetLook.current.set(0, 0.3, 0);
    } else if (cameraPreset === 'closeup') {
      targetPos.current.set(3.2, 4.6, 5.2);
      targetLook.current.set(2.2, 0.65, -0.4);
    } else if (cameraPreset === 'bottom') {
      targetPos.current.set(xShift, -5.5, Math.max(16 * widthScale, distFromWidth));
      targetLook.current.set(xShift, -0.4, 0);
    } else if (uiMode === 'soundtest') {
      const d = Math.max(16.2 * widthScale, distFromWidth * 0.95);
      targetPos.current.set(0, d * 0.72, d * 0.69);
      targetLook.current.set(0, 0.22, -0.1);
    } else if (exploded) {
      const d = Math.max(20.5 * widthScale, distFromWidth * 1.05);
      targetPos.current.set(xShift + d * 0.36, d * 0.56, d * 0.84);
      targetLook.current.set(xShift + 0.8, 2.35, 0);
    } else {
      const d = Math.max(18.5 * widthScale, distFromWidth * 0.96);
      targetPos.current.set(xShift - (isNarrow ? 0 : 1.4), d * 0.64, d * 0.76);
      targetLook.current.set(xShift, 0.2, 0.15);
    }

    if (!initializedRef.current && controlsRef.current) {
      initializedRef.current = true;
      camera.position.copy(targetPos.current);
      controlsRef.current.target.copy(targetLook.current);
      controlsRef.current.update();
    }
    userInteracted.current = false;
  }, [totalWidth, exploded, uiMode, sidebarCollapsed, cameraPreset, resetTick, size.width, size.height, camera]);

  useFrame((_, delta) => {
    if (userInteracted.current || !controlsRef.current) return;
    const k = 1 - Math.exp(-5.8 * Math.min(delta, 0.05));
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
      minDistance={4.5}
      maxDistance={120}
      maxPolarAngle={cameraPreset === 'bottom' ? Math.PI * 0.95 : Math.PI * 0.49}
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
  const paintTool = useKeyboardStore((s) => s.paintTool);
  const paintKey = useKeyboardStore((s) => s.paintKey);
  const eraseKeyColor = useKeyboardStore((s) => s.eraseKeyColor);
  const theme = useKeyboardStore((s) => s.theme);
  const cameraPreset = useKeyboardStore((s) => s.cameraPreset);
  const cameraResetTick = useKeyboardStore((s) => s.cameraResetTick);
  const sidebarCollapsed = useKeyboardStore((s) => s.sidebarCollapsed);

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
      ? 'bg-[#1C1C1E]/85 text-[#F5F5F7] border-white/12'
      : 'bg-white/88 text-[#1D1D1F] border-black/8';

  return (
    <>
      <CameraController
        totalWidth={layout.totalWidth}
        exploded={exploded}
        uiMode={uiMode}
        sidebarCollapsed={sidebarCollapsed}
        cameraPreset={cameraPreset}
        resetTick={cameraResetTick}
      />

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
          paintTool={paintTool}
          onPaintKey={(code) => paintKey(code)}
          onEraseKey={(code) => eraseKeyColor(code)}
        />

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
                  position={[layout.totalWidth / 2 + 1.2, item.y, 0]}
                  center={false}
                  style={{ pointerEvents: 'none' }}
                >
                  <div
                    className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10px] font-medium tracking-wide backdrop-blur-md shadow-xs ${badgeClass}`}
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
  const bg = theme === 'dark' ? '#0D0D0F' : '#F5F5F7';

  return (
    <div
      className="stage-canvas-root fixed inset-0 w-full h-full border-0 outline-none select-none"
      tabIndex={-1}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        tabIndex={-1}
        style={{ border: 'none', outline: 'none' }}
        camera={{ position: [-3.2, 12.2, 13.8], fov: 32, near: 0.5, far: 220 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
      >
        <color attach="background" args={[bg]} />
        <fog attach="fog" args={[bg, 48, 150]} />

        {/* Apple Studio three-point softbox lighting */}
        <ambientLight intensity={theme === 'dark' ? 0.34 : 0.6} />
        <hemisphereLight
          intensity={theme === 'dark' ? 0.28 : 0.58}
          color="#FFFFFF"
          groundColor={theme === 'dark' ? '#141418' : '#DCDCE2'}
        />
        <directionalLight
          position={[8, 16, 11]}
          intensity={theme === 'dark' ? 1.1 : 1.38}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={12}
          shadow-camera-bottom={-12}
          shadow-bias={-0.0002}
          shadow-normalBias={0.04}
        />
        <directionalLight
          position={[-10, 9, -8]}
          intensity={theme === 'dark' ? 0.62 : 0.45}
          color={theme === 'dark' ? '#93C5FD' : '#EEF2FF'}
        />

        <Environment resolution={128} frames={1} environmentIntensity={theme === 'dark' ? 0.55 : 0.85}>
          <Lightformer form="rect" intensity={2.1} position={[0, 10, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[20, 10, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.15} position={[-12, 4, 4]} rotation={[0, Math.PI / 2, 0]} scale={[14, 6, 1]} color="#EFF6FF" />
          <Lightformer form="rect" intensity={0.95} position={[12, 4, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[14, 6, 1]} color="#FFFBEB" />
        </Environment>

        <KeyboardAssembly />

        <ContactShadows
          key={`${layout}_${theme}`}
          frames={1}
          resolution={256}
          position={[0, -0.76, 0]}
          opacity={theme === 'dark' ? 0.52 : 0.24}
          scale={38}
          blur={2.4}
          far={8}
        />
      </Canvas>
    </div>
  );
}
