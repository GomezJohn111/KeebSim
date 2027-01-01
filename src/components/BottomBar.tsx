import { useMemo } from 'react';
import { Play, Square } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { getSwitchById } from '../data/catalog';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { togglePlaying, VolumeControl } from './soundControls';
import { SpectrumBars } from './SpectrumBars';

export function BottomBar() {
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const config = useKeyboardStore((s) => (s.abActiveSlot === 'snapshot' && s.abSnapshot ? s.abSnapshot.config : s.config));
  const isAutoPlaying = useKeyboardStore((s) => s.isAutoPlaying);
  const sidebarCollapsed = useKeyboardStore((s) => s.sidebarCollapsed);
  const profile = useMemo(() => computeAcousticProfile(config), [config]);

  if (uiMode === 'soundtest') return null;

  return (
    <div className={`pointer-events-none fixed bottom-4 right-4 z-20 hidden justify-center transition-[left] duration-300 md:flex ${sidebarCollapsed ? 'left-4' : 'left-[360px]'}`}>
      <div className="panel pointer-events-auto flex items-center gap-4 py-2 pl-2 pr-4">
        <button
          id="btn-autoplay-bar"
          type="button"
          aria-label={isAutoPlaying ? 'Stop' : 'Play a typing sample'}
          onClick={togglePlaying}
          className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-ink text-on-ink transition-opacity hover:opacity-85"
        >
          {isAutoPlaying ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3.5 w-3.5 translate-x-px fill-current" />}
        </button>
        <div className="w-[172px]">
          <div className="truncate text-[13px] font-semibold leading-tight">{profile.descriptor}</div>
          <div className="truncate text-[12px] leading-tight text-subtle">{getSwitchById(config.switch.id).name}</div>
        </div>
        <SpectrumBars bars={14} height={20} className="hidden lg:block" />
        <VolumeControl />
      </div>
    </div>
  );
}
