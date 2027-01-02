import { ArrowLeft, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Redo2, Undo2 } from 'lucide-react';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { CameraPreset } from '../types/keyboard';
import { BuildPicker } from './BuildPicker';
import { FeedbackButton, FeedbackItems } from './Feedback';
import { openSection, SECTIONS, sectionOf } from './navigation';
import { Button, IconButton, Menu, MenuItem, MenuRule } from './ui';

const ANGLES: Array<{ id: CameraPreset; label: string; key: string }> = [
  { id: 'studio', label: 'Studio', key: '1' },
  { id: 'top', label: 'From above', key: '2' },
  { id: 'side', label: 'From the side', key: '3' },
  { id: 'closeup', label: 'Close-up', key: '4' },
  { id: 'bottom', label: 'Underneath', key: '5' },
];

function NavLink({ id, label, active, onClick }: { id: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      id={id}
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={`relative h-8 whitespace-nowrap rounded-lg px-2 lg:px-3 text-[13px] transition-colors ${active ? 'font-semibold text-ink' : 'text-muted hover:text-ink'}`}
    >
      {label}
      {active && <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-build shadow-[0_0_0_0.5px_rgb(128_128_128/0.5)]" />}
    </button>
  );
}

export function TopBar() {
  const canUndo = useKeyboardStore((s) => s.past.length > 0);
  const canRedo = useKeyboardStore((s) => s.future.length > 0);
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const activeTab = useKeyboardStore((s) => s.activeTab);
  const theme = useKeyboardStore((s) => s.theme);
  const exploded = useKeyboardStore((s) => s.exploded);
  const xray = useKeyboardStore((s) => s.xray);
  const hideKeycaps = useKeyboardStore((s) => s.hideKeycaps);
  const cameraPreset = useKeyboardStore((s) => s.cameraPreset);
  const sidebarCollapsed = useKeyboardStore((s) => s.sidebarCollapsed);
  const abSnapshot = useKeyboardStore((s) => s.abSnapshot);
  const store = useKeyboardStore.getState;
  const building = uiMode === 'build';
  const section = sectionOf(activeTab);

  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-14 bg-linear-to-b from-stage via-stage/85 to-transparent items-center justify-between gap-2 px-3 md:grid md:grid-cols-[1fr_auto_1fr] md:px-4">
      <div className="flex min-w-0 items-center gap-0.5 justify-self-start">
        <IconButton id="btn-back" label="Back to the introduction" onClick={() => store().openIntro('end')}>
          <ArrowLeft className="h-4 w-4" />
        </IconButton>
        {building && (
          <span className="hidden md:flex">
            <IconButton id="btn-panel" label={sidebarCollapsed ? 'Show the side panel' : 'Hide the side panel'} onClick={() => store().toggleSidebarCollapsed()}>
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </IconButton>
          </span>
        )}
        <BuildPicker />
      </div>

      <nav aria-label="Keyboard parts" className="hidden items-center md:flex">
        {SECTIONS.map((s) => (
          <NavLink key={s.id} id={`tab-${s.id}`} label={s.label} active={building && section.id === s.id} onClick={() => openSection(s.tabs[0])} />
        ))}
        <span className="mx-1.5 h-3.5 w-px bg-line lg:mx-2.5" />
        <NavLink id="mode-soundtest-btn" label="Sound test" active={!building} onClick={() => store().setUiMode('soundtest')} />
      </nav>

      <div className="flex items-center justify-self-end md:gap-0.5">
        <Button className="mr-1 md:hidden" onClick={() => store().setUiMode(building ? 'soundtest' : 'build')}>
          {building ? 'Sound test' : 'Build'}
        </Button>
        <span className="hidden lg:flex">
          <IconButton label="Undo" disabled={!canUndo} onClick={() => store().undo()}>
            <Undo2 className="h-4 w-4" />
          </IconButton>
          <IconButton label="Redo" disabled={!canRedo} onClick={() => store().redo()}>
            <Redo2 className="h-4 w-4" />
          </IconButton>
        </span>
        <Menu id="btn-view" label="View" align="right" width={208} button="View">
          {building && (
            <>
              <MenuItem id="btn-exploded" label="Exploded" shortcut="E" checked={exploded} onClick={() => store().toggleExploded()} />
              <MenuItem id="btn-hide-caps" label="Hide keycaps" shortcut="K" checked={hideKeycaps} onClick={() => store().toggleHideKeycaps()} />
              <MenuItem id="btn-xray" label="See-through case" shortcut="X" checked={xray} onClick={() => store().toggleXray()} />
              <MenuRule />
            </>
          )}
          {ANGLES.map((a) => (
            <MenuItem key={a.id} label={a.label} shortcut={building ? a.key : undefined} checked={cameraPreset === a.id} onClick={() => store().setCameraPreset(a.id)} />
          ))}
        </Menu>
        <Menu id="btn-more-menu" label="More" align="right" width={232} button={<MoreHorizontal className="h-4 w-4" />}>
          <div className="lg:hidden">
            <MenuItem label="Undo" onClick={() => store().undo()} />
            <MenuItem label="Redo" onClick={() => store().redo()} />
            <MenuRule />
          </div>
          <MenuItem id="btn-theme" label={theme === 'light' ? 'Dark room' : 'Light room'} onClick={() => store().toggleTheme()} />
          {building && <MenuItem label={sidebarCollapsed ? 'Show panel' : 'Hide panel'} shortcut="⌘\" onClick={() => store().toggleSidebarCollapsed()} />}
          <MenuItem
            id="btn-ab-compare"
            label={abSnapshot ? 'Compare sound' : 'Keep this sound to compare'}
            onClick={() => {
              if (!abSnapshot) store().captureAbSnapshot();
              store().setUiMode('soundtest');
            }}
          />
          <MenuRule />
          <div className="md:hidden">
            <FeedbackItems />
          </div>
          <MenuItem id="btn-shortcuts" label="Shortcuts" shortcut="?" onClick={() => store().setShortcutsModalOpen(true)} />
          <MenuItem id="btn-about" label="About KeebSim" onClick={() => store().openIntro()} />
          <MenuItem id="btn-credits" label="Credits" onClick={() => store().setCreditsModalOpen(true)} />
        </Menu>
        <FeedbackButton className="hidden md:block" />
        <Button id="btn-save-share" primary className="ml-1" onClick={() => store().setSaveModalOpen(true)}>
          Share
        </Button>
      </div>
    </header>
  );
}
