import { ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowDown, Play } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { soundEngine } from '../audio/soundEngine';
import { CASE_MATERIALS, getSwitchById, KEYCAP_COLORWAYS, KEYCAP_MATERIALS, KEYCAP_PROFILES, PLATES, SWITCHES, WALNUT } from '../data/catalog';
import { LAYOUT_OPTIONS } from '../data/layouts';
import { BUILD_PRESETS } from '../data/presets';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { keyStateBus } from '../utils/keyStateBus';
import { SwitchId } from '../types/keyboard';
import { BuildArt } from './art/BuildArt';
import { CapTrioArt, CaseArt, FoamArt, PlateArt } from './art/PartArt';
import { SwitchArt } from './art/SwitchArt';
import { playTap } from './soundControls';
import { Button } from './ui';

/** From the top of a keyboard to the bottom, which is the order they stack in. */
function layers(switchId: SwitchId): Array<{ name: string; line: string; art: ReactNode }> {
  const colors = useKeyboardStore.getState().config.keycaps.colors;
  const plate = PLATES.find((p) => p.id === 'brass') ?? PLATES[0];
  return [
    { name: 'Keycaps', line: `${KEYCAP_PROFILES.length} shapes, ${KEYCAP_MATERIALS.length} materials and ${KEYCAP_COLORWAYS.length} colorways.`, art: <CapTrioArt colors={colors} size="100%" /> },
    { name: 'Switches', line: `${SWITCHES.length} of them, linear, tactile, clicky and silent.`, art: <SwitchArt spec={getSwitchById(switchId)} size="100%" /> },
    { name: 'Plate', line: `${PLATES.length} materials, from soft polycarbonate to stiff brass.`, art: <PlateArt material={plate.id} color={plate.color} opacity={plate.opacity} size="100%" /> },
    { name: 'Foam', line: 'Fill the case, pad the plate or add a PE sheet, and hear what each one does.', art: <FoamArt kind="poron" color="#2E323A" size="100%" /> },
    { name: 'Case', line: `${LAYOUT_OPTIONS.length} layouts in ${CASE_MATERIALS.length} materials, walnut among them.`, art: <CaseArt material="wood" color={WALNUT} size="100%" /> },
  ];
}

const SOUNDS = ['deep-wood-60', 'clacky-65', 'silent-tkl'].map((id) => {
  const preset = BUILD_PRESETS.find((p) => p.id === id)!;
  return { ...preset, sound: computeAcousticProfile(preset.config).descriptor };
});

function hear(id: string) {
  const preset = SOUNDS.find((s) => s.id === id)!;
  soundEngine.playQuickTest(
    'chord',
    preset.config,
    (code) => keyStateBus.press(code),
    (code) => keyStateBus.release(code)
  );
}

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * What the site is, read top to bottom. The last screen is a window onto the real keyboard behind
 * it: the board closes up as it comes into view, and reaching the end hands over to it.
 */
