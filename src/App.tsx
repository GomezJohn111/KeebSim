import { useEffect } from 'react';
import { soundEngine } from './audio/soundEngine';
import { BottomBar } from './components/BottomBar';
import { CreditsModal } from './components/CreditsModal';
import { InspectorSidebar } from './components/InspectorSidebar';
import { SaveShareModal } from './components/SaveShareModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { SoundTestOverlay } from './components/SoundTestOverlay';
import { TopBar } from './components/TopBar';
import { getSwitchById } from './data/catalog';
import { getLayoutGeometry } from './data/layouts';
import { KeyboardScene } from './scene/KeyboardScene';
import { useKeyboardStore } from './store/useKeyboardStore';
import { CameraPreset } from './types/keyboard';
import { keyStateBus } from './utils/keyStateBus';

const CAM_KEYS: Record<string, CameraPreset> = {
  '1': 'studio',
  '2': 'top',
  '3': 'side',
  '4': 'closeup',
  '5': 'bottom',
};

export function App() {
  const theme = useKeyboardStore((s) => s.theme);
  const switchId = useKeyboardStore((s) => s.config.switch.id);

  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', theme === 'dark');
  }, [theme]);

  // Silently prefetch raw MP3 bytes without creating AudioContext before first gesture
  useEffect(() => {
    const sw = getSwitchById(switchId);
    soundEngine.preloadPack(sw.baseSamplePack);
  }, [switchId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const state = useKeyboardStore.getState();

      // Escape dismisses open sheets
      if (e.key === 'Escape') {
        if (state.saveModalOpen) state.setSaveModalOpen(false);
        if (state.creditsModalOpen) state.setCreditsModalOpen(false);
        if (state.shortcutsModalOpen) state.setShortcutsModalOpen(false);
        return;
      }

      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Global Cmd/Ctrl shortcuts
      if (e.metaKey || e.ctrlKey) {
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) state.redo();
          else state.undo();
          return;
        }
        if (e.key.toLowerCase() === 'y') {
          e.preventDefault();
          state.redo();
          return;
        }
        if (e.key === '\\') {
          e.preventDefault();
          state.toggleSidebarCollapsed();
          return;
        }
        return;
      }

      if (state.saveModalOpen || state.creditsModalOpen || state.shortcutsModalOpen) return;

      // Build-mode convenience shortcuts (never interfere with Sound Test typing!)
      if (state.uiMode === 'build' && !e.repeat) {
        if (e.key === '?') {
          state.setShortcutsModalOpen(true);
          return;
        }
        if (CAM_KEYS[e.key]) {
          state.setCameraPreset(CAM_KEYS[e.key]);
          return;
        }
        if (e.key.toLowerCase() === 'e') {
          state.toggleExploded();
          return;
        }
        if (e.key.toLowerCase() === 'k') {
          state.toggleHideKeycaps();
          return;
        }
        if (e.key.toLowerCase() === 'x') {
          state.toggleXray();
          return;
        }
      }

      if (e.repeat) return;
      if (e.key === 'Tab' && state.uiMode === 'build' && state.activeTab === 'switches') return;

      const cfg = state.getEffectiveConfig();
      const layout = getLayoutGeometry(cfg.layout, cfg.hasKnob);
      const keyDef = layout.keys.find((k) => k.code === e.code);

      keyStateBus.press(e.code);
      soundEngine.playKeyDown(keyDef, cfg);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (!keyStateBus.pressed.has(e.code)) return;
      const state = useKeyboardStore.getState();
      const cfg = state.getEffectiveConfig();
      const layout = getLayoutGeometry(cfg.layout, cfg.hasKnob);
      const keyDef = layout.keys.find((k) => k.code === e.code);

      keyStateBus.release(e.code);
      soundEngine.playKeyUp(keyDef, cfg);
    };

    const onBlur = () => {
      keyStateBus.clearAll();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden outline-none border-0">
      <KeyboardScene />
      <TopBar />
      <InspectorSidebar />
      <BottomBar />
      <SoundTestOverlay />
      <SaveShareModal />
      <CreditsModal />
      <ShortcutsModal />
    </main>
  );
}

export default App;
