/// <reference types="vite/client" />
import type { SwitchId } from '../types/keyboard';
import { describe, expect, it } from 'vitest';
import { computeAcousticProfile, hasOwnRecording } from '../audio/acousticProfile';
import { getBoardModes, getToneBands, recordedTail, renderStrike } from '../audio/modalSynth';
import { KEYCAP_MATERIALS, KEYCAP_PROFILES, PLATES, SWITCHES } from '../data/catalog';
import { BUILD_PRESETS, DEFAULT_CONFIG } from '../data/presets';
import { getStemShape } from '../scene/geometries';
import { KeyboardConfig } from '../types/keyboard';
import manifestText from '../../public/audio/packs/manifest.json?raw';

const SR = 44100;
const build = (patch: Partial<KeyboardConfig>): KeyboardConfig => ({ ...structuredClone(DEFAULT_CONFIG), ...patch });
const energy = (a: Float32Array) => a.reduce((sum, v) => sum + v * v, 0);

describe('strike synthesis', () => {
  it('renders finite, audible sound for every kind of key', () => {
    for (const size of ['small', 'large', 'space'] as const) {
      for (const kind of ['down', 'up'] as const) {
        const a = renderStrike(DEFAULT_CONFIG, size, kind, SR, 1);
        expect(a.every(Number.isFinite)).toBe(true);
        expect(energy(a)).toBeGreaterThan(0);
      }
    }
  });

  it('gives the same build the same voice every time', () => {
    expect(renderStrike(DEFAULT_CONFIG, 'small', 'down', SR, 7)).toEqual(renderStrike(DEFAULT_CONFIG, 'small', 'down', SR, 7));
  });

  it('changes the resonances with the plate', () => {
    expect(getBoardModes(build({ plate: 'brass' }), 'small', 'down')).not.toEqual(getBoardModes(build({ plate: 'pom' }), 'small', 'down'));
  });
});

/** Share of a strike's energy between two frequencies, from a plain DFT on a coarse grid. */
const bandShare = (a: Float32Array, from: number, to: number) => {
  let inside = 0;
  let total = 0;
  for (let hz = 100; hz < 8000; hz += 50) {
    let re = 0;
    let im = 0;
    for (let i = 0; i < a.length; i++) {
      const w = (2 * Math.PI * hz * i) / SR;
      re += a[i] * Math.cos(w);
      im += a[i] * Math.sin(w);
    }
    const e = re * re + im * im;
    total += e;
    if (hz >= from && hz < to) inside += e;
  }
  return inside / total;
};

describe('thock and clack', () => {
  const preset = (id: string) => BUILD_PRESETS.find((p) => p.id === id)!.config;
  const thocky = preset('deep-wood-60');
  const clacky = preset('clacky-65');

  it('puts a damped wood build in the thock range', () => {
    expect(bandShare(renderStrike(thocky, 'small', 'down', SR, 1), 200, 650)).toBeGreaterThan(0.6);
  });

  it('keeps a stiff, bare build bright', () => {
    expect(bandShare(renderStrike(clacky, 'small', 'down', SR, 1), 900, 8000)).toBeGreaterThan(
      bandShare(renderStrike(thocky, 'small', 'down', SR, 1), 900, 8000) * 4
    );
  });

  it('names and scores builds the way they sound', () => {
    const deep = computeAcousticProfile(thocky);
    const bright = computeAcousticProfile(clacky);
    expect(deep.descriptor).toBe('Deep Thock');
    expect(bright.descriptor).toBe('Bright Clack');
    expect(deep.lowpassHz).toBeLessThan(bright.lowpassHz / 4);
    expect(deep.scores.thock).toBeLessThan(99);
  });
});

