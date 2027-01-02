import { useEffect, useMemo, useState } from 'react';
import { Keyboard, Play, RotateCcw, Square, X } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { CASE_MATERIALS, getSwitchById, PLATES } from '../data/catalog';
import { TYPING_PASSAGES } from '../data/passages';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { AutoPlayPattern } from '../types/keyboard';
import { getConfigDiffSummary } from '../utils/share';
import { startPlaying, stopPlaying, VolumeControl } from './soundControls';
import { SpectrumBars } from './SpectrumBars';
import { Button, IconButton, Segmented, Select } from './ui';

const PATTERNS: Array<{ id: AutoPlayPattern; label: string }> = [
  { id: 'cadence', label: 'Typing' },
  { id: 'fast', label: 'Fast' },
  { id: 'slow', label: 'Slow' },
  { id: 'stabs', label: 'Big keys' },
];

const TRAITS = ['thock', 'clack', 'creamy', 'poppy', 'quiet'] as const;

function SoundTest() {
  const current = useKeyboardStore((s) => s.config);
  const snapshot = useKeyboardStore((s) => s.abSnapshot);
  const slot = useKeyboardStore((s) => s.abActiveSlot);
  const isAutoPlaying = useKeyboardStore((s) => s.isAutoPlaying);
  const pattern = useKeyboardStore((s) => s.autoPlayPattern);
  const hidden = useKeyboardStore((s) => s.typingHidden);
  const setHidden = useKeyboardStore((s) => s.setTypingHidden);
  const { captureAbSnapshot, setAbActiveSlot, clearAbSnapshot } = useKeyboardStore.getState();

  const [passageIdx, setPassageIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);

  const config = slot === 'snapshot' && snapshot ? snapshot.config : current;
  const profile = useMemo(() => computeAcousticProfile(config), [config]);
  const passage = TYPING_PASSAGES[passageIdx];
  const diffs = useMemo(() => (snapshot ? getConfigDiffSummary(snapshot.config, current) : []), [snapshot, current]);
  const plate = PLATES.find((p) => p.id === config.plate)?.name ?? config.plate;
  const material = CASE_MATERIALS.find((m) => m.id === config.case.material)?.name ?? config.case.material;

  const restart = () => {
    setTyped('');
    setStartTime(null);
  };
  useEffect(restart, [passageIdx]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const s = useKeyboardStore.getState();
      if (s.typingHidden) return;
      if (s.saveModalOpen || s.creditsModalOpen || s.shortcutsModalOpen) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        setTyped((prev) => prev.slice(0, -1));
      } else if (e.key.length === 1) {
        if (e.key === ' ' || e.key === "'" || e.key === '/') e.preventDefault();
        setStartTime((t) => t ?? performance.now());
        setTyped((prev) => (prev.length < passage.text.length ? prev + e.key : prev));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [passage.text.length]);

  const correct = typed.split('').filter((ch, i) => ch === passage.text[i]).length;
  const accuracy = typed.length > 0 ? Math.round((correct / typed.length) * 100) : 100;
  const minutes = startTime ? Math.max(0.02, (performance.now() - startTime) / 60000) : 0;
  const wpm = minutes > 0 ? Math.round(correct / 5 / minutes) : 0;
  const from = Math.max(0, typed.length - 16);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-2 pb-2 pt-16 md:px-6 md:pb-6 md:pt-20">
      <div className="text-center">
        <h1 className="text-[28px] font-semibold leading-none tracking-[-0.025em] md:text-[44px]">{profile.descriptor}</h1>
        <p className="mx-auto mt-3 max-w-md text-[14px] text-muted">
          {getSwitchById(config.switch.id).name} on a {plate.replace(/ \(.*\)/, '').replace('Sandblasted ', '').toLowerCase().replace(/^(pom|fr4)/, (m) => m.toUpperCase())} plate, in{' '}
          {material === 'ABS' ? 'an ABS' : /^[aeiou]/i.test(material) ? `an ${material.toLowerCase()}` : `a ${material.toLowerCase()}`} case
        </p>
      </div>

      {hidden ? (
        <div className="panel pointer-events-auto mx-auto flex items-center gap-1 p-2">
          <Button id="st-autoplay-btn" primary className="w-[84px]" onClick={() => (isAutoPlaying ? stopPlaying() : startPlaying(pattern))}>
            {isAutoPlaying ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
            {isAutoPlaying ? 'Stop' : 'Play'}
          </Button>
          <Button id="st-show-typing" onClick={() => setHidden(false)}>
            <Keyboard className="h-3.5 w-3.5" /> Show typing area
          </Button>
          <VolumeControl />
        </div>
      ) : (
      <div className="panel pointer-events-auto mx-auto w-full max-w-[820px] p-4 md:p-5">
        <div className="flex items-baseline justify-between gap-3 text-[13px] text-muted">
          <Select
            label="Passage to type"
            width={260}
            className="-ml-2"
            options={TYPING_PASSAGES.map((p, i) => ({ id: i, label: p.title }))}
            value={passageIdx}
            onChange={setPassageIdx}
          />
          <div className="flex items-center gap-4 tabular-nums">
            <span>{wpm} wpm</span>
            <span>{accuracy}% accurate</span>
            <IconButton label="Start the passage again" onClick={restart} className="-my-2 -mr-2">
              <RotateCcw className="h-3.5 w-3.5" />
            </IconButton>
            <Button id="st-hide-typing" className="-my-2" onClick={() => setHidden(true)}>
              Hide
            </Button>
          </div>
        </div>

        <p className="mt-2 overflow-hidden whitespace-pre text-[20px] leading-snug tracking-[-0.005em] [mask-image:linear-gradient(90deg,#000_82%,transparent)] md:text-[24px]" aria-label={passage.text}>
          {passage.text
            .slice(from, from + 90)
            .split('')
            .map((ch, i) => {
              const at = from + i;
              const done = at < typed.length;
              const wrong = done && typed[at] !== ch;
              return (
                <span
                  key={at}
                  className={at === typed.length ? 'shadow-[-2px_0_0_var(--text)]' : wrong ? 'text-[#c23b2e] underline decoration-2 underline-offset-4' : done ? 'text-ink' : 'text-subtle'}
                >
                  {ch}
                </span>
              );
            })}
        </p>

        <dl className="mt-5 hidden grid-cols-5 gap-5 sm:grid">
          {TRAITS.map((t) => (
            <div key={t}>
              <div className="flex justify-between text-[12px]">
                <dt className="capitalize text-muted">{t}</dt>
                <dd className="tabular-nums">{profile.scores[t]}</dd>
              </div>
              <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-fill-strong">
                <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${profile.scores[t]}%` }} />
              </div>
            </div>
          ))}
        </dl>

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button id="st-autoplay-btn" primary className="w-[84px]" onClick={() => (isAutoPlaying ? stopPlaying() : startPlaying(pattern))}>
            {isAutoPlaying ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
            {isAutoPlaying ? 'Stop' : 'Play'}
          </Button>
          <div className="w-[260px]">
            <Segmented label="What to play" options={PATTERNS} value={pattern} onChange={startPlaying} />
          </div>
          <SpectrumBars bars={14} height={20} className="hidden lg:block" />
          <div className="flex items-center gap-1 sm:ml-auto">
            {snapshot ? (
              <>
                <div className="w-[170px]" title={diffs.join(', ') || 'The two builds are the same'}>
                  <Segmented
                    label="Compare"
                    options={[
                      { id: 'snapshot', label: 'Kept' },
                      { id: 'current', label: 'Current' },
                    ]}
                    value={slot}
                    onChange={setAbActiveSlot}
                  />
                </div>
                <IconButton label="Stop comparing" onClick={clearAbSnapshot}>
                  <X className="h-3.5 w-3.5" />
                </IconButton>
              </>
            ) : (
              <Button id="st-ab-save-btn" onClick={() => captureAbSnapshot()}>
                Keep to compare
              </Button>
            )}
            <VolumeControl />
          </div>
        </div>
        {snapshot && (
          <p className="mt-3 truncate text-[12px] text-muted">
            {diffs.length ? `Changed since: ${diffs.join(', ')}` : 'Sound kept. Change a part, then come back here to hear the two side by side.'}
          </p>
        )}
      </div>
      )}
    </div>
  );
}

export function SoundTestOverlay() {
  const open = useKeyboardStore((s) => s.uiMode === 'soundtest');
  return open ? <SoundTest /> : null;
}
