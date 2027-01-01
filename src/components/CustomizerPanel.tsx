import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Play } from 'lucide-react';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { openSection, SECTIONS, sectionOf } from './navigation';
import { KeycapsPanel } from './panels/KeycapsPanel';
import { CasePanel, DeskPanel, InsidePanel, LayoutPanel } from './panels/partPanels';
import { SwitchesPanel } from './panels/SwitchesPanel';
import { playTap } from './soundControls';
import { IconButton } from './ui';

const PANELS: Record<string, () => JSX.Element> = {
  layout: LayoutPanel,
  case: CasePanel,
  switches: SwitchesPanel,
  keycaps: KeycapsPanel,
  inside: InsidePanel,
  'rgb-desk': DeskPanel,
};

function PanelBody({ id, className }: { id: string; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const Panel = PANELS[id];
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [id]);
  return (
    <div ref={ref} className={`scroll-thin space-y-7 overflow-y-auto overflow-x-hidden px-5 ${className}`}>
      <Panel />
    </div>
  );
}

export function CustomizerPanel() {
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const section = useKeyboardStore((s) => sectionOf(s.activeTab));
  const collapsed = useKeyboardStore((s) => s.sidebarCollapsed);
  const sheetOpen = useKeyboardStore((s) => s.mobileDrawerOpen);
  const setSheetOpen = useKeyboardStore((s) => s.setMobileDrawerOpen);

  if (uiMode === 'soundtest') return null;

  return (
    <>
      {!collapsed && (
        <aside aria-label={section.label} className="panel fixed left-4 top-14 z-20 hidden w-[328px] overflow-hidden md:block">
          <PanelBody id={section.id} className="max-h-[calc(100vh-72px)] py-5" />
        </aside>
      )}

      <div className={`panel fixed inset-x-2 bottom-2 z-20 flex flex-col overflow-hidden transition-[height] duration-300 md:hidden ${sheetOpen ? 'h-[56vh]' : 'h-[52px]'}`}>
        <div className="flex h-[52px] shrink-0 items-center gap-1 pl-2 pr-2">
          <nav aria-label="Keyboard parts" className="flex flex-1 overflow-x-auto [scrollbar-width:none]">
            {SECTIONS.map((s) => {
              const active = s.id === section.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    openSection(s.tabs[0]);
                    setSheetOpen(true);
                  }}
                  className={`h-10 whitespace-nowrap px-2.5 text-[14px] ${active ? 'font-semibold' : 'text-muted'}`}
                >
                  {s.label}
                </button>
              );
            })}
          </nav>
          <IconButton label="Hear it" onClick={() => playTap('chord')}>
            <Play className="h-4 w-4 fill-current" />
          </IconButton>
          <IconButton label={sheetOpen ? 'Close panel' : 'Open panel'} onClick={() => setSheetOpen(!sheetOpen)}>
            {sheetOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </IconButton>
        </div>
        {sheetOpen && <PanelBody id={section.id} className="min-h-0 flex-1 border-t border-line py-4" />}
      </div>
    </>
  );
}