/** Strike energy in third-octave bands, in dB relative to the whole strike. */
const spectrum = (config: KeyboardConfig) => {
  const bands: number[] = [];
  const strikes = (['down', 'up'] as const).map((kind) => renderStrike(config, 'small', kind, SR, 1));
  for (let hz = 160; hz < 10000; hz *= 1.26) {
    let e = 0;
    for (const a of strikes) {
      let re = 0;
      let im = 0;
      for (let i = 0; i < a.length; i++) {
        re += a[i] * Math.cos((2 * Math.PI * hz * i) / SR);
        im += a[i] * Math.sin((2 * Math.PI * hz * i) / SR);
      }
      e += re * re + im * im;
    }
    bands.push(e);
  }
  const total = bands.reduce((x, y) => x + y, 0);
  return bands.map((e) => Math.max(-40, 10 * Math.log10(e / total)));
};
const distance = (a: number[], b: number[]) => Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0) / a.length);

describe('telling parts apart', () => {
  it('gives every switch its own voice, even when two share a recording', () => {
    const all = SWITCHES.map((s) => ({ s, tone: spectrum(build({ formFactor: s.formFactor, switch: { ...DEFAULT_CONFIG.switch, id: s.id } })) }));
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) {
        if (a.s.baseSamplePack === b.s.baseSamplePack) expect(distance(a.tone, b.tone), `${a.s.id} and ${b.s.id}`).toBeGreaterThan(0.5);
      }
    });
  });

  it('changes the sound with every plate, keycap shape and keycap material', () => {
    const base = DEFAULT_CONFIG;
    const sets = [
      PLATES.map((p) => build({ plate: p.id })),
      KEYCAP_PROFILES.filter((p) => p.formFactor === 'standard').map((p) => build({ keycaps: { ...base.keycaps, profile: p.id } })),
      KEYCAP_MATERIALS.map((m) => build({ keycaps: { ...base.keycaps, material: m.id } })),
    ];
    for (const set of sets) {
      const tones = set.map(spectrum);
      tones.forEach((a, i) => tones.slice(i + 1).forEach((b) => expect(distance(a, b)).toBeGreaterThan(0.5)));
    }
  });
});

describe('recorded packs', () => {
  const manifest = JSON.parse(manifestText);
  const onDisk = Object.keys(import.meta.glob('../../public/audio/packs/*.mp3')).map((f) => f.split('/').pop());
  const packs: Record<string, any> = manifest.packs ?? manifest;

  it('has a pack on disk for every switch', () => {
    for (const s of SWITCHES) {
      expect(packs[s.baseSamplePack], s.id).toBeDefined();
      expect(onDisk).toContain(packs[s.baseSamplePack].file.split('/').pop());
    }
  });

  it('puts every impact inside its own slice', () => {
    for (const p of Object.values(packs)) {
      const takes = [...p.alpha, p.space, p.enter, p.shift, p.backspace];
      for (const { down, up } of takes) {
        for (const [start, dur, impact] of [down, up]) {
          expect(start).toBeGreaterThan(0);
          expect(dur).toBeGreaterThan(0.02);
          expect(impact).toBeGreaterThanOrEqual(0);
          expect(impact).toBeLessThan(dur);
        }
      }
    }
  });
});

describe('stem shapes', () => {
  it('matches the real switch families', () => {
    expect(getStemShape('box-navy')).toBe('box');
    expect(getStemShape('choc-sunset')).toBe('choc');
    expect(getStemShape('gateron-lp-red')).toBe('round');
    expect(getStemShape('alpaca')).toBe('mx');
  });
});

