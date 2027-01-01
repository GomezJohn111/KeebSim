/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { getBoardModes, renderStrike } from '../audio/modalSynth';
import { SWITCHES } from '../data/catalog';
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
