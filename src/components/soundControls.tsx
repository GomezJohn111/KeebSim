import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { AutoPlayPattern } from '../types/keyboard';
import { keyStateBus } from '../utils/keyStateBus';
import { IconButton, Slider } from './ui';

export function playTap(kind: 'alpha' | 'space' | 'chord') {
  soundEngine.playQuickTest(
    kind,
    useKeyboardStore.getState().getEffectiveConfig(),
    (code) => keyStateBus.press(code),
    (code) => keyStateBus.release(code)
  );
}

export function stopPlaying() {
  soundEngine.stopAutoPlay();
  keyStateBus.clearAll();
  useKeyboardStore.getState().setIsAutoPlaying(false);
}

export function startPlaying(pattern: AutoPlayPattern) {
  const state = useKeyboardStore.getState();
  state.setAutoPlayPattern(pattern);
  state.setIsAutoPlaying(true);
  soundEngine.startAutoPlay(
    () => useKeyboardStore.getState().getEffectiveConfig(),
    (code) => keyStateBus.press(code),
    (code) => keyStateBus.release(code),
    () => {
      keyStateBus.clearAll();
      useKeyboardStore.getState().setIsAutoPlaying(false);
    },
    pattern
  );
}

export function togglePlaying() {
  const { isAutoPlaying, autoPlayPattern } = useKeyboardStore.getState();
  if (isAutoPlaying) stopPlaying();
  else startPlaying(autoPlayPattern);
}

export function VolumeControl() {
  const volume = useKeyboardStore((s) => s.volume);
  const muted = useKeyboardStore((s) => s.muted);
  const setVolume = useKeyboardStore((s) => s.setVolume);
  const toggleMuted = useKeyboardStore((s) => s.toggleMuted);
  const mute = (next: boolean) => {
    if (next !== muted) toggleMuted();
    soundEngine.setMuted(next);
  };
  return (
    <div className="flex items-center gap-1">
      <IconButton label={muted ? 'Unmute' : 'Mute'} onClick={() => mute(!muted)}>
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </IconButton>
      <Slider
        label="Volume"
        className="w-16"
        value={muted ? 0 : volume}
        onChange={(v) => {
          setVolume(v);
          soundEngine.setVolume(v);
          if (v > 0) mute(false);
        }}
      />
    </div>
  );
}
