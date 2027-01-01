import { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { formatSpecSheetText } from '../utils/share';
import { renderSpecCardDataUrl } from '../utils/specCard';
import { getSwitchById } from '../data/catalog';
import { Button, IconButton, Modal } from './ui';

export function SaveShareModal() {
  const open = useKeyboardStore((s) => s.saveModalOpen);
  const config = useKeyboardStore((s) => s.config);
  const savedBuilds = useKeyboardStore((s) => s.savedBuilds);
  const setSaveModalOpen = useKeyboardStore((s) => s.setSaveModalOpen);
  const saveCurrentBuild = useKeyboardStore((s) => s.saveCurrentBuild);
  const loadSavedBuild = useKeyboardStore((s) => s.loadSavedBuild);
  const deleteSavedBuild = useKeyboardStore((s) => s.deleteSavedBuild);
  const getShareUrl = useKeyboardStore((s) => s.getShareUrl);

  const [buildName, setBuildName] = useState(config.name || 'Custom Build');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    if (open) setBuildName(config.name || 'Custom Build');
  }, [open, config.name]);

  const profile = useMemo(() => computeAcousticProfile(config), [config]);
  const specCardUrl = useMemo(
    () => (open ? renderSpecCardDataUrl({ ...config, name: buildName || config.name }) : ''),
    [open, config, buildName]
  );

  if (!open) return null;

  const handleCopyUrl = async () => {
    const url = getShareUrl();
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const handleCopySpec = async () => {
    const text = formatSpecSheetText(
      { ...config, name: buildName || config.name },
      profile.descriptor,
      profile.estimatedWeightG
    );
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 1800);
  };

  const handleDownloadPng = () => {
    if (!specCardUrl) return;
    const a = document.createElement('a');
    a.href = specCardUrl;
    a.download = `${(buildName || 'keebsim-build').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
  };

  return (
    <Modal title="Share this build" width={640} onClose={() => setSaveModalOpen(false)}>
      {specCardUrl && <img src={specCardUrl} alt={`Spec card for ${buildName || config.name}`} className="block h-auto w-full rounded-[10px] shadow-[0_0_0_1px_var(--line)]" />}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button primary onClick={handleCopyUrl}>
          {copiedUrl ? 'Link copied' : 'Copy link'}
        </Button>
        <Button onClick={handleDownloadPng}>Download image</Button>
        <Button onClick={handleCopySpec}>{copiedText ? 'Parts list copied' : 'Copy parts list'}</Button>
      </div>

      <form
        className="mt-7"
        onSubmit={(e) => {
          e.preventDefault();
          saveCurrentBuild(buildName);
        }}
      >
        <label htmlFor="build-name" className="text-[13px] font-semibold">
          Save it in this browser
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="build-name"
            type="text"
            value={buildName}
            onChange={(e) => setBuildName(e.target.value)}
            placeholder="Name this build"
            className="h-8 min-w-0 flex-1 rounded-lg bg-fill px-3 text-[13px] placeholder:text-subtle"
          />
          <button type="submit" className="h-8 rounded-lg bg-fill px-4 text-[13px] font-medium hover:bg-fill-strong">
            Save
          </button>
        </div>
      </form>

      {savedBuilds.length > 0 && (
        <ul className="mt-3 max-h-44 overflow-y-auto scroll-thin">
          {savedBuilds.map((b) => (
            <li key={b.id} className="flex items-center gap-2 border-t border-line first:border-t-0">
              <button
                type="button"
                onClick={() => {
                  loadSavedBuild(b.id);
                  setSaveModalOpen(false);
                }}
                className="min-w-0 flex-1 py-2 text-left"
              >
                <span className="block truncate text-[13px] font-medium">{b.name}</span>
                <span className="block truncate text-[12px] text-subtle">{getSwitchById(b.config.switch.id).name}</span>
              </button>
              <IconButton label={`Delete ${b.name}`} onClick={() => deleteSavedBuild(b.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
