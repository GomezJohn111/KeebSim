import { describe, expect, it } from 'vitest';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { DEFAULT_CONFIG } from '../data/presets';
import { getLayoutGeometry } from '../data/layouts';
import { LayoutId } from '../types/keyboard';
import { decodeBuildFromHash, encodeBuildToHash } from '../utils/share';

describe('KeebSim ANSI Layouts', () => {
  const expectedCounts: Array<[LayoutId, boolean, number]> = [
    ['60', false, 61],
    ['65', false, 68],
    ['75', true, 83],
    ['75', false, 84],
    ['tkl', false, 87],
    ['96', false, 100],
    ['100', false, 104],
  ];

  for (const [id, hasKnob, count] of expectedCounts) {
    it(`${id}% (knob=${hasKnob}) has ${count} unique non-overlapping keys`, () => {
      const geo = getLayoutGeometry(id, hasKnob);
      expect(geo.keys.length).toBe(count);

      const codes = new Set(geo.keys.map((k) => k.code));
      expect(codes.size).toBe(count);

      if (id === '75' && hasKnob) {
        expect(geo.knobPos).toBeDefined();
      }

      // Verify no key bounding boxes overlap
      const eps = 0.001;
      for (let i = 0; i < geo.keys.length; i++) {
        const a = geo.keys[i];
        for (let j = i + 1; j < geo.keys.length; j++) {
          const b = geo.keys[j];
          const overlapX = a.x + eps < b.x + b.width && a.x + a.width > b.x + eps;
          const overlapY = a.y + eps < b.y + b.height && a.y + a.height > b.y + eps;
          expect(overlapX && overlapY, `Overlap between ${a.code} and ${b.code}`).toBe(false);
        }
      }
    });
  }
});

describe('KeebSim Acoustic Profile Engine', () => {
  it('reduces case ping when Force Break Mod is enabled on Aluminum Tray Mount', () => {
    const base = structuredClone(DEFAULT_CONFIG);
    base.case.material = 'aluminum';
    base.case.mount = 'tray';
    base.mods.caseFoam = 'none';
    base.mods.forceBreak = false;

    const broken = structuredClone(base);
    broken.mods.forceBreak = true;

    expect(computeAcousticProfile(broken).pingGain).toBeLessThan(
      computeAcousticProfile(base).pingGain
    );
  });

  it('eliminates stabilizer wire rattle with Holee mod compared to Stock', () => {
    const stock = structuredClone(DEFAULT_CONFIG);
    stock.stabilizers = 'stock';
    const holee = structuredClone(DEFAULT_CONFIG);
    holee.stabilizers = 'holee';

    expect(computeAcousticProfile(holee).stabRattleGain).toBeLessThan(
      computeAcousticProfile(stock).stabRattleGain * 0.1
    );
  });

  it('boosts marbly pop when PE switch pad is enabled', () => {
    const off = structuredClone(DEFAULT_CONFIG);
    off.mods.peSwitchPad = false;
    const on = structuredClone(DEFAULT_CONFIG);
    on.mods.peSwitchPad = true;

    const pOff = computeAcousticProfile(off);
    const pOn = computeAcousticProfile(on);
    expect(pOn.pePopGain).toBeGreaterThan(0);
    expect(pOn.midGainDb).toBeGreaterThan(pOff.midGainDb);
  });

  it('deepens pitch and boosts lows with Tempest Tape Mod layers', () => {
    const l0 = structuredClone(DEFAULT_CONFIG);
    l0.case.mount = 'top';
    l0.plate = 'aluminum';
    l0.mods.caseFoam = 'none';
    l0.mods.plateFoam = false;
    l0.mods.tapeModLayers = 0;
    const l3 = structuredClone(l0);
    l3.mods.tapeModLayers = 3;

    const p0 = computeAcousticProfile(l0);
    const p3 = computeAcousticProfile(l3);
    expect(p3.pitchMult).toBeLessThan(p0.pitchMult);
    expect(p3.lowGainDb).toBeGreaterThan(p0.lowGainDb);
  });

  it('raises quiet score dramatically for Silent Red switches and Silicone pour', () => {
    const loud = structuredClone(DEFAULT_CONFIG);
    loud.switch.id = 'box-navy';
    loud.mods.caseFoam = 'none';

    const quiet = structuredClone(DEFAULT_CONFIG);
    quiet.switch.id = 'silent-red';
    quiet.mods.caseFoam = 'silicone';

    expect(computeAcousticProfile(quiet).scores.quiet).toBeGreaterThan(
      computeAcousticProfile(loud).scores.quiet + 50
    );
  });

  it('computes realistic build weight and insights', () => {
    const alu = computeAcousticProfile(DEFAULT_CONFIG);
    const abs = structuredClone(DEFAULT_CONFIG);
    abs.case.material = 'abs';
    const absP = computeAcousticProfile(abs);

    expect(alu.estimatedWeightG).toBeGreaterThan(absP.estimatedWeightG + 500);
    expect(alu.insights.length).toBeGreaterThan(0);
  });
});

describe('KeebSim URL Share Codec', () => {
  it('round-trips a build cleanly through URL hash encoding', () => {
    const cfg = structuredClone(DEFAULT_CONFIG);
    cfg.name = 'Studio Test 75%';
    cfg.layout = '65';
    cfg.keycaps.osLegends = 'win';
    cfg.deskmat.material = 'none';

    const hash = encodeBuildToHash(cfg);
    const decoded = decodeBuildFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe('Studio Test 75%');
    expect(decoded?.layout).toBe('65');
    expect(decoded?.keycaps.osLegends).toBe('win');
    expect(decoded?.deskmat.material).toBe('none');
  });

  it('returns null safely on malformed hashes', () => {
    expect(decodeBuildFromHash('')).toBeNull();
    expect(decodeBuildFromHash('#build=NOT_VALID_BASE64!!!')).toBeNull();
    expect(decodeBuildFromHash('#other=foo')).toBeNull();
  });
});
