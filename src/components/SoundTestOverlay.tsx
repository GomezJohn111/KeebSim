import { useEffect, useMemo, useState } from 'react';
import { GitCompare, Play, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { soundEngine } from '../audio/soundEngine';
import { getSwitchById } from '../data/catalog';
import { TYPING_PASSAGES } from '../data/passages';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { keyStateBus } from '../utils/keyStateBus';
import { getConfigDiffSummary } from '../utils/share';
import { SpectrumBars } from './SpectrumBars';

export function SoundTestOverlay() {
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const currentConfig = useKeyboardStore((s) => s.config);
  const abSnapshot = useKeyboardStore((s) => s.abSnapshot);
  const abActiveSlot = useKeyboardStore((s) => s.abActiveSlot);
  const volume = useKeyboardStore((s) => s.volume);
  const muted = useKeyboardStore((s) => s.muted);
  const isAutoPlaying = useKeyboardStore((s) => s.isAutoPlaying);

  const captureAbSnapshot = useKeyboardStore((s) => s.captureAbSnapshot);
  const setAbActiveSlot = useKeyboardStore((s) => s.setAbActiveSlot);
  const clearAbSnapshot = useKeyboardStore((s) => s.clearAbSnapshot);
  const setVolume = useKeyboardStore((s) => s.setVolume);
  const toggleMuted = useKeyboardStore((s) => s.toggleMuted);
  const setIsAutoPlaying = useKeyboardStore((s) => s.setIsAutoPlaying);

  const [passageIdx, setPassageIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);

  const activeConfig = abActiveSlot === 'snapshot' && abSnapshot ? abSnapshot.config : currentConfig;
  const sw = getSwitchById(activeConfig.switch.id);
  const profile = useMemo(() => computeAcousticProfile(activeConfig), [activeConfig]);
  const passage = TYPING_PASSAGES[passageIdx];

  const diffs = useMemo(() => {
    if (!abSnapshot) return [];
    return getConfigDiffSummary(abSnapshot.config, currentConfig);
  }, [abSnapshot, currentConfig]);

  useEffect(() => {
    setTyped('');
    setStartTime(null);
  }, [passageIdx, uiMode]);

  useEffect(() => {
    if (uiMode !== 'soundtest') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        setTyped((prev) => prev.slice(0, -1));
        return;
      }
      if (e.key.length === 1) {
        if (e.key === ' ') e.preventDefault();
        if (!startTime) setStartTime(performance.now());
        setTyped((prev) => (prev.length < passage.text.length ? prev + e.key : prev));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [uiMode, passage.text.length, startTime]);

  if (uiMode !== 'soundtest') return null;

  const correctChars = typed.split('').filter((ch, i) => ch === passage.text[i]).length;
  const accuracy = typed.length > 0 ? Math.round((correctChars / typed.length) * 100) : 100;
  const elapsedMin = startTime ? Math.max(0.02, (performance.now() - startTime) / 60000) : 0;
  const wpm = elapsedMin > 0 ? Math.round(correctChars / 5 / elapsedMin) : 0;

  const windowStart = Math.max(0, typed.length - 18);
  const windowEnd = Math.min(passage.text.length, windowStart + 58);
  const visibleSlice = passage.text.slice(windowStart, windowEnd);

  const handleAutoPlay = () => {
    if (isAutoPlaying) {
      soundEngine.stopAutoPlay();
      keyStateBus.clearAll();
      setIsAutoPlaying(false);
      return;
    }
    setIsAutoPlaying(true);
    soundEngine.startAutoPlay(
      () => useKeyboardStore.getState().getEffectiveConfig(),
      (code) => keyStateBus.press(code),
      (code) => keyStateBus.release(code),
      () => {
        keyStateBus.clearAll();
        setIsAutoPlaying(false);
      }
    );
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-20 pb-5 px-4 sm:px-8">
      {/* Typer's Guild Editorial Header */}
      <div className="flex flex-col items-center text-center">
        <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-subtle)]">
          Mechanical Keyboard Sound Test
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-[var(--text)] mt-1">
          {sw.name}
        </h1>
        <p className="text-[13px] sm:text-[14px] text-[var(--text-muted)] mt-1">
          {profile.descriptor} · {activeConfig.layout.toUpperCase()} {activeConfig.case.material} · {activeConfig.plate} plate · ~{profile.estimatedPeakHz} Hz
        </p>

        {/* Controls pill strip */}
        <div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            id="st-autoplay-btn"
            type="button"
            onClick={handleAutoPlay}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-[12px] font-semibold shadow-sm hover:opacity-90 transition cursor-pointer"
          >
            {isAutoPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            {isAutoPlaying ? 'Stop Demo' : 'Auto-Play Demo'}
          </button>

          {/* A/B Switcher */}
          {!abSnapshot ? (
            <button
              id="st-ab-save-btn"
              type="button"
              onClick={() => captureAbSnapshot()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-panel text-[12px] font-semibold text-[var(--text)] hover:border-[var(--border-strong)] transition cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5" />
              Save Snapshot A
            </button>
          ) : (
            <div className="inline-flex items-center p-0.5 rounded-full glass-panel">
              <button
                type="button"
                onClick={() => setAbActiveSlot('snapshot')}
                className={`px-3 py-1 rounded-full text-[11.5px] font-semibold transition cursor-pointer max-w-[160px] truncate ${
                  abActiveSlot === 'snapshot'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                A: {abSnapshot.label}
              </button>
              <button
                type="button"
                onClick={() => setAbActiveSlot('current')}
                className={`px-3 py-1 rounded-full text-[11.5px] font-semibold transition cursor-pointer ${
                  abActiveSlot === 'current'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                B: Current
              </button>
              <button
                type="button"
                onClick={clearAbSnapshot}
                title="Clear A/B snapshot"
                className="px-2 text-[var(--text-subtle)] hover:text-[var(--text)] text-[11px] cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {/* Volume */}
          <div className="glass-panel rounded-full px-3 py-1.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                toggleMuted();
                soundEngine.setMuted(!muted);
              }}
              className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setVolume(v);
                soundEngine.setVolume(v);
                if (muted && v > 0) {
                  toggleMuted();
                  soundEngine.setMuted(false);
                }
              }}
              className="keeb-slider w-16"
            />
          </div>
        </div>

        {abSnapshot && diffs.length > 0 && (
          <div className="mt-2 text-[11px] text-[var(--text-muted)] max-w-xl truncate">
            Diff: {diffs.slice(0, 3).join(' · ')}
            {diffs.length > 3 ? ` +${diffs.length - 3} more` : ''}
          </div>
        )}
      </div>

      {/* Bottom Minimalist Typing Prompt & Acoustic Signature */}
      <div className="pointer-events-auto mx-auto w-full max-w-[760px] glass-panel rounded-3xl px-5 py-4 shadow-xl space-y-3">
        {/* Typing text line */}
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <select
              value={passageIdx}
              onChange={(e) => setPassageIdx(Number(e.target.value))}
              className="bg-transparent font-semibold text-[var(--text)] outline-none cursor-pointer"
              aria-label="Select typing passage"
            >
              {TYPING_PASSAGES.map((p, i) => (
                <option key={p.id} value={i} className="bg-[var(--surface-solid)] text-[var(--text)]">
                  {p.title}
                </option>
              ))}
            </select>
            <span className="hidden sm:inline text-[var(--text-subtle)]">· {passage.source}</span>
          </div>

          <div className="flex items-center gap-3 font-mono-keeb text-[11.5px]">
            <span><strong className="text-[var(--text)]">{wpm}</strong> WPM</span>
            <span><strong className="text-[var(--text)]">{accuracy}%</strong> ACC</span>
            <button
              type="button"
              onClick={() => {
                setTyped('');
                setStartTime(null);
              }}
              title="Reset typing passage"
              className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="font-mono-keeb text-[16px] sm:text-[18px] tracking-tight overflow-hidden whitespace-pre py-1">
          {visibleSlice.split('').map((ch, idx) => {
            const absIdx = windowStart + idx;
            const isTyped = absIdx < typed.length;
            const isCurrent = absIdx === typed.length;
            const isCorrect = isTyped && typed[absIdx] === ch;
            return (
              <span
                key={absIdx}
                className={
                  isCurrent
                    ? 'border-l-2 border-[var(--text)] text-[var(--text)] pl-[1px]'
                    : isTyped
                      ? isCorrect
                        ? 'text-[var(--text)]'
                        : 'text-rose-500 underline'
                      : 'text-[var(--text-subtle)]'
                }
              >
                {ch}
              </span>
            );
          })}
        </div>

        {/* Acoustic Signature Meters + Live Spectrum */}
        <div className="pt-2 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-5 gap-2.5 flex-1">
            {(
              [
                ['Thock', profile.scores.thock],
                ['Clack', profile.scores.clack],
                ['Creamy', profile.scores.creamy],
                ['Poppy', profile.scores.poppy],
                ['Quiet', profile.scores.quiet],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-semibold">
                  <span className="text-[var(--text-muted)]">{label}</span>
                  <span className="font-mono-keeb text-[var(--text)]">{val}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--text)] transition-all duration-300"
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:flex items-center border-l border-[var(--border)] pl-3">
            <SpectrumBars bars={14} height={24} className="text-[var(--text)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
