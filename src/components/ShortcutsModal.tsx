import { useKeyboardStore } from '../store/useKeyboardStore';
import { Modal } from './ui';

const SHORTCUTS: Array<[string, string[]]> = [
  ['Previous or next switch', ['[', ']']],
  ['Exploded view', ['E']],
  ['Hide keycaps', ['K']],
  ['See-through case', ['X']],
  ['Camera angles', ['1', '–', '5']],
  ['Undo', ['⌘', 'Z']],
  ['Redo', ['⇧', '⌘', 'Z']],
  ['Hide panel', ['⌘', '\\']],
];

export function ShortcutsModal() {
  const open = useKeyboardStore((s) => s.shortcutsModalOpen);
  const setOpen = useKeyboardStore((s) => s.setShortcutsModalOpen);
  if (!open) return null;
  return (
    <Modal title="Shortcuts" width={380} onClose={() => setOpen(false)}>
      <dl className="space-y-2.5">
        {SHORTCUTS.map(([label, keys]) => (
          <div key={label} className="flex items-center justify-between text-[13px]">
            <dt className="text-muted">{label}</dt>
            <dd className="flex items-center gap-1">
              {keys.map((k) =>
                k === '–' ? (
                  <span key={k}>to</span>
                ) : (
                  <kbd key={k} className="flex h-6 min-w-6 items-center justify-center rounded-md bg-solid px-1.5 font-sans text-[12px] shadow-[0_0_0_1px_var(--line),0_1.5px_0_1px_var(--line)]">
                    {k}
                  </kbd>
                )
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-[12px] text-subtle">On Windows and Linux, use Ctrl in place of ⌘. Every other key just plays.</p>
    </Modal>
  );
}
