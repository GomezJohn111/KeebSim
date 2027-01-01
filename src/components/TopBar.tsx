import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  Eye,
  EyeOff,
  GitCompare,
  Info,
  Keyboard,
  Layers,
  Moon,
  MoreHorizontal,
  PanelLeft,
  Redo2,
  RotateCcw,
  Share2,
  Sun,
  Undo2,
} from 'lucide-react';
import { BUILD_PRESETS } from '../data/presets';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { CameraPreset } from '../types/keyboard';

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string; key: string }> = [
  { id: 'studio', label: 'Studio Angle', key: '1' },
  { id: 'top', label: 'Top-Down', key: '2' },
  { id: 'side', label: 'Side Profile', key: '3' },
  { id: 'closeup', label: 'Switch Close-Up', key: '4' },
  { id: 'bottom', label: 'Underside & Weight', key: '5' },
];

export function TopBar() {
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [camOpen, setCamOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const config = useKeyboardStore((s) => s.config);
  const canUndo = useKeyboardStore((s) => s.past.length > 0);
  const canRedo = useKeyboardStore((s) => s.future.length > 0);
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const theme = useKeyboardStore((s) => s.theme);
  const exploded = useKeyboardStore((s) => s.exploded);
  const xray = useKeyboardStore((s) => s.xray);
  const hideKeycaps = useKeyboardStore((s) => s.hideKeycaps);
  const cameraPreset = useKeyboardStore((s) => s.cameraPreset);
  const sidebarCollapsed = useKeyboardStore((s) => s.sidebarCollapsed);
  const abSnapshot = useKeyboardStore((s) => s.abSnapshot);
  const abActiveSlot = useKeyboardStore((s) => s.abActiveSlot);

  const setUiMode = useKeyboardStore((s) => s.setUiMode);
  const toggleTheme = useKeyboardStore((s) => s.toggleTheme);
  const toggleExploded = useKeyboardStore((s) => s.toggleExploded);
  const toggleXray = useKeyboardStore((s) => s.toggleXray);
  const toggleHideKeycaps = useKeyboardStore((s) => s.toggleHideKeycaps);
  const setCameraPreset = useKeyboardStore((s) => s.setCameraPreset);
  const toggleSidebarCollapsed = useKeyboardStore((s) => s.toggleSidebarCollapsed);
  const undo = useKeyboardStore((s) => s.undo);
  const redo = useKeyboardStore((s) => s.redo);
  const resetToDefault = useKeyboardStore((s) => s.resetToDefault);
  const loadPreset = useKeyboardStore((s) => s.loadPreset);
  const captureAbSnapshot = useKeyboardStore((s) => s.captureAbSnapshot);
  const toggleAbSlot = useKeyboardStore((s) => s.toggleAbSlot);
  const setSaveModalOpen = useKeyboardStore((s) => s.setSaveModalOpen);
  const setCreditsModalOpen = useKeyboardStore((s) => s.setCreditsModalOpen);
  const setShortcutsModalOpen = useKeyboardStore((s) => s.setShortcutsModalOpen);

  const closeMenus = () => {
    setPresetsOpen(false);
    setCamOpen(false);
    setMoreOpen(false);
  };

  return (
    <header className="hig-material fixed top-0 left-0 right-0 z-30 h-[52px] px-3 sm:px-5 flex items-center justify-between gap-2 border-t-0 border-l-0 border-r-0">
      {/* Left: Brand + Build Title Preset Switcher */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <div
          className="w-7 h-7 rounded-[9px] flex items-center justify-center bg-[var(--text)] text-[var(--bg)] shadow-xs shrink-0"
          aria-hidden="true"
        >
          <div className="grid grid-cols-2 gap-[2px]">
            <span className="w-[5px] h-[5px] rounded-[1px] bg-current" />
            <span className="w-[5px] h-[5px] rounded-[1px] bg-current opacity-45" />
            <span className="w-[5px] h-[5px] rounded-[1px] bg-current opacity-45" />
            <span className="w-[5px] h-[5px] rounded-[1px] bg-current" />
          </div>
        </div>

        <div className="relative">
          <button
            id="btn-presets"
            type="button"
            onClick={() => {
              const next = !presetsOpen;
              closeMenus();
              setPresetsOpen(next);
            }}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-[var(--surface-muted)] transition cursor-pointer"
          >
            <span className="hidden sm:inline font-display font-semibold text-[14px] tracking-[-0.015em] text-[var(--text)] max-w-[180px] truncate">
              {config.name || 'KeebSim'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
          </button>

          {presetsOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={closeMenus} />
              <div className="absolute left-0 mt-2 w-72 rounded-2xl hig-material-strong p-1.5 z-50">
                <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Curated Starter Builds
                </div>
                {BUILD_PRESETS.map((p) => {
                  const active = config.name === p.label;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        loadPreset(p.id);
                        closeMenus();
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl transition cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)]/12 text-[var(--text)]'
                          : 'hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold text-[var(--text)] flex items-center justify-between">
                        <span>{p.label}</span>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">{p.tagline}</div>
                    </button>
                  );
                })}
                <div className="my-1 border-t hig-divider" />
                <button
                  type="button"
                  onClick={() => {
                    resetToDefault();
                    closeMenus();
                  }}
                  className="w-full text-left px-3 py-1.5 rounded-xl text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
                >
                  Reset to Default Build
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Center: True Apple Segmented Control */}
      <nav
        aria-label="Workspace mode"
        className="flex items-center p-[3px] rounded-full bg-[var(--surface-muted)] shrink-0"
      >
        <button
          id="mode-build-btn"
          type="button"
          onClick={() => setUiMode('build')}
          className={`whitespace-nowrap px-3.5 sm:px-5 py-[4px] rounded-full text-[12px] font-medium transition-all duration-200 cursor-pointer ${
            uiMode === 'build'
              ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.12)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          Build
        </button>
        <button
          id="mode-soundtest-btn"
          type="button"
          onClick={() => setUiMode('soundtest')}
          className={`whitespace-nowrap px-3.5 sm:px-5 py-[4px] rounded-full text-[12px] font-medium transition-all duration-200 cursor-pointer ${
            uiMode === 'soundtest'
              ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-[0_1px_4px_rgba(0,0,0,0.12)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          Sound Test
        </button>
      </nav>

      {/* Right: Clean macOS Toolbar Controls */}
      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
        {uiMode === 'build' && (
          <>
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="Undo (⌘Z)"
              className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
            >
              <Undo2 className="w-[15px] h-[15px]" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="Redo (⇧⌘Z)"
              className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
            >
              <Redo2 className="w-[15px] h-[15px]" />
            </button>

            <span className="hidden lg:block w-px h-4 bg-[var(--separator)] mx-1" />

            <button
              id="btn-exploded"
              type="button"
              onClick={toggleExploded}
              title="Exploded View (E)"
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition cursor-pointer whitespace-nowrap ${
                exploded
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Layers className="w-[14px] h-[14px]" />
              <span className="hidden xl:inline">Exploded</span>
            </button>
            <button
              id="btn-hide-caps"
              type="button"
              onClick={toggleHideKeycaps}
              title="Hide / Show Keycaps (K)"
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition cursor-pointer whitespace-nowrap ${
                hideKeycaps
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <EyeOff className="w-[14px] h-[14px]" />
              <span className="hidden xl:inline">Hide Caps</span>
            </button>
            <button
              id="btn-xray"
              type="button"
              onClick={toggleXray}
              title="X-Ray Case (X)"
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition cursor-pointer whitespace-nowrap ${
                xray
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Eye className="w-[14px] h-[14px]" />
              <span className="hidden xl:inline">X-Ray</span>
            </button>
          </>
        )}

        {/* Camera Angle Picker */}
        <div className="relative hidden sm:block">
          <button
            id="btn-camera-presets"
            type="button"
            onClick={() => {
              const next = !camOpen;
              closeMenus();
              setCamOpen(next);
            }}
            title="Camera Angles (1–5)"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
          >
            <Camera className="w-[15px] h-[15px]" />
          </button>
          {camOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={closeMenus} />
              <div className="absolute right-0 mt-2 w-48 rounded-2xl hig-material-strong p-1.5 z-50">
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Camera Angle
                </div>
                {CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setCameraPreset(p.id);
                      closeMenus();
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-[12px] transition cursor-pointer ${
                      cameraPreset === p.id
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                        : 'text-[var(--text)] hover:bg-[var(--surface-muted)] font-medium'
                    }`}
                  >
                    <span>{p.label}</span>
                    <span className="text-[10px] opacity-65 font-mono-keeb">{p.key}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* A/B compare pill */}
        <button
          id="btn-ab-compare"
          type="button"
          onClick={() => (abSnapshot ? toggleAbSlot() : captureAbSnapshot())}
          title={abSnapshot ? 'Toggle A/B Comparison' : 'Save Snapshot A for Comparison'}
          className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition cursor-pointer ${
            abSnapshot
              ? abActiveSlot === 'snapshot'
                ? 'bg-amber-500 text-white'
                : 'bg-[var(--surface-muted)] text-[var(--text)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
          }`}
        >
          <GitCompare className="w-[14px] h-[14px]" />
          <span>{abSnapshot ? (abActiveSlot === 'snapshot' ? 'A' : 'B') : 'A/B'}</span>
        </button>

        {/* Theme toggle */}
        <button
          id="btn-theme"
          type="button"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Dark Studio Mode' : 'Light Studio Mode'}
          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
        >
          {theme === 'light' ? <Moon className="w-[15px] h-[15px]" /> : <Sun className="w-[15px] h-[15px]" />}
        </button>

        {/* Overflow menu */}
        <div className="relative hidden sm:block">
          <button
            id="btn-more-menu"
            type="button"
            onClick={() => {
              const next = !moreOpen;
              closeMenus();
              setMoreOpen(next);
            }}
            title="More options"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
          >
            <MoreHorizontal className="w-[15px] h-[15px]" />
          </button>
          {moreOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={closeMenus} />
              <div className="absolute right-0 mt-2 w-52 rounded-2xl hig-material-strong p-1.5 z-50">
                {uiMode === 'build' && (
                  <button
                    type="button"
                    onClick={() => {
                      toggleSidebarCollapsed();
                      closeMenus();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[12px] font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <PanelLeft className="w-3.5 h-3.5" />
                      {sidebarCollapsed ? 'Show Inspector' : 'Hide Inspector'}
                    </span>
                    <span className="text-[10px] text-[var(--text-subtle)] font-mono-keeb">⌘\</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCameraPreset('studio');
                    closeMenus();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[12px] font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Camera
                  </span>
                  <span className="text-[10px] text-[var(--text-subtle)] font-mono-keeb">1</span>
                </button>
                <button
                  id="btn-shortcuts"
                  type="button"
                  onClick={() => {
                    setShortcutsModalOpen(true);
                    closeMenus();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[12px] font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Keyboard className="w-3.5 h-3.5" />
                    Keyboard Shortcuts
                  </span>
                  <span className="text-[10px] text-[var(--text-subtle)] font-mono-keeb">?</span>
                </button>
                <button
                  id="btn-credits"
                  type="button"
                  onClick={() => {
                    setCreditsModalOpen(true);
                    closeMenus();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[12px] font-medium text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" />
                  Audio Credits
                </button>
              </div>
            </>
          )}
        </div>

        {/* Primary Apple Blue Share Pill */}
        <button
          id="btn-save-share"
          type="button"
          onClick={() => setSaveModalOpen(true)}
          className="ml-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] shadow-xs transition cursor-pointer"
        >
          <Share2 className="w-[13px] h-[13px]" />
          <span className="hidden sm:inline">Share</span>
        </button>
      </div>
    </header>
  );
}
