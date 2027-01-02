import { SwitchSpec } from '../types/keyboard';

/**
 * What a switch sounds like apart from the board it sits in.
 *
 * Several switches share a recording, so their own voice comes from how they are built: the plastic the
 * stem lands in, how far it travels, how stiff the spring is and whether it is cushioned.
 */
export interface SwitchVoice {
  /** Lowest ring of the bottom housing, heard when the stem lands. */
  bottomHz: number;
  /** Lowest ring of the top housing, heard when the stem returns. */
  topHz: number;
  t60: number;
  gain: number;
  /** How much of the landing reaches the case. Full, soft switches pass on more of it than sharp ones. */
  bodyGain: number;
  /** Loudness of the return, which grows with spring weight. */
  returnGain: number;
  /** Hardness of the landing. Softer parts stay in contact for longer. */
  contact: number;
  /** Contact time of the stem against its own housing, in ms. */
  directMs: number;
  /** Sliding noise from the rails before the landing, 0..1. */
  scratch: number;
  scratchHz: number;
  /** Seconds between the bump or click and the landing. */
  bumpLead: number;
  /** A long stem that lands on the centre post instead of its rails. */
  poleHz: number;
  poleGain: number;
  /** Low thud of a rubber cushion, deeper for thicker ones. Zero for switches without one. */
  cushionHz: number;
  cushionGain: number;
  clickHz: number;
  clickT60: number;
  /** A thin click jacket, as against a steel click bar. */
  jacket: boolean;
}

interface Plastic {
  match: RegExp;
  hz: number;
  t60: number;
  contact: number;
  scratch: number;
}

/** First match wins. Harder plastics ring higher and for longer; waxy ones land softly. */
const PLASTICS: Plastic[] = [
  { match: /uhmwpe/i, hz: 1180, t60: 0.017, contact: 1.5, scratch: 0.03 },
  { match: /ink/i, hz: 1020, t60: 0.021, contact: 1.28, scratch: 0.05 },
  { match: /pa12/i, hz: 2060, t60: 0.021, contact: 0.94, scratch: 0.07 },
  // Polyketone sits between POM and nylon: slick, with a slightly drier knock.
  { match: /pok/i, hz: 1660, t60: 0.022, contact: 1.08, scratch: 0.09 },
  { match: /t5/i, hz: 2200, t60: 0.022, contact: 0.9, scratch: 0.08 },
  { match: /\bly\b/i, hz: 1700, t60: 0.024, contact: 1.08, scratch: 0.05 },
  { match: /milky/i, hz: 1240, t60: 0.017, contact: 1.28, scratch: 0.12 },
  { match: /proprietary/i, hz: 1110, t60: 0.02, contact: 1.2, scratch: 0.06 },
  { match: /clear pc/i, hz: 2950, t60: 0.028, contact: 0.76, scratch: 0.15 },
  { match: /pc/i, hz: 2520, t60: 0.025, contact: 0.84, scratch: 0.13 },
  { match: /modified nylon/i, hz: 1860, t60: 0.021, contact: 0.96, scratch: 0.07 },
  { match: /nylon|\bpa(6|66)?\b/i, hz: 1520, t60: 0.017, contact: 1.1, scratch: 0.13 },
  { match: /pom/i, hz: 1780, t60: 0.03, contact: 1.04, scratch: 0.34 },
];
const plastic = (name: string) => PLASTICS.find((p) => p.match.test(name)) ?? PLASTICS[PLASTICS.length - 2];

/** Each switch has its own mould, so two with the same recipe still differ slightly. Stable per switch, -1..1. */
function mould(id: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 2147483648 - 1;
}

const voices = new Map<string, SwitchVoice>();

export function getSwitchVoice(sw: SwitchSpec): SwitchVoice {
  const known = voices.get(sw.id);
  if (known) return known;

  // "PC / Nylon / POM" reads top housing, bottom housing, stem. Two parts means one housing plastic.
  const parts = sw.materials.replace(/^Full /, '').split(' / ');
  const top = plastic(parts[0]);
  const bottom = plastic(parts.length > 2 ? parts[1] : parts[0]);
  const weight = sw.bottomOutG / 62;
  const cushion = sw.dsp.dampening;
  const silent = cushion > 0.4;
  const slim = sw.formFactor === 'low-profile';
  const box = sw.id.startsWith('box-');
  // Shorter travel in a full-size switch means a longer stem that meets the centre post first.
  const pole = sw.longPole ? 1 : !slim && !box && !silent ? Math.max(0, Math.min(1, (3.95 - sw.totalTravelMm) / 0.5)) : 0;
  const size = (slim ? 1.24 : box ? 1.12 : 1) * (1 + mould(sw.id, 1) * 0.1);

  const jacket = sw.id.startsWith('mx-') || sw.id === 'gateron-blue';

  const voice: SwitchVoice = {
    jacket,
    bottomHz: bottom.hz * size * Math.pow(sw.dsp.pitch, 1.8),
    topHz: top.hz * size * (1 + mould(sw.id, 2) * 0.09),
    t60: bottom.t60 * (1 + mould(sw.id, 3) * 0.2) * (slim ? 0.8 : 1),
    gain: 0.85 * (1 - Math.min(0.94, cushion * 1.25)) * Math.pow(10, (sw.dsp.highDb - 0.5) / 15),
    bodyGain: silent ? 1 : Math.pow(10, (sw.dsp.lowDb - 1.5) / 13),
    returnGain: Math.pow(weight, 0.7) * (1 - cushion * 0.72),
    contact: bottom.contact * (1 + cushion * 3.2) * Math.pow(weight, 0.25),
    directMs: 0.15 * bottom.contact * (1 + cushion * 2.4),
    scratch: top.scratch * (1 + mould(sw.id, 4) * 0.5) * (silent ? 0.7 : 1),
    scratchHz: 3000 + mould(sw.id, 5) * 1300,
    bumpLead: ((sw.totalTravelMm - sw.preTravelMm) / 1000) * (slim ? 4.5 : 5.2),
    poleHz: 1850 * size * Math.pow(weight, -0.2),
    poleGain: pole * 0.5,
    cushionHz: silent ? 380 * Math.pow(sw.dsp.pitch / 0.84, 6) * Math.pow(weight, -0.5) : 0,
    cushionGain: silent ? 0.95 * (0.8 + mould(sw.id, 7) * 0.2) : 0,
    // A thin click jacket rattles high. A thick click bar snaps lower the heavier it is.
    clickHz: jacket ? 4350 * Math.pow(60 / sw.bottomOutG, 0.55) : (6300 - sw.dsp.clickBar * 3300) * (slim ? 1.14 : 1) * Math.pow(60 / sw.bottomOutG, 0.35),
    clickT60: 0.007 + sw.dsp.clickBar * 0.008,
  };
  voices.set(sw.id, voice);
  return voice;
}
