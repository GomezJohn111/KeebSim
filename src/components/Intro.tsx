import { ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowDown, Play, RefreshCw } from 'lucide-react';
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
function parts(config: KeyboardConfig, tapped: string | null, open: boolean): Part[] {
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
      width: '92%',
      art: <CapTrioArt colors={config.keycaps.colors} size="100%" />,
      change: () => store().setColorway(after(KEYCAP_COLORWAYS.map((c) => c.id), config.keycaps.colorwayId, 7)),
    },
    {
      name: 'Switches',
      line: `${SWITCHES.length} of them, linear, tactile, clicky and silent.`,
      now: sw.name,
      width: '100%',
      art: (
        <span className={`block transition-[scale] duration-500 ease-out ${open ? 'scale-[1.3] md:scale-[1.6]' : 'scale-[1.3] md:scale-[1.75]'}`}>
          <span className="block motion-safe:animate-float">
          <SwitchArt spec={sw} size="100%" frame="stage" open={open} pressed={tapped === 'Switches'} />
          </span>
        </span>
      ),
      change: () => store().setSwitchId(after(SWITCH_CYCLE, config.switch.id)),
    },
    {
      name: 'Plate',
      line: `${PLATES.length} materials, from soft polycarbonate to stiff brass.`,
      now: plate.name,
      width: '100%',
      art: <PlateArt material={plate.id} color={plate.color} opacity={plate.opacity} size="100%" />,
      change: () => store().setPlate(after(PLATES.map((p) => p.id), config.plate)),
    },
    {
      name: 'Foam',
      line: 'Fill the case and hear what each filling does.',
      now: foam.name,
      width: '94%',
      art: <FoamArt kind={foam.id} color={foam.color} size="100%" />,
      change: () => store().setCaseFoam(after(CASE_FOAMS.map((f) => f.id), config.mods.caseFoam)),
    },
    {
      name: 'Case',
      line: `${LAYOUT_OPTIONS.length} layouts in ${CASE_MATERIALS.length} materials, walnut among them.`,
      now: body.name,
      width: '100%',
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
/** How far the page scrolls for each part on the second screen, as a share of the window's height. */
const PART_SCROLL = 0.55;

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
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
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
      const introView = y > whole.current!.offsetTop - h * 0.4 ? 'board' : peek ? 'peek' : y < h ? 'hero' : 'covered';
      const introStill = introView === 'hero' && y > h * 0.06;
      // The second screen holds still while the page scrolls through it, showing one part after another
      const at = Math.floor((y - inside.current!.offsetTop) / (h * PART_SCROLL));
      setActive(Math.max(0, Math.min(list.current!.children.length - 1, at)));
      const exploded = y > apart.current!.offsetTop - h * 0.4;
      const store = useKeyboardStore.getState();
      if (building.current) return;
      if (store.introView !== introView || store.introStill !== introStill || store.exploded !== exploded) useKeyboardStore.setState({ introView, introStill, exploded });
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

  /** Tabbing to a part that is not on show scrolls it into its turn. */
  const showPart = (i: number) => {
    const page = scroller.current!;
    if (i !== active) page.scrollTop = inside.current!.offsetTop + (i + 0.5) * PART_SCROLL * page.clientHeight;
  };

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

  const shown = parts(config, tapped, open);
  /** The part on show sits in place; those scrolled past have gone up and out, the rest wait below. */
  const turn = (i: number) =>
    `transition-[opacity,translate,filter] duration-500 ease-out ${i === active ? '' : `pointer-events-none opacity-0 blur-[6px] ${i < active ? '-translate-y-10' : 'translate-y-10'}`}`;
  const heading = 'text-[38px] font-medium leading-[1.02] tracking-[-0.04em] md:text-[64px] xl:text-[80px]';
  const lead = 'text-[16px] leading-relaxed text-muted md:text-[19px]';
  const layoutName = LAYOUT_OPTIONS.find((l) => l.id === config.layout)?.name;

  return (
    <div ref={scroller} tabIndex={-1} className="scroll-thin fixed inset-0 z-40 overflow-y-auto overflow-x-hidden overscroll-none outline-none">
      <header className={`sticky top-0 z-20 flex h-14 items-center justify-between px-4 transition-opacity duration-300 md:px-12 ${closing ? 'opacity-0' : ''}`}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-20 backdrop-blur-[10px] [mask-image:linear-gradient(black_40%,transparent)]" />
        <span className="text-[15px] font-semibold tracking-[-0.01em]">KeebSim</span>
        <span className="flex items-center gap-1">
          <FeedbackButton id="btn-intro-feedback" />
          <Button id="btn-skip-intro" className="rounded-full! px-4!" onClick={closeIntro}>
            Skip to the keyboard
          </Button>
        </span>
      </header>

      {/* The real keyboard is behind this screen, close up */}
      <section className="relative -mt-14 h-dvh px-5 md:px-12">
        {/* A shallow depth of field: the far keys soften towards the words */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[62%] backdrop-blur-[7px] [mask-image:linear-gradient(black_62%,transparent)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[58%] bg-linear-to-b from-stage from-35% to-transparent" />
        <div className="relative flex animate-arrive flex-col items-center pt-[12dvh] text-center">
          <h1 className="text-[46px] font-medium leading-[0.98] tracking-[-0.05em] md:text-[84px] xl:text-[min(112px,12.5dvh)]">
            Build a keyboard.
            <br />
            Then hear it.
          </h1>
          <p className={`mt-5 max-w-[64ch] ${lead}`}>
            <span className="hidden md:inline">Go ahead, type something. </span>Every part you choose changes the sound.
          </p>
        </div>
        <div className="absolute inset-x-0 bottom-8 flex justify-center">
          <Button primary className="h-12! rounded-full! px-6! text-[15px]!" onClick={() => goTo(inside.current)}>
            See what's inside <ArrowDown className="h-4 w-4" />
          </Button>
        </div>
      </section>

      <div aria-hidden="true" className="h-40 bg-linear-to-t from-stage to-transparent" />
      {/* One part at a time: its picture and its words share one place, and change together */}
      <section ref={inside} className="bg-stage" style={{ height: `${100 + shown.length * PART_SCROLL * 100}dvh` }}>
        <div className="sticky top-0 flex h-dvh flex-col px-5 pb-6 pt-14 md:px-12 md:pb-10">
          <div className="mx-auto flex min-h-0 w-full max-w-[1400px] flex-1 flex-col">
            <h2 className="pt-6 text-[30px] font-medium leading-[1.05] tracking-[-0.04em] md:text-[min(56px,7dvh)]">Every layer is yours to change</h2>
            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] md:grid-cols-[1.15fr_1fr] md:grid-rows-[minmax(0,1fr)] md:gap-16">
              <div className="flex min-h-0 min-w-0 items-center justify-center [container-type:size]">
                <div className="relative size-[min(100cqw,100cqh,680px)]">
                  {/* The same pool of light the keyboard stands in */}
                  <div aria-hidden="true" className="absolute -inset-[12%] hidden bg-[radial-gradient(closest-side,var(--pool),transparent)] md:block" />
                  {shown.map((part, i) => (
                    <button
                      key={part.name}
                      type="button"
                      tabIndex={-1}
                      aria-hidden="true"
                      onClick={() => change(part)}
                      className={`absolute inset-0 flex items-center justify-center ${turn(i)}`}
                    >
                      <span className={`flex justify-center transition-transform duration-100 ${tapped === part.name ? 'translate-y-1.5' : ''}`} style={{ width: part.width }}>
                        {part.art}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <ul ref={list} className="grid md:self-center">
                {shown.map((part, i) => (
                  <li key={part.name} onFocus={() => showPart(i)} className={`flex flex-col items-start [grid-area:1/1] ${turn(i)}`}>
                    <h3 className="text-[34px] font-medium leading-none tracking-[-0.035em] md:text-[52px]">{part.name}</h3>
                    <p className={`mt-4 max-w-[30ch] ${lead}`}>{part.line}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      <Button className="h-10! rounded-full! px-4! text-[14px]!" onClick={() => change(part)}>
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span className="sr-only">Swap {part.name}, now </span>
                        {part.now}
                      </Button>
                      {part.name === 'Switches' && (
                        <Button className="h-10! rounded-full! px-4! text-[14px]!" onClick={() => setOpen((v) => !v)}>
                          {open ? 'Close it up' : 'Take it apart'}
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-stage px-5 py-28 md:px-12 md:py-40">
        <div className="mx-auto max-w-[1400px]">
          <h2 className={`max-w-[14ch] ${heading}`}>Same keys, very different sound</h2>
          <p className={`mt-6 max-w-[44ch] ${lead}`}>It starts with recordings of real switches, then every part shapes it. Press one and listen.</p>
          <div className="mt-16 grid gap-14 md:mt-24 md:grid-cols-3 md:gap-8">
            {SOUNDS.map((s) => (
              <button key={s.id} type="button" aria-label={`Play ${s.sound}: ${s.tagline}`} onClick={() => play(s)} className="text-left transition-[scale] duration-150 ease-out active:scale-[0.985]">
                <span className="block aspect-[19/12] w-full">
                  <BuildArt config={s.config} pressed={playing?.id === s.id ? playing.keys : undefined} />
                </span>
                <span className="mt-6 flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-on-ink">
                    <Play className="h-4 w-4 translate-x-px fill-current" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[22px] font-medium leading-tight tracking-[-0.02em]">{s.sound}</span>
                    <span className="mt-1 block text-[14px] leading-tight text-subtle">{s.tagline}</span>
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
        <div ref={whole} className="relative flex h-dvh flex-col items-center justify-between px-5 pb-8 pt-20 text-center">
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => goTo(apart.current)} className="absolute inset-0 w-full cursor-pointer" />
          <div className="pointer-events-none relative">
            <h2 className="text-[34px] font-medium leading-none tracking-[-0.04em] md:text-[60px]">And this is yours</h2>
            <p className="mt-4 text-[15px] text-muted md:text-[17px]">Your {layoutName} keyboard. Scroll to look inside.</p>
          </div>
          <Button className="relative h-12! rounded-full! px-6! text-[15px]!" onClick={() => goTo(apart.current)}>
            Look inside <ArrowDown className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div ref={apart} className="relative flex h-dvh flex-col items-center justify-between px-5 pb-8 pt-20 text-center">
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={build} className="absolute inset-0 w-full cursor-pointer" />
          <div className={`pointer-events-none relative transition-opacity duration-300 ${closing ? 'opacity-0' : ''}`}>
            <h2 className="text-[34px] font-medium leading-none tracking-[-0.04em] md:text-[60px]">Layer by layer</h2>
            <p className="mt-4 text-[15px] text-muted md:text-[17px]">
              <span className="hidden md:inline">Press any key to hear it. </span>Click the keyboard to put it together.
            </p>
          </div>
          <ul className={`pointer-events-none relative mt-auto mb-5 text-[13px] leading-relaxed text-muted transition-opacity duration-300 md:hidden ${closing ? 'opacity-0' : ''}`} aria-label="Layers, from the top">
            {layerNames(config, computeLayerOffsets(true, 'build')).map((l) => (
              <li key={l.label}>{l.label}</li>
            ))}
          </ul>
          <Button primary className={`relative h-12! rounded-full! px-6! text-[15px]! transition-opacity duration-300 ${closing ? 'opacity-0' : ''}`} onClick={build}>
            Start building
          </Button>
        </div>
      </section>
    </div>
  );
}
