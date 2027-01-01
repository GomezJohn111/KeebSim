import { useState } from 'react';
import {
  ChevronDown,
  Eye,
  GitCompare,
  Info,
  Layers,
  Moon,
  RotateCcw,
  Share2,
  Sun,
} from 'lucide-react';
import { getSwitchById } from '../data/catalog';
import { BUILD_PRESETS } from '../data/presets';
import { useKeyboardStore } from '../store/useKeyboardStore';

export function TopBar() {
  const [presetsOpen, setPresetsOpen] = useState(false);

  const config = useKeyboardStore((s) => s.config);
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const theme = useKeyboardStore((s) => s.theme);
  const exploded = useKeyboardStore((s) => s.exploded);
  const xray = useKeyboardStore((s) => s.xray);
  const abSnapshot = useKeyboardStore((s) => s.abSnapshot);
  const abActiveSlot = useKeyboardStore((s) => s.abActiveSlot);

  const setUiMode = useKeyboardStore((s) => s.setUiMode);
  const toggleTheme = useKeyboardStore((s) => s.toggleTheme);
  const toggleExploded = useKeyboardStore((s) => s.toggleExploded);
  const toggleXray = useKeyboardStore((s) => s.toggleXray);
  const triggerCameraReset = useKeyboardStore((s) => s.triggerCameraReset);
  const loadPreset = useKeyboardStore((s) => s.loadPreset);
  const captureAbSnapshot = useKeyboardStore((s) => s.captureAbSnapshot);
  const toggleAbSlot = useKeyboardStore((s) => s.toggleAbSlot);
  const setSaveModalOpen = useKeyboardStore((s) => s.setSaveModalOpen);
  const setCreditsModalOpen = useKeyboardStore((s) => s.setCreditsModalOpen);

  const sw = getSwitchById(config.switch.id);

  return (
    <header className="glass-panel fixed top-0 left-0 right-0 z-30 h-14 px-3 sm:px-6 flex items-center justify-between gap-2 border-t-0 border-l-0 border-r-0">
      {/* Brand */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center border border-[var(--border-strong)] bg-[var(--surface-solid)] shadow-xs shrink-0"
            aria-hidden="true"
          >
            <div className="grid grid-cols-2 gap-0.5">
              <span className="w-1.5 h-1.5 rounded-[1px] bg-[var(--text)]" />
              <span className="w-1.5 h-1.5 rounded-[1px] bg-[var(--text-subtle)]" />
              <span className="w-1.5 h-1.5 rounded-[1px] bg-[var(--text-subtle)]" />
              <span className="w-1.5 h-1.5 rounded-[1px] bg-[var(--text)]" />
            </div>
          </div>
          <span className="hidden sm:inline font-display font-bold text-[15px] tracking-tight text-[var(--text)]">
            KeebSim
          </span>
        </div>
        <span className="hidden lg:inline-flex items-center text-[12px] text-[var(--text-muted)] border-l border-[var(--border)] pl-3 truncate">
          {config.layout.toUpperCase()} · {sw.shortName}
        </span>
      </div>

      {/* Mode Switcher */}
      <nav
        aria-label="Workspace mode"
        className="flex items-center p-0.5 sm:p-1 rounded-full bg-[var(--surface-muted)] border border-[var(--border)] shrink-0"
      >
        <button
          id="mode-build-btn"
          type="button"
          onClick={() => setUiMode('build')}
          className={`whitespace-nowrap px-3 sm:px-4 py-1 rounded-full text-[11.5px] sm:text-[12px] font-semibold transition-all cursor-pointer ${
            uiMode === 'build'
              ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          Build
        </button>
        <button
          id="mode-soundtest-btn"
          type="button"
          onClick={() => setUiMode('soundtest')}
          className={`whitespace-nowrap px-3 sm:px-4 py-1 rounded-full text-[11.5px] sm:text-[12px] font-semibold transition-all cursor-pointer ${
            uiMode === 'soundtest'
              ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          Sound Test
        </button>
      </nav>

      {/* Right Tools */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {uiMode === 'build' && (
          <>
            <button
              id="btn-exploded"
              type="button"
              onClick={toggleExploded}
              title="Exploded View"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition cursor-pointer ${
                exploded
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                  : 'border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Exploded</span>
            </button>
            <button
              id="btn-xray"
              type="button"
              onClick={toggleXray}
              title="X-Ray Case"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition cursor-pointer ${
                xray
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                  : 'border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden md:inline">X-Ray</span>
            </button>
          </>
        )}

        {/* Presets dropdown */}
        <div className="relative">
          <button
            id="btn-presets"
            type="button"
            onClick={() => setPresetsOpen((o) => !o)}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
          >
            Presets
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {presetsOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setPresetsOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-64 rounded-2xl glass-panel shadow-xl p-1.5 z-50">
                <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Curated Starter Builds
                </div>
                {BUILD_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      loadPreset(p.id);
                      setPresetsOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-[var(--surface-muted)] transition cursor-pointer"
                  >
                    <div className="text-[12.5px] font-semibold text-[var(--text)]">{p.label}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{p.tagline}</div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* A/B snapshot */}
        <button
          id="btn-ab-compare"
          type="button"
          onClick={() => (abSnapshot ? toggleAbSlot() : captureAbSnapshot())}
          title={abSnapshot ? 'Toggle A/B Comparison' : 'Save Snapshot A for Comparison'}
          className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition cursor-pointer ${
            abSnapshot
              ? abActiveSlot === 'snapshot'
                ? 'bg-amber-500 text-white border-transparent'
                : 'border-[var(--border-strong)] bg-[var(--surface-solid)] text-[var(--text)]'
              : 'border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
          }`}
        >
          <GitCompare className="w-3.5 h-3.5" />
          <span>{abSnapshot ? (abActiveSlot === 'snapshot' ? 'Viewing A' : 'Viewing B') : 'A/B'}</span>
        </button>

        <button
          id="btn-reset-cam"
          type="button"
          onClick={triggerCameraReset}
          title="Reset Camera"
          className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          id="btn-theme"
          type="button"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Dark Studio Mode' : 'Light Studio Mode'}
          className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
        >
          {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
        </button>

        <button
          id="btn-credits"
          type="button"
          onClick={() => setCreditsModalOpen(true)}
          title="Audio Credits & Attribution"
          className="hidden sm:inline-flex p-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
        >
          <Info className="w-3.5 h-3.5" />
        </button>

        <button
          id="btn-save-share"
          type="button"
          onClick={() => setSaveModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 transition cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Save</span>
        </button>
      </div>
    </header>
  );
}
