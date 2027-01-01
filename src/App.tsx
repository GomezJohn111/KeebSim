import { useEffect } from 'react';
import { soundEngine } from './audio/soundEngine';
import { BottomBar } from './components/BottomBar';
import { CreditsModal } from './components/CreditsModal';
import { LeftRail } from './components/LeftRail';
import { SaveShareModal } from './components/SaveShareModal';
import { SoundTestOverlay } from './components/SoundTestOverlay';
import { TopBar } from './components/TopBar';
import { getSwitchById } from './data/catalog';
import { getLayoutGeometry } from './data/layouts';
import { KeyboardScene } from './scene/KeyboardScene';
import { useKeyboardStore } from './store/useKeyboardStore';
import { keyStateBus } from './utils/keyStateBus';

export function App() {
  const theme = useKeyboardStore((s) => s.theme);
  const switchId = useKeyboardStore((s) => s.config.switch.id);

  // Sync theme class on document root
  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', theme === 'dark');
  }, [theme]);

  // Preload active switch's MP3 sprite quietly after mount
  useEffect(() => {
    const sw = getSwitchById(switchId);
    soundEngine.preloadPack(sw.baseSamplePack);
  }, [switchId]);

  // Global physical keyboard typing listener driving 3D key depression + audio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.repeat || e.metaKey || e.ctrlKey) return;

      const state = useKeyboardStore.getState();
      if (state.saveModalOpen || state.creditsModalOpen) return;

      // Ignore Tab when on switches tab in build mode (used to cycle switches)
      if (e.key === 'Tab' && state.uiMode === 'build' && state.activeTab === 'switches') {
        return;
      }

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
    <main className="relative w-full h-full overflow-hidden">
      <KeyboardScene />
      <TopBar />
      <LeftRail />
      <BottomBar />
      <SoundTestOverlay />
      <SaveShareModal />
      <CreditsModal />
    </main>
  );
}

export default App;
