import { ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowDown, Play } from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { soundEngine } from '../audio/soundEngine';
import { CASE_FOAMS, CASE_MATERIALS, getSwitchById, KEYCAP_COLORWAYS, KEYCAP_MATERIALS, KEYCAP_PROFILES, PLATES, SWITCHES, WALNUT } from '../data/catalog';
import { getLayoutGeometry, LAYOUT_OPTIONS } from '../data/layouts';
import { BUILD_PRESETS } from '../data/presets';
import { layerNames } from '../scene/layerNames';
import { computeLayerOffsets } from '../scene/layerOffsets';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { KeyboardConfig, SwitchId } from '../types/keyboard';
import { BuildArt } from './art/BuildArt';
import { CapTrioArt, CaseArt, FoamArt, PlateArt } from './art/PartArt';
import { SwitchArt } from './art/SwitchArt';
import { FeedbackButton } from './Feedback';
import { playTap } from './soundControls';
import { Button } from './ui';

/** Switches the drawing on page two steps through: ones that sound clearly unlike each other. */
const SWITCH_CYCLE: SwitchId[] = ['alpaca', 'gateron-red', 'box-jade', 'mx-clear', 'baby-kangaroo'];

/** The entry after `id`, going round. Starts from the beginning when `id` isn't in the list. */
const after = <T,>(list: readonly T[], id: T, step = 1) => list[(list.indexOf(id) + step) % list.length];

interface Part {
  name: string;
  line: string;
  now: string;
  art: ReactNode;
  /** Width of the drawing within its frame, so the parts read as the same size. */
  width: string;
  change: () => void;
}

/** From the top of a keyboard to the bottom, which is the order they stack in. */
function parts(config: KeyboardConfig, tapped: string | null): Part[] {
  const store = useKeyboardStore.getState;
  const sw = getSwitchById(config.switch.id);
  const plate = PLATES.find((p) => p.id === config.plate) ?? PLATES[0];
  const foam = CASE_FOAMS.find((f) => f.id === config.mods.caseFoam) ?? CASE_FOAMS[0];
  const body = CASE_MATERIALS.find((m) => m.id === config.case.material) ?? CASE_MATERIALS[0];
  const colorway = KEYCAP_COLORWAYS.find((c) => c.id === config.keycaps.colorwayId);
  return [
    {
      name: 'Keycaps',
      line: `${KEYCAP_PROFILES.length} shapes, ${KEYCAP_MATERIALS.length} materials and ${KEYCAP_COLORWAYS.length} colorways.`,
      now: colorway?.name ?? 'Your own colors',
      width: '82%',
      art: <CapTrioArt colors={config.keycaps.colors} size="100%" />,
      change: () => store().setColorway(after(KEYCAP_COLORWAYS.map((c) => c.id), config.keycaps.colorwayId, 7)),
    },
    {
      name: 'Switches',
      line: `${SWITCHES.length} of them, linear, tactile, clicky and silent.`,
      now: sw.name,
      width: '70%',
      art: (
        <span className="block motion-safe:animate-float">
          <SwitchArt spec={sw} size="100%" pressed={tapped === 'Switches'} />
        </span>
      ),
      change: () => store().setSwitchId(after(SWITCH_CYCLE, config.switch.id)),
    },
    {
      name: 'Plate',
      line: `${PLATES.length} materials, from soft polycarbonate to stiff brass.`,
      now: plate.name,
      width: '84%',
      art: <PlateArt material={plate.id} color={plate.color} opacity={plate.opacity} size="100%" />,
      change: () => store().setPlate(after(PLATES.map((p) => p.id), config.plate)),
    },
    {
      name: 'Foam',
      line: 'Fill the case and hear what each filling does.',
      now: foam.name,
      width: '84%',
      art: <FoamArt kind={foam.id} color={foam.color} size="100%" />,
      change: () => store().setCaseFoam(after(CASE_FOAMS.map((f) => f.id), config.mods.caseFoam)),
    },
    {
      name: 'Case',
      line: `${LAYOUT_OPTIONS.length} layouts in ${CASE_MATERIALS.length} materials, walnut among them.`,
      now: body.name,
      width: '80%',
      art: <CaseArt material={body.id} color={body.id === 'wood' ? WALNUT : config.case.color} size="100%" />,
      change: () => store().setCaseMaterial(after(CASE_MATERIALS.map((m) => m.id), config.case.material)),
    },
  ];
}

const SOUNDS = ['deep-wood-60', 'clacky-65', 'silent-tkl'].map((id) => {
  const preset = BUILD_PRESETS.find((p) => p.id === id)!;
  return { ...preset, sound: computeAcousticProfile(preset.config).descriptor };
});

/** What each preview board types when it is played. */
const DEMO = ['KeyH', 'KeyE', 'KeyL', 'KeyL', 'KeyO', 'Space', 'KeyW', 'KeyO', 'KeyR', 'KeyL', 'KeyD', 'Enter'];

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Long enough for the layers to settle onto each other before the builder arrives. */
const CLOSING_MS = 900;

