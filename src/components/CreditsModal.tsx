import { X } from 'lucide-react';
import { useKeyboardStore } from '../store/useKeyboardStore';

export function CreditsModal() {
  const open = useKeyboardStore((s) => s.creditsModalOpen);
  const setCreditsModalOpen = useKeyboardStore((s) => s.setCreditsModalOpen);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/32 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && setCreditsModalOpen(false)}
    >
      <div className="hig-material-strong rounded-[26px] w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-[19px] tracking-[-0.02em] text-[var(--text)]">
            Audio & Credits
          </h2>
          <button
            type="button"
            onClick={() => setCreditsModalOpen(false)}
            className="p-1.5 rounded-full bg-[var(--surface-muted)] hover:bg-[var(--surface-hover)] text-[var(--text-muted)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="hig-group p-4 space-y-3 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
          <p>
            <strong className="text-[var(--text)]">Base Switch Recordings (CC BY 4.0):</strong>{' '}
            Keyboard sounds from{' '}
            <a
              href="https://mechvibes.com"
              target="_blank"
              rel="noreferrer"
              className="underline text-[var(--accent)]"
            >
              Mechvibes
            </a>{' '}
            — Copyright &copy; Hai Nguyen, licensed under Creative Commons Attribution 4.0
            International (CC BY 4.0).
          </p>
          <p>
            <strong className="text-[var(--text)]">Procedural 3D & Acoustic Engine:</strong>{' '}
            All 3D cases, acrylic stacks, foams, Tempest tape layers, tapered switch housings,
            MX cross stems, stabilizers, sculpted keycaps, convex spacebars, artisans, and
            real-time Web Audio DSP mods are generated procedurally in-browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreditsModalOpen(false)}
          className="w-full py-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[13px] font-semibold transition cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
