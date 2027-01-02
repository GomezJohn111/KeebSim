import { useKeyboardStore } from '../store/useKeyboardStore';
import { Modal } from './ui';

export function CreditsModal() {
  const open = useKeyboardStore((s) => s.creditsModalOpen);
  const setOpen = useKeyboardStore((s) => s.setCreditsModalOpen);
  if (!open) return null;
  const link = 'text-ink underline underline-offset-2';
  return (
    <Modal title="Credits" width={440} onClose={() => setOpen(false)}>
      <div className="space-y-3 text-[13px] leading-relaxed text-muted">
        <p>
          Most switch recordings come from{' '}
          <a href="https://mechvibes.com" target="_blank" rel="noreferrer" className={link}>
            Mechvibes
          </a>
          , © Hai Nguyen, used under{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className={link}>
            CC BY 4.0
          </a>
          . They were trimmed, leveled and packed for KeebSim.
        </p>
        <p>
          Cherry MX Clear and Silent, Gateron Red, Black, Blue and Baby Kangaroo, and Kailh Box Jade are cut from public-domain (CC0) recordings on{' '}
          <a href="https://freesound.org" target="_blank" rel="noreferrer" className={link}>
            Freesound
          </a>{' '}
          by humi74, bonesawmgraw, IRF1010N, el_boss, forfii and redpanda69.
        </p>
        <p>The sound of the case, plate and foam is calculated from your build and layered over those recordings as you type.</p>
        <p>The 3D parts and illustrations are drawn in code. Type is Instrument Sans and National Park, both under the SIL Open Font License.</p>
      </div>
    </Modal>
  );
}