/**
 * What the site is, read top to bottom. It ends on the keyboard behind it: first whole, then, one
 * scroll further, taken apart and labelled. It stays there until the visitor clicks it: then it
 * closes up and the builder opens.
 */
export function Intro() {
  const closeIntro = useKeyboardStore((s) => s.closeIntro);
  const config = useKeyboardStore((s) => s.config);
  const scroller = useRef<HTMLDivElement>(null);
  const inside = useRef<HTMLElement>(null);
  const ending = useRef<HTMLElement>(null);
  const whole = useRef<HTMLDivElement>(null);
  const apart = useRef<HTMLDivElement>(null);
  const building = useRef(false);
  const timers = useRef<number[]>([]);
  const demo = useRef<number[]>([]);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [tapped, setTapped] = useState<string | null>(null);
  const [playing, setPlaying] = useState<{ id: string; keys: Set<string> } | null>(null);

  useEffect(() => {
    const page = scroller.current!;
    // Coming back from the builder lands on the keyboard, where they left off
    if (useKeyboardStore.getState().introFrom === 'end') page.scrollTop = page.scrollHeight;
    // Keyboard users can scroll straight away
    page.focus({ preventScroll: true });
    for (const s of SOUNDS) soundEngine.preloadPack(getSwitchById(s.config.switch.id).baseSamplePack);
    for (const id of SWITCH_CYCLE) soundEngine.preloadPack(getSwitchById(id).baseSamplePack);

    // The scroll position decides how much of the board shows, and whether it is taken apart
    const look = () => {
      const { scrollTop: y, clientHeight: h } = page;
      const peek = y + h > ending.current!.offsetTop;
      const introView = y > whole.current!.offsetTop - h * 0.4 ? 'board' : peek ? 'peek' : 'covered';
      const exploded = y > apart.current!.offsetTop - h * 0.4;
      const store = useKeyboardStore.getState();
      if (peek && store.firstVisit) store.showStarterBoard();
      if (building.current) return;
      if (store.introView !== introView || store.exploded !== exploded) useKeyboardStore.setState({ introView, exploded });
    };
    look();
    page.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    return () => {
      page.removeEventListener('scroll', look);
      window.removeEventListener('resize', look);
      [...timers.current, ...demo.current].forEach(window.clearTimeout);
    };
  }, []);

  const goTo = (el: HTMLElement | null) => el?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });

  /** Close the keyboard up in front of the visitor, then hand over to the builder. */
  const build = () => {
    if (closing) return;
    if (calm()) return closeIntro();
    building.current = true;
    setClosing(true);
    useKeyboardStore.setState({ exploded: false });
    timers.current.push(window.setTimeout(closeIntro, CLOSING_MS));
  };

  const change = (part: Part) => {
    setTapped(part.name);
    timers.current.push(window.setTimeout(() => setTapped(null), 130));
    part.change();
    playTap('alpha');
  };

  const play = (preset: (typeof SOUNDS)[number]) => {
    demo.current.forEach(window.clearTimeout);
    demo.current = [];
    const keys = getLayoutGeometry(preset.config.layout, preset.config.hasKnob).keys;
    const held = new Set<string>();
    const show = () => setPlaying({ id: preset.id, keys: new Set(held) });
    DEMO.forEach((code, i) => {
      const key = keys.find((k) => k.code === code);
      if (!key) return;
      const at = i * 135;
      demo.current.push(
        window.setTimeout(() => {
          held.add(code);
          show();
          soundEngine.playKeyDown(key, preset.config);
        }, at),
        window.setTimeout(() => {
          held.delete(code);
          show();
          soundEngine.playKeyUp(key, preset.config);
        }, at + 100)
      );
    });
  };

  const spec = getSwitchById(config.switch.id);
  const heading = 'text-[30px] font-semibold leading-tight tracking-[-0.025em] md:text-[40px]';
  const bigHeading = 'text-[30px] font-semibold leading-tight tracking-[-0.025em] md:text-[44px]';
  const layoutName = LAYOUT_OPTIONS.find((l) => l.id === config.layout)?.name;

  return (
    <div ref={scroller} tabIndex={-1} className="scroll-thin fixed inset-0 z-40 overflow-y-auto overflow-x-hidden overscroll-none outline-none">
      <header className={`sticky top-0 z-20 flex h-14 items-center justify-between bg-linear-to-b from-stage via-stage/85 to-transparent px-4 transition-opacity duration-300 md:px-8 ${closing ? 'opacity-0' : ''}`}>
        <span className="text-[15px] font-semibold tracking-[-0.01em]">KeebSim</span>
        <span className="flex items-center gap-1">
          <FeedbackButton id="btn-intro-feedback" />
          <Button id="btn-skip-intro" onClick={closeIntro}>
            Skip to the keyboard
          </Button>
        </span>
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
            <Button primary className="mt-8 h-10! px-4!" onClick={() => goTo(inside.current)}>
              See what's inside <ArrowDown className="h-3.5 w-3.5" />
            </Button>
          </div>
          <figure className="mx-auto w-full max-w-[300px] md:max-w-[460px]">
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
              <span className="block w-full motion-safe:animate-float">
                <SwitchArt spec={spec} size="100%" frame="stage" open={open} />
              </span>
            </button>
            <figcaption className="text-center text-[13px] text-subtle">Press the switch to take it apart</figcaption>
          </figure>
        </div>
      </section>

      <section ref={inside} className="bg-stage px-5 py-24 md:px-8">
        <div className="mx-auto max-w-[760px]">
          <h2 className={`text-center ${heading}`}>Every layer is yours to change</h2>
          <p className="mx-auto mt-4 max-w-[46ch] text-center text-[15px] text-muted">Click a part to swap it. The keyboard at the end changes with it.</p>
          <ul className="mt-10 space-y-2">
            {parts(config, tapped).map((part) => (
              <li key={part.name}>
                <button
                  type="button"
                  aria-label={`${part.name}, now ${part.now}. Swap it.`}
                  onClick={() => change(part)}
                  className="grid w-full cursor-pointer grid-cols-[132px_1fr] items-center gap-4 rounded-2xl p-2 text-left md:grid-cols-[260px_1fr] md:gap-10"
                >
                  <span className="flex h-[112px] items-center justify-center md:h-[180px]">
                    <span className={`flex justify-center transition-transform duration-100 ${tapped === part.name ? 'translate-y-1' : ''}`} style={{ width: part.width }}>
                      {part.art}
                    </span>
                  </span>
                  <span>
                    <span className="block text-[18px] font-semibold md:text-[22px]">{part.name}</span>
                    <span className="mt-1 block max-w-[34ch] text-[14px] text-muted md:text-[15px]">{part.line}</span>
                    <span className="mt-2 inline-block rounded-lg bg-fill px-2 py-1 text-[12px] font-medium">{part.now}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-stage px-5 py-24 md:px-8">
        <div className="mx-auto max-w-[1080px]">
          <h2 className={`text-center ${heading}`}>Same keys, very different sound</h2>
          <p className="mx-auto mt-4 max-w-[54ch] text-center text-[15px] text-muted">
            The sound starts from recordings of real switches and is shaped by every part you pick. Play three builds and compare.
          </p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {SOUNDS.map((s) => (
              <button key={s.id} type="button" aria-label={`Play ${s.sound}: ${s.tagline}`} onClick={() => play(s)} className="cursor-pointer rounded-2xl p-3 text-left">
                <span className="block aspect-[19/12] w-full">
                  <BuildArt config={s.config} pressed={playing?.id === s.id ? playing.keys : undefined} />
                </span>
                <span className="mt-3 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-ink text-on-ink">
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

      <section ref={ending}>
        {/* The page thins out over the keyboard, then leaves it the whole screen */}
        <div className="h-32 bg-linear-to-b from-stage to-transparent" />
        <div ref={whole} className="relative flex h-dvh flex-col items-center justify-between px-5 pb-8 pt-16 text-center">
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => goTo(apart.current)} className="absolute inset-0 w-full cursor-pointer" />
          <div className="pointer-events-none relative">
            <h2 className={bigHeading}>And this is yours</h2>
            <p className="mt-2 text-[15px] text-muted">Your {layoutName} keyboard. Scroll to look inside.</p>
          </div>
          <Button className="relative h-10! px-4!" onClick={() => goTo(apart.current)}>
            Look inside <ArrowDown className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div ref={apart} className="relative flex h-dvh flex-col items-center justify-between px-5 pb-8 pt-16 text-center">
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={build} className="absolute inset-0 w-full cursor-pointer" />
          <div className={`pointer-events-none relative transition-opacity duration-300 ${closing ? 'opacity-0' : ''}`}>
            <h2 className={bigHeading}>Layer by layer</h2>
            <p className="mt-2 text-[15px] text-muted">
              <span className="hidden md:inline">Press any key to hear it. </span>Click the keyboard to put it together.
            </p>
          </div>
          <ul className={`pointer-events-none relative mt-auto mb-5 text-[13px] leading-relaxed text-muted transition-opacity duration-300 md:hidden ${closing ? 'opacity-0' : ''}`} aria-label="Layers, from the top">
            {layerNames(config, computeLayerOffsets(true, 'build')).map((l) => (
              <li key={l.label}>{l.label}</li>
            ))}
          </ul>
          <Button primary className={`relative h-10! px-5! transition-opacity duration-300 ${closing ? 'opacity-0' : ''}`} onClick={build}>
            Start building
          </Button>
        </div>
      </section>
    </div>
  );
}
