import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { CASE_FOAMS, PLATES } from '../data/catalog';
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

/** A longer lens, as in product photography: less distortion across the width of the board. */
const FOV = 22;
/** How much further back that puts the camera than the 32 degree lens these distances were set for. */
const LENS = Math.tan(THREE.MathUtils.degToRad(16)) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));

export const STAGE_COLOR = { light: '#E9EAEC', dark: '#1A1B1E' } as const;

/** What the customizer covers on the left: 328px panel plus its margin. */
const PANEL_WIDTH = 344;

function CameraController({
  totalWidth,
  exploded,
  uiMode,
  sidebarCollapsed,
  introOpen,
  sheetOpen,
  cameraPreset,
  resetTick,
}: {
  totalWidth: number;
  exploded: boolean;
  uiMode: 'build' | 'soundtest';
  sidebarCollapsed: boolean;
  introOpen: boolean;
  sheetOpen: boolean;
  cameraPreset: CameraPreset;
  resetTick: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const targetPos = useRef(new THREE.Vector3(-2.8, 12.2, 13.8));
  const targetLook = useRef(new THREE.Vector3(-2.8, 0.25, 0.15));
  const viewShift = useRef([0, 0]);
  const shiftNow = useRef<[number, number] | null>(null);
  const userInteracted = useRef(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (size.width === 0 || size.height === 0) return;
    const aspect = size.width / Math.max(1, size.height);
    const isNarrow = size.width < 768;
    const showSidebar = uiMode === 'build' && !isNarrow && !sidebarCollapsed;
    const vFovRad = THREE.MathUtils.degToRad(FOV);
    const hFovHalfTan = Math.tan(vFovRad / 2) * Math.max(0.35, aspect);

    // Compute exact distance required for full keyboard width (with generous side margin)
    const covered = showSidebar ? PANEL_WIDTH : 0;
    const usableFraction = ((size.width - covered) / size.width) * (isNarrow ? 0.9 : uiMode === 'soundtest' ? 0.66 : 0.86);
    // Slide the picture, not the camera, so the board sits centred in the space the panel leaves
    viewShift.current = [
      -covered / 2,
      introOpen ? (exploded ? -size.height * 0.07 : 0) : isNarrow && uiMode === 'build' && sheetOpen ? size.height * 0.25 : uiMode === 'soundtest' ? size.height * 0.055 : 0,
    ];
    const neededHalfW = ((totalWidth + (exploded ? 5.6 : 1.8)) / 2) / usableFraction;
    // The introduction writes above the board, so the taken-apart view stands further back and lower
    const room = introOpen && exploded ? 1.3 : 1;
    const distFromWidth = (neededHalfW / hFovHalfTan) * room;

    const widthScale = Math.max(1.0, totalWidth / 15.5);

    if (cameraPreset === 'top') {
      const topDist = Math.max(18 * LENS * widthScale, distFromWidth * 0.98);
      targetPos.current.set(0, topDist, 0.6);
      targetLook.current.set(0, 0.2, 0);
    } else if (cameraPreset === 'side') {
      targetPos.current.set(Math.max(17 * LENS * widthScale, distFromWidth * 0.85), 3.8 * LENS * widthScale, 4.5 * LENS);
      targetLook.current.set(0, 0.3, 0);
    } else if (cameraPreset === 'closeup') {
      targetPos.current.set(2.2 + 1.0 * LENS, 0.65 + 3.95 * LENS, -0.4 + 5.6 * LENS);
      targetLook.current.set(2.2, 0.65, -0.4);
    } else if (cameraPreset === 'bottom') {
      targetPos.current.set(0, -5.5 * LENS, Math.max(16 * LENS * widthScale, distFromWidth));
      targetLook.current.set(0, -0.4, 0);
    } else if (uiMode === 'soundtest') {
      const d = Math.max(16.2 * LENS * widthScale, distFromWidth);
      targetPos.current.set(0, d * 0.72, d * 0.69);
      targetLook.current.set(0, 0.22, -0.1);
    } else if (exploded) {
      const d = Math.max(20.5 * LENS * widthScale * room, distFromWidth * 1.05);
      targetPos.current.set(d * 0.36, d * 0.56, d * 0.84);
      targetLook.current.set(0.8, 2.35, 0);
    } else {
      const d = Math.max(18.5 * LENS * widthScale, distFromWidth * 0.96);
      targetPos.current.set(isNarrow ? 0 : -1.4, d * 0.64, d * 0.76);
      targetLook.current.set(0, 0.2, 0.15);
    }

    if (!initializedRef.current && controlsRef.current) {
      initializedRef.current = true;
      camera.position.copy(targetPos.current);
      controlsRef.current.target.copy(targetLook.current);
      controlsRef.current.update();
    }
    userInteracted.current = false;
  }, [totalWidth, exploded, introOpen, uiMode, sidebarCollapsed, sheetOpen, cameraPreset, resetTick, size.width, size.height, camera]);

  useFrame((_, delta) => {
    const [tx, ty] = viewShift.current;
    const ease = 1 - Math.exp(-7 * Math.min(delta, 0.05));
    const [x, y] = shiftNow.current ?? [tx, ty];
    const nx = Math.abs(tx - x) < 0.3 ? tx : x + (tx - x) * ease;
    const ny = Math.abs(ty - y) < 0.3 ? ty : y + (ty - y) * ease;
    const view = (camera as THREE.PerspectiveCamera).view;
    if (!view || view.offsetX !== nx || view.offsetY !== ny || view.fullWidth !== size.width || view.fullHeight !== size.height) {
      (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, nx, ny, size.width, size.height);
    }
    shiftNow.current = [nx, ny];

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
  const hideKeycaps = useKeyboardStore((s) => s.hideKeycaps);
  const paintMode = useKeyboardStore((s) => s.paintMode);
  const paintTool = useKeyboardStore((s) => s.paintTool);
  const paintKey = useKeyboardStore((s) => s.paintKey);
  const eraseKeyColor = useKeyboardStore((s) => s.eraseKeyColor);
  const theme = useKeyboardStore((s) => s.theme);
  const cameraPreset = useKeyboardStore((s) => s.cameraPreset);
  const cameraResetTick = useKeyboardStore((s) => s.cameraResetTick);
  // With the introduction up there is no side panel to make room for
  const introOpen = useKeyboardStore((s) => s.introOpen);
  const sidebarCollapsed = useKeyboardStore((s) => s.sidebarCollapsed) || introOpen;
  const sheetOpen = useKeyboardStore((s) => s.mobileDrawerOpen);

  const layout = useMemo(
    () => getLayoutGeometry(config.layout, config.hasKnob),
    [config.layout, config.hasKnob]
  );

  const offsets = useMemo(
    () => computeLayerOffsets(exploded, uiMode, activeTab),
    [exploded, uiMode, activeTab]
  );

  const showLabels = exploded && uiMode === 'build' && !introOpen;
  const badgeClass =
    theme === 'dark'
      ? 'text-[#C6C8CD]'
      : 'text-[#4A4D53]';

  return (
    <>
      <CameraController
        totalWidth={layout.totalWidth}
        exploded={exploded}
        uiMode={uiMode}
        sidebarCollapsed={sidebarCollapsed}
        introOpen={introOpen}
        sheetOpen={sheetOpen}
        cameraPreset={cameraPreset}
        resetTick={cameraResetTick}
      />

      <group rotation={[exploded ? 0 : 0.1, 0, 0]} position={[0, 0.2, 0]}>
        {/* Re-rendered only when something that casts it changes */}
        <ContactShadows
          key={`${config.layout}_${config.formFactor}_${theme}_${exploded}_${config.deskmat.material}`}
          frames={1}
          resolution={512}
          position={[0, config.formFactor === 'low-profile' ? -0.375 : -0.586, 0]}
          opacity={theme === 'dark' ? 0.75 : 0.55}
          scale={[layout.totalWidth + 9, layout.totalDepth + 9]}
          blur={1.7}
          far={2.4}
          color={theme === 'dark' ? '#000000' : '#23262E'}
        />

        <DeskmatLayer
          config={config}
          totalWidth={layout.totalWidth}
          totalDepth={layout.totalDepth}
        />

        <CaseLayer
          config={config}
          layout={layout}
          bottomOffset={offsets.caseBottom}
          topOffset={offsets.caseTop}
          xray={xray}
        />

        <ModsLayer
          config={config}
          layout={layout}
          offsets={offsets}
        />

        <PlateLayer
          config={config}
          layout={layout}
          offset={offsets.plate}
        />

        <SwitchesAndStabsLayer
          layout={layout}
          config={config}
          offset={offsets.switches}
        />

        <KeycapsLayer
          layout={layout}
          config={config}
          offset={offsets.keycaps}
          hideKeycaps={hideKeycaps && !exploded}
          paintMode={paintMode}
          paintTool={paintTool}
          onPaintKey={(code) => paintKey(code)}
          onEraseKey={(code) => eraseKeyColor(code)}
        />

        {showLabels && (
          <>
            {[
              { y: offsets.keycaps + 0.9, label: 'Keycaps' },
              { y: offsets.caseTop + 0.6, label: 'Top case' },
              { y: offsets.switches + 0.6, label: 'Switches and stabilizers' },
              { y: offsets.plate + 0.4, label: `${PLATES.find((p) => p.id === config.plate)?.name.replace(/ \(.*\)/, '')} plate` },
              config.mods.plateFoam ? { y: offsets.plateFoam + 0.28, label: 'Plate foam' } : null,
              config.mods.peSwitchPad ? { y: offsets.pePad + 0.22, label: 'PE switch pad' } : null,
              config.mods.tapeModLayers > 0
                ? { y: offsets.tapeMod + 0.1, label: config.mods.tapeModLayers === 1 ? '1 layer of tape' : `${config.mods.tapeModLayers} layers of tape` }
                : null,
              config.mods.caseFoam !== 'none'
                ? { y: offsets.caseFoam, label: `${CASE_FOAMS.find((f) => f.id === config.mods.caseFoam)?.shortName} case foam` }
                : null,
              { y: offsets.caseBottom - 0.15, label: 'Bottom case' },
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
                    className={`whitespace-nowrap text-[12px] ${badgeClass}`}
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
  const isDark = theme === 'dark';
  const bg = STAGE_COLOR[theme];

  return (
    <div
      className="stage-canvas-root fixed inset-0 w-full h-full border-0 outline-none select-none"
      tabIndex={-1}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        tabIndex={-1}
        style={{ border: 'none', outline: 'none' }}
        camera={{ position: [-3.2, 12.2, 13.8], fov: FOV, near: 0.5, far: 220 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.NeutralToneMapping,
          toneMappingExposure: 1,
        }}
      >
        <color attach="background" args={[bg]} />

        {/* One large soft key light from behind, a weak fill, and reflections from softboxes */}
        <directionalLight
          position={[-7, 17, -7]}
          intensity={isDark ? 1.5 : 1.9}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-radius={5}
          shadow-camera-left={-15}
          shadow-camera-right={15}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-bias={-0.0003}
          shadow-normalBias={0.03}
        />
        <directionalLight position={[9, 9, 12]} intensity={isDark ? 0.35 : 0.55} />

        <Environment key={theme} resolution={256} frames={1} environmentIntensity={isDark ? 0.62 : 0.8}>
          <color attach="background" args={[isDark ? '#2A2C31' : '#B9BCC2']} />
          <Lightformer form="rect" intensity={isDark ? 3 : 2.6} position={[0, 12, -5]} rotation={[Math.PI / 2.4, 0, 0]} scale={[26, 9, 1]} />
          <Lightformer form="rect" intensity={1.5} position={[-14, 4, 3]} rotation={[0, Math.PI / 2, 0]} scale={[12, 5, 1]} />
          <Lightformer form="rect" intensity={1.1} position={[14, 5, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 4, 1]} />
          <Lightformer form="rect" intensity={isDark ? 0.7 : 1.3} position={[0, 3, 15]} rotation={[0, Math.PI, 0]} scale={[24, 5, 1]} />
        </Environment>

        <KeyboardAssembly />

      </Canvas>
    </div>
  );
}
