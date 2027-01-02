import { describe, expect, it } from 'vitest';
import manifest from '../../public/audio/packs/manifest.json';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { SWITCHES } from '../data/catalog';
import { getKeyWorldTransform, getLayoutGeometry } from '../data/layouts';
import { DEFAULT_CONFIG } from '../data/presets';
import { computeLayerOffsets } from '../scene/layerOffsets';
import { LayoutId } from '../types/keyboard';
import { decodeBuildFromHash, encodeBuildToHash } from '../utils/share';

/**
 * 2D Oriented Bounding Box (SAT) overlap check for rotated split/ergo keys.
 */
function obbOverlap(
  a: { x: number; z: number; hw: number; hh: number; rotY: number },
  b: { x: number; z: number; hw: number; hh: number; rotY: number },
  eps = 0.015
): boolean {
  const axesOf = (o: { rotY: number }): Array<[number, number]> => [
    [Math.cos(o.rotY), -Math.sin(o.rotY)],
    [Math.sin(o.rotY), Math.cos(o.rotY)],
  ];
  const axesA = axesOf(a);
  const axesB = axesOf(b);
  const dx = b.x - a.x;
  const dz = b.z - a.z;

  for (const [ax, az] of [...axesA, ...axesB]) {
    const dist = Math.abs(dx * ax + dz * az);
    const ra =
      Math.max(0, a.hw - eps) * Math.abs(axesA[0][0] * ax + axesA[0][1] * az) +
      Math.max(0, a.hh - eps) * Math.abs(axesA[1][0] * ax + axesA[1][1] * az);
    const rb =
      Math.max(0, b.hw - eps) * Math.abs(axesB[0][0] * ax + axesB[0][1] * az) +
      Math.max(0, b.hh - eps) * Math.abs(axesB[1][0] * ax + axesB[1][1] * az);
    if (dist >= ra + rb) return false;
  }
  return true;
}

describe('KeebSim All 12 Keyboard Layouts', () => {
  const expectedCounts: Array<[LayoutId, boolean, number]> = [
    ['40', false, 45],
    ['60', false, 61],
    ['65', false, 68],
    ['75', true, 83],
    ['75', false, 84],
    ['tkl', false, 87],
    ['96', false, 100],
    ['100', false, 104],
    ['ortho', false, 59],
    ['macropad', false, 17],
    ['alice', false, 65],
    ['split-65', false, 70],
    ['split-ergo', false, 58],
  ];

  for (const [id, hasKnob, count] of expectedCounts) {
    it(`${id} (knob=${hasKnob}) has ${count} unique non-overlapping keys in world space`, () => {
      const geo = getLayoutGeometry(id, hasKnob);
      expect(geo.keys.length).toBe(count);

      const codes = new Set(geo.keys.map((k) => k.code));
      expect(codes.size).toBe(count);

      if ((id === '75' && hasKnob) || id === 'macropad') {
        expect(geo.knobPos).toBeDefined();
      }
      if (id === 'split-65' || id === 'split-ergo') {
        expect(geo.isSplit).toBe(true);
        expect(geo.sections.length).toBe(2);
      }

      const boxes = geo.keys.map((k) => {
        const t = getKeyWorldTransform(k, geo.sections);
        return {
          code: k.code,
          x: t.x,
          z: t.z,
          hw: k.width / 2,
          hh: k.height / 2,
          rotY: t.rotY,
        };
      });

      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          expect(
            obbOverlap(boxes[i], boxes[j]),
            `World OBB overlap in ${id} between ${boxes[i].code} and ${boxes[j].code}`
          ).toBe(false);
        }
      }
    });
  }
});

describe('KeebSim 162-Switch Catalog & Layer Seating', () => {
  const validPacks = new Set(Object.keys(manifest));

  it('contains 143 standard MX switches and 19 low-profile switches with valid audio packs', () => {
    const standard = SWITCHES.filter((s) => s.formFactor === 'standard');
    const lowProfile = SWITCHES.filter((s) => s.formFactor === 'low-profile');
    expect(standard.length).toBe(143);
    expect(lowProfile.length).toBe(19);

    const ids = new Set(SWITCHES.map((s) => s.id));
    expect(ids.size).toBe(162);

    for (const sw of SWITCHES) {
      expect(sw.actuationG).toBeGreaterThan(0);
      expect(sw.bottomOutG).toBeGreaterThanOrEqual(sw.actuationG);
      expect(sw.preTravelMm).toBeGreaterThan(0);
      expect(sw.totalTravelMm).toBeGreaterThan(sw.preTravelMm);
      expect(validPacks.has(sw.baseSamplePack), `Missing pack ${sw.baseSamplePack} for ${sw.id}`).toBe(true);

      const cfg = structuredClone(DEFAULT_CONFIG);
      cfg.formFactor = sw.formFactor;
      cfg.switch.id = sw.id;
      const profile = computeAcousticProfile(cfg);
      expect(Number.isFinite(profile.estimatedPeakHz)).toBe(true);
      expect(profile.scores.thock).toBeGreaterThanOrEqual(10);
    }
  });

  it('never floats keycaps on initial load or any tab when not exploded', () => {
    const tabs = ['switches', 'layout', 'case', 'plate', 'mods', 'stabilizers', 'keycaps', 'rgb-desk'] as const;
    for (const tab of tabs) {
      const off = computeLayerOffsets(false, 'build', tab);
      expect(off.keycaps).toBe(0);
      expect(off.caseTop).toBe(0);
      expect(off.switches).toBe(0);
    }
    expect(computeLayerOffsets(true, 'build', 'switches').keycaps).toBeGreaterThan(2);
  });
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

  it('computes lighter weight and higher pitch for low-profile chassis', () => {
    const std = structuredClone(DEFAULT_CONFIG);
    std.formFactor = 'standard';
    std.keycaps.profile = 'cherry';

    const lp = structuredClone(DEFAULT_CONFIG);
    lp.formFactor = 'low-profile';
    lp.keycaps.profile = 'low-profile';
    lp.switch.id = 'lofree-ghost';

    const pStd = computeAcousticProfile(std);
    const pLp = computeAcousticProfile(lp);
    expect(pLp.estimatedWeightG).toBeLessThan(pStd.estimatedWeightG - 400);
    expect(pLp.pitchMult).toBeGreaterThan(pStd.pitchMult);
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
  it('round-trips a split low-profile build cleanly through URL hash encoding', () => {
    const cfg = structuredClone(DEFAULT_CONFIG);
    cfg.name = 'Split Low-Profile Test';
    cfg.formFactor = 'low-profile';
    cfg.layout = 'split-ergo';
    cfg.keycaps.profile = 'low-profile';
    cfg.keycaps.osLegends = 'win';
    cfg.deskmat.material = 'none';

    const hash = encodeBuildToHash(cfg);
    const decoded = decodeBuildFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe('Split Low-Profile Test');
    expect(decoded?.formFactor).toBe('low-profile');
    expect(decoded?.layout).toBe('split-ergo');
    expect(decoded?.keycaps.profile).toBe('low-profile');
    expect(decoded?.keycaps.osLegends).toBe('win');
    expect(decoded?.deskmat.material).toBe('none');
  });

  it('returns null safely on malformed hashes', () => {
    expect(decodeBuildFromHash('')).toBeNull();
    expect(decodeBuildFromHash('#build=NOT_VALID_BASE64!!!')).toBeNull();
    expect(decodeBuildFromHash('#other=foo')).toBeNull();
  });
});
