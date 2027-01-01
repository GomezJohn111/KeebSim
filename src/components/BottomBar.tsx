import { useMemo } from 'react';
import { ArrowRight, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { soundEngine } from '../audio/soundEngine';
import { getSwitchById } from '../data/catalog';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { keyStateBus } from '../utils/keyStateBus';
import { SpectrumBars } from './SpectrumBars';

export function BottomBar() {
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const config = useKeyboardStore((s) =>
    s.abActiveSlot === 'snapshot' && s.abSnapshot ? s.abSnapshot.config : s.config
  );
  const volume = useKeyboardStore((s) => s.volume);
  const muted = useKeyboardStore((s) => s.muted);
  const isAutoPlaying = useKeyboardStore((s) => s.isAutoPlaying);
  const autoPlayPattern = useKeyboardStore((s) => s.autoPlayPattern);
  const sidebarCollapsed = useKeyboardStore((s) => s.sidebarCollapsed);

  const setVolume = useKeyboardStore((s) => s.setVolume);
  const toggleMuted = useKeyboardStore((s) => s.toggleMuted);
  const setIsAutoPlaying = useKeyboardStore((s) => s.setIsAutoPlaying);
  const setUiMode = useKeyboardStore((s) => s.setUiMode);

  const profile = useMemo(() => computeAcousticProfile(config), [config]);
  const sw = getSwitchById(config.switch.id);

  if (uiMode === 'soundtest') return null;

  const handleAutoPlay = () => {
    if (isAutoPlaying) {
      soundEngine.stopAutoPlay();
      keyStateBus.clearAll();
      setIsAutoPlaying(false);
      return;
    }
    setIsAutoPlaying(true);
    soundEngine.startAutoPlay(
      () => useKeyboardStore.getState().getEffectiveConfig(),
      (code) => keyStateBus.press(code),
      (code) => keyStateBus.release(code),
      () => {
        keyStateBus.clearAll();
        setIsAutoPlaying(false);
      },
      autoPlayPattern
    );
  };

  return (
    <div
      className={`hidden md:flex fixed bottom-4 right-4 z-20 justify-center pointer-events-none transition-all duration-300 ${
        sidebarCollapsed ? 'left-4' : 'left-[360px]'
      }`}
    >
      <div className="pointer-events-auto hig-material rounded-full px-3 py-2 flex items-center gap-3.5 max-w-[680px] w-full">
        <button
          id="btn-autoplay-bar"
          type="button"
          onClick={handleAutoPlay}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[12px] font-semibold transition cursor-pointer shrink-0"
        >
          {isAutoPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
          {isAutoPlaying ? 'Stop' : 'Play'}
        </button>

        <div className="min-w-0 flex-1">
          <div className="text-[12.5px] font-semibold text-[var(--text)] truncate">
            {profile.descriptor} · {sw.shortName}
          </div>
          <div className="text-[10.5px] text-[var(--text-subtle)] truncate font-mono-keeb">
            ~{profile.estimatedPeakHz} Hz · Type or click any key
          </div>
        </div>

        <SpectrumBars bars={12} height={18} className="text-[var(--text)] shrink-0" />

        <div className="flex items-center gap-2 shrink-0 border-l hig-divider pl-3">
          <button
            type="button"
            onClick={() => {
              toggleMuted();
              soundEngine.setMuted(!muted);
            }}
            className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setVolume(v);
              soundEngine.setVolume(v);
              if (muted && v > 0) {
                toggleMuted();
                soundEngine.setMuted(false);
              }
            }}
            className="hig-slider w-16"
            aria-label="Volume"
          />
        </div>

        <button
          type="button"
          onClick={() => setUiMode('soundtest')}
          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--accent)] hover:opacity-80 border-l hig-divider pl-3 pr-1 shrink-0 cursor-pointer"
        >
          Focus <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
