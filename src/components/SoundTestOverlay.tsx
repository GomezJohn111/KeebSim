import { useEffect, useMemo, useState } from 'react';
import { GitCompare, Play, RotateCcw, Sparkles, Square, Volume2, VolumeX } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { soundEngine } from '../audio/soundEngine';
import { getSwitchById, PLATES } from '../data/catalog';
import { TYPING_PASSAGES } from '../data/passages';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { AutoPlayPattern } from '../types/keyboard';
import { keyStateBus } from '../utils/keyStateBus';
import { getConfigDiffSummary } from '../utils/share';
import { SpectrumBars } from './SpectrumBars';

const DEMO_PATTERNS: Array<{ id: AutoPlayPattern; label: string }> = [
  { id: 'cadence', label: 'Cadence' },
  { id: 'fast', label: 'Fast' },
  { id: 'stabs', label: 'Stabs' },
  { id: 'slow', label: 'Slow' },
];

export function SoundTestOverlay() {
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const currentConfig = useKeyboardStore((s) => s.config);
  const abSnapshot = useKeyboardStore((s) => s.abSnapshot);
  const abActiveSlot = useKeyboardStore((s) => s.abActiveSlot);
  const volume = useKeyboardStore((s) => s.volume);
  const muted = useKeyboardStore((s) => s.muted);
  const isAutoPlaying = useKeyboardStore((s) => s.isAutoPlaying);
  const autoPlayPattern = useKeyboardStore((s) => s.autoPlayPattern);

  const captureAbSnapshot = useKeyboardStore((s) => s.captureAbSnapshot);
  const setAbActiveSlot = useKeyboardStore((s) => s.setAbActiveSlot);
  const clearAbSnapshot = useKeyboardStore((s) => s.clearAbSnapshot);
  const setVolume = useKeyboardStore((s) => s.setVolume);
  const toggleMuted = useKeyboardStore((s) => s.toggleMuted);
  const setIsAutoPlaying = useKeyboardStore((s) => s.setIsAutoPlaying);
  const setAutoPlayPattern = useKeyboardStore((s) => s.setAutoPlayPattern);

  const [passageIdx, setPassageIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);

  const activeConfig = abActiveSlot === 'snapshot' && abSnapshot ? abSnapshot.config : currentConfig;
  const sw = getSwitchById(activeConfig.switch.id);
  const plateSpec = PLATES.find((p) => p.id === activeConfig.plate);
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
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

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

  const handleAutoPlay = (pattern = autoPlayPattern) => {
    if (isAutoPlaying && pattern === autoPlayPattern) {
      soundEngine.stopAutoPlay();
      keyStateBus.clearAll();
      setIsAutoPlaying(false);
      return;
    }
    setAutoPlayPattern(pattern);
    setIsAutoPlaying(true);
    soundEngine.startAutoPlay(
      () => useKeyboardStore.getState().getEffectiveConfig(),
      (code) => keyStateBus.press(code),
      (code) => keyStateBus.release(code),
      () => {
        keyStateBus.clearAll();
        setIsAutoPlaying(false);
      },
      pattern
    );
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-[72px] pb-5 px-4 sm:px-8">
      {/* Apple-Editorial Header */}
      <div className="flex flex-col items-center text-center">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[var(--text-subtle)]">
          Sound Test
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-[44px] tracking-[-0.03em] text-[var(--text)] mt-0.5 leading-tight">
          {sw.name}
        </h1>
        <p className="text-[12.5px] sm:text-[13.5px] text-[var(--text-muted)] mt-1">
          {profile.descriptor} · {activeConfig.layout.toUpperCase()} {activeConfig.case.material} · {plateSpec?.name ?? activeConfig.plate} · ~{(profile.estimatedWeightG / 1000).toFixed(2)} kg
        </p>

        {/* Controls row */}
        <div className="pointer-events-auto mt-3 flex flex-wrap items-center justify-center gap-2">
          <div className="inline-flex items-center p-0.5 rounded-full hig-material">
            <button
              id="st-autoplay-btn"
              type="button"
              onClick={() => handleAutoPlay(autoPlayPattern)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-[12px] font-semibold transition cursor-pointer"
            >
              {isAutoPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              {isAutoPlaying ? 'Stop' : 'Auto-Play'}
            </button>
            <div className="hidden sm:flex items-center gap-0.5 px-1">
              {DEMO_PATTERNS.map((pat) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => handleAutoPlay(pat.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                    autoPlayPattern === pat.id
                      ? 'bg-[var(--surface-muted)] text-[var(--text)]'
                      : 'text-[var(--text-subtle)] hover:text-[var(--text)]'
                  }`}
                >
                  {pat.label}
                </button>
              ))}
            </div>
          </div>

          {!abSnapshot ? (
            <button
              id="st-ab-save-btn"
              type="button"
              onClick={() => captureAbSnapshot()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full hig-material text-[12px] font-medium text-[var(--text)] hover:scale-[1.01] transition cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5 text-[var(--accent)]" />
              Save Snapshot A
            </button>
          ) : (
            <div className="inline-flex items-center p-0.5 rounded-full hig-material">
              <button
                type="button"
                onClick={() => setAbActiveSlot('snapshot')}
                className={`px-3 py-1 rounded-full text-[11.5px] font-semibold transition cursor-pointer max-w-[160px] truncate ${
                  abActiveSlot === 'snapshot'
                    ? 'bg-amber-500 text-white'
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
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                B: Current
              </button>
              <button
                type="button"
                onClick={clearAbSnapshot}
                title="Clear A/B snapshot"
                className="px-2 text-[var(--text-subtle)] hover:text-[var(--text)] text-[12px] cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          <div className="hig-material rounded-full px-3 py-1.5 flex items-center gap-2">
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
              className="hig-slider w-16"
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

      {/* Bottom Floating Glass Typing & Acoustics Card */}
      <div className="pointer-events-auto mx-auto w-full max-w-[780px] hig-material rounded-[26px] px-5 py-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--text-muted)]">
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
                    ? 'border-l-2 border-[var(--accent)] text-[var(--text)] pl-[1px]'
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

        {/* Signature Bars + Waveform */}
        <div className="pt-2.5 border-t hig-divider flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-5 gap-3 flex-1">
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
                <div className="flex items-center justify-between text-[10px] font-medium">
                  <span className="text-[var(--text-subtle)]">{label}</span>
                  <span className="font-mono-keeb text-[var(--text)]">{val}</span>
                </div>
                <div className="h-[5px] rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--text)] transition-all duration-300"
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:flex items-center border-l hig-divider pl-3.5">
            <SpectrumBars bars={16} height={26} mode="wave" className="text-[var(--accent)]" />
          </div>
        </div>

        {/* Acoustic Insight line */}
        {profile.insights.length > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] pt-0.5 truncate">
            <Sparkles className="w-3 h-3 text-[var(--accent)] shrink-0" />
            <span className="truncate">{profile.insights[0]}</span>
          </div>
        )}
      </div>
    </div>
  );
}