export function Intro() {
  const closeIntro = useKeyboardStore((s) => s.closeIntro);
  const switchId = useKeyboardStore((s) => s.config.switch.id);
  const scroller = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLElement>(null);
  const board = useRef<HTMLElement>(null);
  const handover = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Keyboard users can scroll straight away
    scroller.current?.focus({ preventScroll: true });
    for (const s of SOUNDS) soundEngine.preloadPack(getSwitchById(s.config.switch.id).baseSamplePack);
    return () => window.clearTimeout(handover.current);
  }, []);

  const onScroll = () => {
    const page = scroller.current;
    const last = board.current;
    if (!page || !last) return;
    const seen = (page.scrollTop + page.clientHeight - last.offsetTop) / last.offsetHeight;
    const apart = seen < 0.72;
    if (useKeyboardStore.getState().exploded !== apart) useKeyboardStore.setState({ exploded: apart });
    const atEnd = page.scrollTop + page.clientHeight >= page.scrollHeight - 4;
    window.clearTimeout(handover.current);
    if (atEnd) handover.current = window.setTimeout(closeIntro, calm() ? 200 : 1200);
  };

  const spec = getSwitchById(switchId);

  return (
    <div ref={scroller} tabIndex={-1} onScroll={onScroll} className="scroll-thin fixed inset-0 z-40 overflow-y-auto overflow-x-hidden outline-none">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between bg-linear-to-b from-stage via-stage/85 to-transparent px-4 md:px-8">
        <span className="text-[15px] font-semibold tracking-[-0.01em]">KeebSim</span>
        <Button id="btn-skip-intro" onClick={closeIntro}>
          Skip to the keyboard
        </Button>
      </header>

      <section className="-mt-14 flex min-h-full items-center bg-stage px-5 py-20 md:px-8">
        <div className="mx-auto grid w-full max-w-[1080px] items-center gap-10 md:grid-cols-[1.25fr_1fr]">
          <div>
            <h1 className="text-[40px] font-semibold leading-[1.04] tracking-[-0.035em] md:text-[54px] lg:text-[68px]">
              Build a keyboard.
              <br />
              Then hear it.
            </h1>
            <p className="mt-6 max-w-[44ch] text-[16px] leading-relaxed text-muted md:text-[18px]">
              KeebSim is a custom mechanical keyboard you put together in your browser. Pick each part, type on it, and listen to what changes.
            </p>
            <Button primary className="mt-8 h-10! px-4!" onClick={() => inside.current?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })}>
              See what's inside <ArrowDown className="h-3.5 w-3.5" />
            </Button>
          </div>
          <figure className="mx-auto w-full max-w-[320px] md:max-w-[520px]">
            <button
              type="button"
              aria-label={`Press the ${spec.name} switch and hear it`}
              aria-pressed={open}
              onClick={() => {
                setOpen((v) => !v);
                playTap('alpha');
              }}
              className="flex w-full justify-center rounded-2xl"
            >
              <SwitchArt spec={spec} size="100%" frame="stage" open={open} />
            </button>
            <figcaption className="text-center text-[13px] text-subtle">Press the switch to take it apart</figcaption>
          </figure>
        </div>
      </section>

      <section ref={inside} className="bg-stage px-5 py-24 md:px-8">
        <div className="mx-auto max-w-[760px]">
          <h2 className="text-center text-[30px] font-semibold leading-tight tracking-[-0.025em] md:text-[40px]">Every layer is yours to change</h2>
          <ul className="mt-12">
            {layers(switchId).map((l) => (
              <li key={l.name} className="grid grid-cols-[140px_1fr] items-center gap-5 md:grid-cols-[300px_1fr] md:gap-10">
                <span className="flex h-[120px] items-center justify-center md:h-[190px]">{l.art}</span>
                <span>
                  <span className="block text-[18px] font-semibold md:text-[22px]">{l.name}</span>
                  <span className="mt-1 block max-w-[34ch] text-[14px] text-muted md:text-[15px]">{l.line}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-stage px-5 py-24 md:px-8">
        <div className="mx-auto max-w-[1080px]">
          <h2 className="text-center text-[30px] font-semibold leading-tight tracking-[-0.025em] md:text-[40px]">Same keys, very different sound</h2>
          <p className="mx-auto mt-4 max-w-[54ch] text-center text-[15px] text-muted">
            The sound starts from recordings of real switches and is shaped by every part you pick. Play three builds and compare.
          </p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {SOUNDS.map((s) => (
              <button key={s.id} type="button" aria-label={`Play ${s.sound}: ${s.tagline}`} onClick={() => hear(s.id)} className="group rounded-2xl p-3 text-left transition-colors hover:bg-fill">
                <span className="block aspect-[19/12] w-full">
                  <BuildArt config={s.config} />
                </span>
                <span className="mt-3 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-ink text-on-ink group-hover:opacity-85">
                    <Play className="h-3.5 w-3.5 translate-x-px fill-current" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[17px] font-semibold leading-tight">{s.sound}</span>
                    <span className="block text-[12px] leading-tight text-subtle">{s.tagline}</span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section ref={board} className="relative h-[180%]">
        <div className="h-40 bg-linear-to-b from-stage to-transparent" />
        <div className="sticky top-0 -mt-40 flex h-[calc(100%/1.8)] flex-col items-center justify-between px-5 pb-10 pt-20 text-center">
          <div>
            <h2 className="text-[30px] font-semibold leading-tight tracking-[-0.025em] md:text-[44px]">And this is yours</h2>
            <p className="mt-2 text-[15px] text-muted"><span className="hidden md:inline">Press any key to hear it. </span>Keep scrolling to start building.</p>
          </div>
          <Button primary className="h-10! px-5!" onClick={closeIntro}>
            Start building
          </Button>
        </div>
      </section>
    </div>
  );
}
