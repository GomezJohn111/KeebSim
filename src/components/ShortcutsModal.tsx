import { X } from 'lucide-react';
import { useKeyboardStore } from '../store/useKeyboardStore';

const SHORTCUTS: Array<[string, string]> = [
  ['Tab', 'Cycle switches (Switches tab)'],
  ['E', 'Toggle Exploded View'],
  ['K', 'Hide / Show Keycaps'],
  ['X', 'Toggle X-Ray Case'],
  ['⌘Z / Ctrl+Z', 'Undo last build change'],
  ['⇧⌘Z / Ctrl+Y', 'Redo build change'],
  ['⌘\\ / Ctrl+\\', 'Show / Hide Inspector'],
  ['1 – 5', 'Switch camera angles'],
  ['?', 'Open Keyboard Shortcuts'],
  ['Esc', 'Close active sheet'],
];

export function ShortcutsModal() {
  const open = useKeyboardStore((s) => s.shortcutsModalOpen);
  const setShortcutsModalOpen = useKeyboardStore((s) => s.setShortcutsModalOpen);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/32 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && setShortcutsModalOpen(false)}
    >
      <div className="hig-material-strong rounded-[26px] w-full max-w-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-[19px] tracking-[-0.02em] text-[var(--text)]">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={() => setShortcutsModalOpen(false)}
            className="p-1.5 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)] text-[var(--text-muted)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="hig-group divide-y hig-divider overflow-hidden">
          {SHORTCUTS.map(([keys, desc]) => (
            <div key={keys} className="flex items-center justify-between px-3.5 py-2.5 text-[12px]">
              <span className="text-[var(--text-muted)]">{desc}</span>
              <kbd className="font-mono-keeb text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--surface-muted)] text-[var(--text)]">
                {keys}
              </kbd>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShortcutsModalOpen(false)}
          className="w-full py-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[13px] font-semibold transition cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
