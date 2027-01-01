import { SwitchSpec } from '../../types/keyboard';

const W = 288;
const H = 92;
const PAD = { l: 2, r: 2, t: 12, b: 18 };
const MAX_MM = 4;
const MAX_G = 95;

const xOf = (mm: number) => PAD.l + (Math.min(MAX_MM, mm) / MAX_MM) * (W - PAD.l - PAD.r);
const yOf = (g: number) => PAD.t + (1 - Math.min(MAX_G, Math.max(0, g)) / MAX_G) * (H - PAD.t - PAD.b);

function curvePath(spec: SwitchSpec): string {
  const { preTravelMm: pre, totalTravelMm: tot, actuationG: act, bottomOutG: bot } = spec;
  const start = Math.max(24, act * 0.62);
  const p = (mm: number, g: number) => `${xOf(mm).toFixed(1)} ${yOf(g).toFixed(1)}`;
  if (spec.type === 'Tactile') {
    const at = Math.max(0.55, pre * 0.52);
    const peak = Math.min(MAX_G - 4, act + Math.max(10, spec.dsp.tactileBump * 22));
    return `M${p(0, start)}Q${p(at * 0.55, peak + 4)} ${p(at, peak)}Q${p(at + 0.4, act - 10)} ${p(pre, act)}L${p(tot, bot)}`;
  }
  if (spec.type === 'Clicky') {
    const at = Math.max(0.7, pre - 0.15);
    const peak = Math.min(MAX_G - 2, act + Math.max(12, spec.dsp.clickBar * 24));
    return `M${p(0, start)}Q${p(at * 0.7, start + 8)} ${p(at, peak)}L${p(pre, Math.max(26, act - 12))}L${p(tot, bot)}`;
  }
  if (spec.type === 'Silent') {
    return `M${p(0, start)}L${p(tot - 0.35, bot - 4)}Q${p(tot - 0.1, bot + 3)} ${p(tot, Math.min(MAX_G - 2, bot + 5))}`;
  }
  return `M${p(0, start)}L${p(tot, bot)}`;
}

/** How hard the switch pushes back through its travel. */
export function ForceCurve({ spec }: { spec: SwitchSpec }) {
  const d = curvePath(spec);
  const ax = xOf(spec.preTravelMm);
  const ay = yOf(spec.type === 'Clicky' ? Math.max(26, spec.actuationG - 12) : spec.actuationG);
  const end = xOf(spec.totalTravelMm);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full block text-[var(--text)]"
      role="img"
      aria-label={`Force curve: actuates at ${spec.actuationG} grams after ${spec.preTravelMm} millimetres, bottoms out at ${spec.bottomOutG} grams after ${spec.totalTravelMm} millimetres`}
    >
      <line x1={PAD.l} x2={W - PAD.r} y1={yOf(0)} y2={yOf(0)} stroke="currentColor" strokeOpacity="0.16" />
      <path d={`${d}L${end} ${yOf(0)}L${xOf(0)} ${yOf(0)}Z`} fill="currentColor" fillOpacity="0.06" />
      <line x1={ax} x2={ax} y1={ay} y2={yOf(0)} stroke="currentColor" strokeOpacity="0.35" />
      <path d={d} stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={ax} cy={ay} r="3.5" fill="var(--build)" stroke="var(--surface)" strokeWidth="1.5" />
      <g fontSize="11" fill="var(--text-subtle)">
        <text x={PAD.l} y={H - 4}>0</text>
        <text x={ax} y={H - 4} textAnchor="middle">{spec.preTravelMm} mm</text>
        <text x={Math.min(end, W - PAD.r)} y={H - 4} textAnchor="end">{spec.totalTravelMm} mm</text>
      </g>
    </svg>
  );
}
