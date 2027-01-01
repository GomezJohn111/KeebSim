import { X } from 'lucide-react';
import { useKeyboardStore } from '../store/useKeyboardStore';

export function CreditsModal() {
  const open = useKeyboardStore((s) => s.creditsModalOpen);
  const setCreditsModalOpen = useKeyboardStore((s) => s.setCreditsModalOpen);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="glass-panel bg-[var(--surface-solid)] rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-[var(--text)]">Credits & Attribution</h2>
          <button
            type="button"
            onClick={() => setCreditsModalOpen(false)}
            className="p-1.5 rounded-full hover:bg-[var(--surface-muted)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-[12.5px] leading-relaxed text-[var(--text-muted)]">
          <p>
            <strong className="text-[var(--text)]">Base Switch Recordings (CC BY 4.0):</strong>{' '}
            Keyboard sounds from{' '}
            <a
              href="https://mechvibes.com"
              target="_blank"
              rel="noreferrer"
              className="underline text-[var(--text)]"
            >
              Mechvibes
            </a>{' '}
            — Copyright &copy; Hai Nguyen, licensed under Creative Commons Attribution 4.0
            International (CC BY 4.0).
          </p>
          <p>
            <strong className="text-[var(--text)]">3D Geometry & Acoustic Mods:</strong>{' '}
            All 3D cases, plates, foam layers, Tempest tape mod strips, switches, stabilizers,
            sculpted keycaps, artisans, and real-time Web Audio DSP modifications (lube, film,
            PE pop, case ping, stabilizer wire rattle, cavity convolution) are generated
            procedurally in the browser with zero external 3D asset dependencies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreditsModalOpen(false)}
          className="w-full py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-[12.5px] font-semibold cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
}
