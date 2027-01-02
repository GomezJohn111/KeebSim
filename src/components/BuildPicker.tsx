import { ChevronDown } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { BUILD_PRESETS } from '../data/presets';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { BuildArt } from './art/BuildArt';
import { Menu } from './ui';

const BUILDS = BUILD_PRESETS.map((p) => ({ ...p, sound: computeAcousticProfile(p.config).descriptor }));

/** The pre-made builds, shown as the boards they are. */
export function BuildPicker() {
  const name = useKeyboardStore((s) => s.config.name);
  const store = useKeyboardStore.getState;
  return (
    <Menu
      id="btn-presets"
      label="Choose a build"
      width={720}
      className="min-w-0"
      button={
        <>
          <span className="max-w-[56px] truncate text-[14px] font-semibold text-ink sm:max-w-[104px] md:max-w-[64px] lg:max-w-[140px] xl:max-w-[200px]">{name || 'KeebSim'}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
        </>
      }
    >
      <div className="flex items-baseline justify-between px-2.5 pb-2 pt-1.5">
        <h2 className="text-[15px] font-semibold">Pre-made builds</h2>
        <button type="button" onClick={() => store().resetToDefault()} className="rounded-md px-2 py-1 text-[12px] text-muted hover:bg-fill hover:text-ink">
          Start over
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1.5 md:grid-cols-3">
        {BUILDS.map((p) => {
          const selected = name === p.label;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={selected}
              onClick={() => store().loadPreset(p.id)}
              className={`flex min-w-0 flex-col rounded-xl p-2 text-left transition-colors ${selected ? 'bg-solid shadow-[inset_0_0_0_1.5px_var(--text)]' : 'hover:bg-fill'}`}
            >
              <span className="block aspect-[19/12] w-full rounded-lg bg-fill p-1">
                <BuildArt config={p.config} />
              </span>
              <span className="mt-2 text-[13px] font-semibold leading-tight">{p.label}</span>
              <span className="mt-0.5 text-[12px] leading-tight text-muted">{p.sound}</span>
              <span className="mt-0.5 text-[11px] leading-tight text-subtle">{p.tagline}</span>
            </button>
          );
        })}
      </div>
    </Menu>
  );
}
