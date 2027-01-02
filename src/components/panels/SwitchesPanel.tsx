import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { getSwitchById, SWITCHES } from '../../data/catalog';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { FormFactor, SwitchType } from '../../types/keyboard';
import { keyStateBus } from '../../utils/keyStateBus';
import { ForceCurve } from '../art/ForceCurve';
import { SwitchArt } from '../art/SwitchArt';
import { playTap } from '../soundControls';
import { Section, Segmented, Tile, TileGrid, Toggle } from '../ui';

const KINDS: Array<{ id: 'All' | SwitchType; label: string }> = [
  { id: 'All', label: 'All' },
  { id: 'Linear', label: 'Linear' },
  { id: 'Tactile', label: 'Tactile' },
  { id: 'Clicky', label: 'Clicky' },
  { id: 'Silent', label: 'Silent' },
];

const FORMS: Array<{ id: FormFactor; label: string }> = [
  { id: 'standard', label: 'Full height' },
  { id: 'low-profile', label: 'Low profile' },
];

/** True while any key is down, so the drawing can move with the keyboard. */
function useAnyKeyDown() {
  const [down, setDown] = useState(false);
  useEffect(() => keyStateBus.subscribe(() => setDown(keyStateBus.pressed.size > 0)), []);
  return down;
}

function Hero() {
  const { id, lubed, filmed } = useKeyboardStore((s) => s.config.switch);
  const setSwitchMod = useKeyboardStore((s) => s.setSwitchMod);
  const [open, setOpen] = useState(false);
  const down = useAnyKeyDown();
  const spec = getSwitchById(id);
  return (
    <section>
      <div className="relative -mx-2">
        <button
          type="button"
          aria-label={`Press the ${spec.name} switch`}
          title="Press it"
          onClick={() => playTap('alpha')}
          className="flex w-full justify-center rounded-xl bg-fill"
        >
          <SwitchArt spec={spec} size={264} frame="stage" open={open} pressed={down} filmed={filmed} />
        </button>
        <button
          type="button"
          aria-pressed={open}
          onClick={() => setOpen(!open)}
          className="absolute bottom-2 right-2 rounded-lg px-2 py-1 text-[12px] text-muted hover:bg-fill hover:text-ink"
        >
          {open ? 'Close it up' : 'Take it apart'}
        </button>
      </div>

      <h2 className="mt-4 text-[20px] font-semibold leading-tight tracking-[-0.015em]">{spec.name}</h2>
      <p className="mt-1 text-[13px] text-muted">{spec.description}</p>
      <dl className="mt-4 grid grid-cols-3 text-[13px]">
        {[
          ['Feel', spec.type],
          ['Actuates', `${spec.actuationG} g`],
          ['Bottoms out', `${spec.bottomOutG} g`],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[12px] text-subtle">{k}</dt>
            <dd className="font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2">
        <ForceCurve spec={spec} />
      </div>
      <div className="mt-3">
        <Toggle label="Lubed by hand" detail="Smoother, slightly deeper" checked={lubed} onChange={(v) => setSwitchMod({ lubed: v })} />
        <Toggle label="Housing films" detail="Tighter fit, cleaner sound" checked={filmed} onChange={(v) => setSwitchMod({ filmed: v })} />
      </div>
    </section>
  );
}

export function SwitchesPanel() {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'All' | SwitchType>('All');
  const [maker, setMaker] = useState('');
  const selectedId = useKeyboardStore((s) => s.config.switch.id);
  const formFactor = useKeyboardStore((s) => s.config.formFactor);
  const makers = useMemo(() => [...new Set(SWITCHES.filter((s) => s.formFactor === formFactor).map((s) => s.brand))].sort((a, b) => a.localeCompare(b)), [formFactor]);
  const setSwitchId = useKeyboardStore((s) => s.setSwitchId);
  const setFormFactor = useKeyboardStore((s) => s.setFormFactor);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SWITCHES.filter(
      (s) =>
        s.formFactor === formFactor &&
        (kind === 'All' || s.type === kind) &&
        (!maker || s.brand === maker) &&
        (!q || `${s.name} ${s.brand} ${s.soundTag} ${s.materials}`.toLowerCase().includes(q))
    );
  }, [formFactor, kind, maker, query]);

  // [ and ] step through whatever the list is showing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== '[' && e.key !== ']') || e.metaKey || e.ctrlKey || shown.length === 0) return;
      if (document.activeElement?.tagName === 'INPUT') return;
      const at = shown.findIndex((s) => s.id === selectedId);
      const step = e.key === ']' ? 1 : at < 0 ? 0 : -1;
      setSwitchId(shown[(at + step + shown.length) % shown.length].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shown, selectedId, setSwitchId]);

  return (
    <>
      <Hero />
      <section className="space-y-3">
        <Segmented
          label="Switch height"
          options={FORMS}
          value={formFactor}
          onChange={(f) => {
            setFormFactor(f);
            setKind('All');
            setQuery('');
            setMaker('');
          }}
        />
        <div className="flex items-center gap-2 border-b border-line pb-2 focus-within:border-ink">
          <Search className="h-3.5 w-3.5 text-subtle" />
          <input
            type="search"
            aria-label="Search switches"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search switches"
            className="w-full min-w-0 bg-transparent text-[13px] outline-none placeholder:text-subtle"
          />
          <select
            aria-label="Switch maker"
            value={maker}
            onChange={(e) => setMaker(e.target.value)}
            className="max-w-[40%] shrink-0 cursor-pointer bg-transparent text-right text-[12px] text-muted outline-none hover:text-ink"
          >
            <option value="">All makers</option>
            {makers.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div role="group" aria-label="Switch feel" className="flex justify-between">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => setKind(k.id)}
              className={`py-1 text-[13px] ${kind === k.id ? 'font-semibold' : 'text-subtle hover:text-ink'}`}
            >
              {k.label}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted">
            Nothing matches.{' '}
            <button
              type="button"
              className="font-semibold text-ink underline underline-offset-2"
              onClick={() => {
                setQuery('');
                setKind('All');
                setMaker('');
              }}
            >
              Show all switches
            </button>
          </p>
        ) : (
          <TileGrid>
            {shown.map((sw) => (
              <Tile key={sw.id} label={sw.shortName} selected={sw.id === selectedId} onClick={() => setSwitchId(sw.id)}>
                {/* Long list: leave drawings that are scrolled out of view unpainted */}
                <span className="block [contain-intrinsic-size:auto_68px] [content-visibility:auto]">
                  <SwitchArt spec={sw} size={68} />
                </span>
              </Tile>
            ))}
          </TileGrid>
        )}
      </section>
    </>
  );
}

export function FormFactorSection() {
  const formFactor = useKeyboardStore((s) => s.config.formFactor);
  const setFormFactor = useKeyboardStore((s) => s.setFormFactor);
  return (
    <Section title="Height" note={formFactor === 'low-profile' ? 'Slim case, short-travel switches and flat keycaps' : 'Full-size case, switches and keycaps'}>
      <Segmented label="Keyboard height" options={FORMS} value={formFactor} onChange={setFormFactor} />
    </Section>
  );
}
