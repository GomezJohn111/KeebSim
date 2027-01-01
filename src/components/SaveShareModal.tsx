import { useMemo, useState } from 'react';
import { Check, Copy, Download, Link2, Trash2, X } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { formatSpecSheetText } from '../utils/share';
import { renderSpecCardDataUrl } from '../utils/specCard';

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
    const text = formatSpecSheetText({ ...config, name: buildName || config.name }, profile.descriptor);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="glass-panel bg-[var(--surface-solid)] rounded-3xl shadow-2xl w-full max-w-2xl max-h-[88vh] overflow-y-auto keeb-scroll p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-xl text-[var(--text)]">Save & Share Build</h2>
            <p className="text-[12.5px] text-[var(--text-muted)]">
              Stored locally in your browser. Zero accounts required.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSaveModalOpen(false)}
            className="p-1.5 rounded-full hover:bg-[var(--surface-muted)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Spec Card Preview */}
        {specCardUrl && (
          <div className="rounded-2xl overflow-hidden border border-[var(--border)] bg-[#F5F5F7]">
            <img src={specCardUrl} alt="KeebSim Build Spec Card preview" className="w-full h-auto block" />
          </div>
        )}

        {/* Quick Export Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-[12.5px] font-semibold hover:opacity-90 transition cursor-pointer"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
            {copiedUrl ? 'Link Copied!' : 'Copy Share Link'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] text-[var(--text)] text-[12.5px] font-semibold hover:bg-[var(--surface-muted)] transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PNG Card
          </button>
          <button
            type="button"
            onClick={handleCopySpec}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] text-[var(--text)] text-[12.5px] font-semibold hover:bg-[var(--surface-muted)] transition cursor-pointer"
          >
            {copiedText ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedText ? 'Copied Text!' : 'Copy Spec Text'}
          </button>
        </div>

        {/* Save to browser */}
        <div className="pt-2 border-t border-[var(--border)] space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            Save to Browser Library
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              placeholder="e.g., Late-Night Creamy 75%"
              className="flex-1 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] text-[13px] text-[var(--text)] outline-none focus:border-[var(--text)]"
            />
            <button
              type="button"
              onClick={() => saveCurrentBuild(buildName)}
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-[12.5px] font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>

        {savedBuilds.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
              Saved Builds ({savedBuilds.length})
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto keeb-scroll">
              {savedBuilds.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50"
                >
                  <button
                    type="button"
                    onClick={() => {
                      loadSavedBuild(b.id);
                      setSaveModalOpen(false);
                    }}
                    className="flex-1 text-left cursor-pointer min-w-0"
                  >
                    <div className="text-[12.5px] font-semibold text-[var(--text)] truncate">{b.name}</div>
                    <div className="text-[10.5px] text-[var(--text-muted)]">
                      {b.config.layout.toUpperCase()} · {b.config.case.material} · {b.config.plate} · {b.config.switch.id}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSavedBuild(b.id)}
                    className="p-1.5 text-[var(--text-subtle)] hover:text-rose-500 cursor-pointer"
                    aria-label={`Delete ${b.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
