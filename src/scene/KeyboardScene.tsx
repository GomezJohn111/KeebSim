import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { getLayoutGeometry } from '../data/layouts';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { CameraPreset } from '../types/keyboard';
import { layerNames } from './layerNames';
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

/** A pool of light behind the board instead of one flat tone. Centre, then edge. */
const BACKDROP = { light: ['#F2F3F4', '#DDDFE3'], dark: ['#25272B', '#131417'] } as const;

function Backdrop({ theme }: { theme: 'light' | 'dark' }) {
  const scene = useThree((s) => s.scene);
  const texture = useMemo(() => {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const g = canvas.getContext('2d')!;
    const [centre, edge] = BACKDROP[theme];
    const pool = g.createRadialGradient(size * 0.5, size * 0.34, 0, size * 0.5, size * 0.34, size * 0.82);
    pool.addColorStop(0, centre);
    pool.addColorStop(0.45, STAGE_COLOR[theme]);
    pool.addColorStop(1, edge);
    g.fillStyle = pool;
    g.fillRect(0, 0, size, size);
    // A level of noise, so the slow fade doesn't show steps
    const px = g.getImageData(0, 0, size, size);
    for (let i = 0; i < px.data.length; i += 4) {
      const n = Math.random() * 2 - 1;
      for (let c = 0; c < 3; c++) px.data[i + c] += n;
    }
    g.putImageData(px, 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [theme]);
  useLayoutEffect(() => {
    scene.background = texture;
    return () => {
      scene.background = null;
      texture.dispose();
    };
  }, [scene, texture]);
  return null;
}

/** What the customizer covers on the left: 328px panel plus its margin. */
const PANEL_WIDTH = 344;

const HERO_LOOK = new THREE.Vector3(-0.6, 0.7, 0.9);
const HERO_DRIFT = new THREE.Vector3(-1.6, 1.1, 2.2);

/** Says so once the board has been drawn for long enough that its layers have stopped moving. */
function AfterSettling({ active, then }: { active: boolean; then: () => void }) {
  const drawn = useRef(0);
  useFrame((_, delta) => {
    if (!active) drawn.current = 0;
    else if ((drawn.current += Math.min(delta, 0.05)) >= 0.6) then();
  });
  return null;
}

function CameraController({
  totalWidth,
  exploded,
  uiMode,
  sidebarCollapsed,
  introOpen,
  hero,
  shown,
  covered,
  sheetOpen,
  typingHidden,
  cameraPreset,
  resetTick,
}: {
  totalWidth: number;
  exploded: boolean;
  uiMode: 'build' | 'soundtest';
  sidebarCollapsed: boolean;
  introOpen: boolean;
  hero: boolean;
  /** False while the board is still fading in, so that none of the opening movement goes unseen. */
  shown: boolean;
  /** The introduction has the board completely hidden. */
  covered: boolean;
  sheetOpen: boolean;
  typingHidden: boolean;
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
  const wasHero = useRef<boolean | null>(null);

  useEffect(() => {
    if (size.width === 0 || size.height === 0) return;
    const aspect = size.width / Math.max(1, size.height);
    const isNarrow = size.width < 768;
    const typing = uiMode === 'soundtest' && !typingHidden;
    const showSidebar = uiMode === 'build' && !isNarrow && !sidebarCollapsed;
    const vFovRad = THREE.MathUtils.degToRad(FOV);
    const hFovHalfTan = Math.tan(vFovRad / 2) * Math.max(0.35, aspect);

    // Compute exact distance required for full keyboard width (with generous side margin)
    const covered = showSidebar ? PANEL_WIDTH : 0;
    const usableFraction = ((size.width - covered) / size.width) * (isNarrow ? 0.9 : typing ? 0.66 : 0.86);
    // Slide the picture, not the camera, so the board sits centred in the space the panel leaves
    viewShift.current = [
      -covered / 2,
      introOpen ? (exploded ? size.height * (isNarrow ? 0.1 : -0.07) : 0) : isNarrow && uiMode === 'build' && sheetOpen ? size.height * 0.25 : typing ? size.height * 0.055 : 0,
    ];
    const neededHalfW = ((totalWidth + (exploded ? 5.6 : 1.8)) / 2) / usableFraction;
    // The introduction writes above the board, so the taken-apart view stands further back and lower
    const room = introOpen && exploded ? 1.3 : 1;
    const distFromWidth = (neededHalfW / hFovHalfTan) * room;

    const widthScale = Math.max(1.0, totalWidth / 15.5);

    if (hero) {
      // Low and close, so the keys run off the screen and the far ones fall out of focus
      const d = isNarrow ? 17 : 14.5;
      targetPos.current.set(HERO_LOOK.x - d * 0.3, HERO_LOOK.y + d * 0.42, HERO_LOOK.z + d * 0.86);
      targetLook.current.copy(HERO_LOOK);
      viewShift.current = [0, size.height * (isNarrow ? -0.2 : -0.27)];
    } else if (cameraPreset === 'top') {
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
      // With the typing area put away the board can come closer
      const d = Math.max((typingHidden ? 14 : 16.2) * LENS * widthScale, distFromWidth);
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
      // The close-up settles into place as the page opens
      camera.position.copy(targetPos.current).addScaledVector(HERO_DRIFT, hero ? 1 : 0);
      controlsRef.current.target.copy(targetLook.current);
      controlsRef.current.update();
    }
    // Out of sight there is nothing to glide for, and gliding would keep redrawing the board behind the page.
    // Leaving the close-up for the end of the introduction cuts too, as the board was hidden in between.
    const cut = introOpen && (covered || (wasHero.current !== null && wasHero.current !== hero));
    if (cut && controlsRef.current) {
      camera.position.copy(targetPos.current);
      controlsRef.current.target.copy(targetLook.current);
      shiftNow.current = [viewShift.current[0], viewShift.current[1]];
      controlsRef.current.update();
    }
    wasHero.current = hero;
    userInteracted.current = false;
  }, [totalWidth, exploded, introOpen, hero, covered, uiMode, sidebarCollapsed, sheetOpen, typingHidden, cameraPreset, resetTick, size.width, size.height, camera]);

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

    if (userInteracted.current || !controlsRef.current || (hero && !shown)) return;
    const k = 1 - Math.exp(-(hero ? 1.6 : 5.8) * Math.min(delta, 0.05));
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

function KeyboardAssembly({ shown }: { shown: boolean }) {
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
  const introView = useKeyboardStore((s) => s.introView);
  const typingHidden = useKeyboardStore((s) => s.typingHidden);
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

  // In the introduction the names wait until the keyboard has the screen to itself
  // A phone has no room beside the board, so the introduction lists them instead
  const narrow = useThree((s) => s.size.width < 768);
  const showLabels = exploded && uiMode === 'build' && (!introOpen || (introView === 'board' && !narrow));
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
        // The parts and sound screens hide the board, so it waits there ready in the close-up it will return to
        hero={introOpen && (introView === 'hero' || introView === 'covered')}
        shown={shown}
        covered={introOpen && introView === 'covered'}
        sheetOpen={sheetOpen}
        typingHidden={typingHidden}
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
            {layerNames(config, offsets)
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
  // While the introduction hides the board, or slides over the close-up, drawing it makes scrolling stutter.
  const rest = useKeyboardStore((s) => s.introOpen && (s.introStill || s.introView === 'covered'));
  // It may only rest once it has drawn the picture it will be left showing: coming back up from the end,
  // the camera and the layers still have to get to the close-up.
  const away = useKeyboardStore((s) => !s.introOpen || s.introView === 'peek' || s.introView === 'board');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (away) setReady(false);
  }, [away]);
  // Out of sight until it has settled, then it fades in. It never pops into place, on opening or on the way back up.
  // (1% rather than none: a wholly invisible canvas can stall the page while it loads.)
  const shown = away || ready;
  return (
    <div
      className={`stage-canvas-root fixed inset-0 w-full h-full border-0 outline-none select-none ${shown ? 'transition-opacity duration-[1200ms] ease-out' : 'opacity-[0.01]'}`}
      tabIndex={-1}
    >
      <Canvas
        frameloop={rest && ready ? 'never' : 'always'}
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
        <Backdrop theme={theme} />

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
        <directionalLight position={[9, 9, 12]} intensity={isDark ? 0.35 : 0.8} />

        <Environment key={theme} resolution={256} frames={1} environmentIntensity={isDark ? 0.62 : 0.8}>
          <color attach="background" args={[isDark ? '#2A2C31' : '#B9BCC2']} />
          <Lightformer form="rect" intensity={isDark ? 3 : 2.6} position={[0, 12, -5]} rotation={[Math.PI / 2.4, 0, 0]} scale={[26, 9, 1]} />
          <Lightformer form="rect" intensity={1.5} position={[-14, 4, 3]} rotation={[0, Math.PI / 2, 0]} scale={[12, 5, 1]} />
          <Lightformer form="rect" intensity={1.1} position={[14, 5, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 4, 1]} />
          <Lightformer form="rect" intensity={isDark ? 0.7 : 1.3} position={[0, 3, 15]} rotation={[0, Math.PI, 0]} scale={[24, 5, 1]} />
        </Environment>

        <KeyboardAssembly shown={shown} />
        <AfterSettling active={!away && !ready} then={() => setReady(true)} />

      </Canvas>
    </div>
  );
}