describe('what Akko says about its own switches', () => {
  /** Where the energy of a strike sits, in Hz: lower is deeper. */
  const center = (id: SwitchId) => {
    const bands = spectrum(build({ switch: { ...DEFAULT_CONFIG.switch, id } })).map((db) => 10 ** (db / 10));
    return Math.exp(bands.reduce((sum, e, i) => sum + e * Math.log(160 * 1.26 ** i), 0) / bands.reduce((sum, e) => sum + e, 0));
  };

  it('keeps Rosewood deep and Botany a pitch above it', () => {
    expect(center('akko-rosewood')).toBeLessThan(center('akko-botany'));
  });

  it('gives Matcha Green Pro the deeper sound of the two', () => {
    expect(center('akko-v3-matcha-green-pro')).toBeLessThan(center('akko-matcha-green'));
  });

  it('keeps AstroAim lower-pitched than Astrolink', () => {
    expect(center('akko-astroaim')).toBeLessThan(center('akko-astrolink'));
  });

  it('puts the thocky switches below the crisp and clean ones', () => {
    for (const deep of ['akko-rosewood', 'akko-bittersweet', 'akko-green-fog'] as const) {
      for (const bright of ['akko-mirror', 'akko-creamy-purple-u1', 'akko-astrolink'] as const) {
        expect(center(deep), `${deep} under ${bright}`).toBeLessThan(center(bright));
      }
    }
  });
});

describe('foam', () => {
  const bare = { ...DEFAULT_CONFIG.mods, caseFoam: 'none', plateFoam: false, peSwitchPad: false, tapeModLayers: 0 } as const;
  const with_ = (patch: Partial<KeyboardConfig['mods']>) => build({ mods: { ...bare, ...patch } });
  /** Energy left in a strike after the first 40 ms. */
  const tail = (config: KeyboardConfig) => energy(renderStrike(config, 'space', 'down', SR, 1).slice(Math.round(SR * 0.04)));
  /** What the build does to the recorded keystroke around one frequency. */
  const eq = (config: KeyboardConfig, hz: number) =>
    getToneBands(config).reduce((db, b) => db + (Math.abs(Math.log2(b.hz / hz)) < 0.2 ? b.db : 0), 0);

  it('shortens the ring, most of all with poured silicone', () => {
    const order = (['none', 'eva', 'poron', 'silicone'] as const).map((caseFoam) => with_({ caseFoam }));
    for (let i = 1; i < order.length; i++) {
      expect(tail(order[i])).toBeLessThan(tail(order[i - 1]));
      expect(recordedTail(order[i])).toBeLessThan(recordedTail(order[i - 1]));
    }
    expect(tail(order[0])).toBeGreaterThan(tail(order[3]) * 4);
  });

  it('changes the recorded keystroke too, not only the calculated one', () => {
    expect(eq(with_({}), 290) - eq(with_({ caseFoam: 'silicone' }), 290)).toBeGreaterThan(6);
    expect(eq(with_({ peSwitchPad: true }), 1750) - eq(with_({}), 1750)).toBeGreaterThan(4);
    expect(eq(with_({}), 2600) - eq(with_({ plateFoam: true }), 2600)).toBeGreaterThan(2);
  });
});

describe('switches with a recording of their own', () => {
  const own = SWITCHES.filter(hasOwnRecording);

  it('covers the seven with a public-domain recording, one pack each', () => {
    expect(own.map((s) => s.id).sort()).toEqual(['baby-kangaroo', 'box-jade', 'gateron-black', 'gateron-blue', 'gateron-red', 'mx-clear', 'silent-red']);
    expect(new Set(own.map((s) => s.baseSamplePack)).size).toBe(own.length);
  });

  it('leaves the recording its own pitch and tone, and still lets the parts shape it', () => {
    for (const s of own) {
      const config = build({ switch: { ...DEFAULT_CONFIG.switch, id: s.id } });
      const other = build({ switch: { ...DEFAULT_CONFIG.switch, id: s.id }, plate: 'brass' });
      const plain = computeAcousticProfile(config, { overOwnRecording: true });
      // Pitch comes from the parts alone, so it is the same whichever recorded switch is in.
      const reference = computeAcousticProfile(build({ switch: { ...DEFAULT_CONFIG.switch, id: own[0].id } }), { overOwnRecording: true });
      expect(plain.pitchMult).toBeCloseTo(reference.pitchMult, 5);
      expect(getToneBands(config, { overOwnRecording: true })).toHaveLength(getToneBands(config).length - 2);
      expect(computeAcousticProfile(other, { overOwnRecording: true }).highGainDb).toBeGreaterThan(plain.highGainDb);
    }
  });
});
