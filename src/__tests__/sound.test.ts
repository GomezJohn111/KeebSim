/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { getBoardModes, renderStrike } from '../audio/modalSynth';
import { SWITCHES } from '../data/catalog';
import { DEFAULT_CONFIG } from '../data/presets';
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
    expect(getStemShape('alpaca')).toBe('mx');
  });
});
