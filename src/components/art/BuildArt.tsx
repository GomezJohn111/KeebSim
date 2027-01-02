import { useMemo } from 'react';
import { WALNUT } from '../../data/catalog';
import { getKeyWorldTransform, getLayoutGeometry } from '../../data/layouts';
import { ALICE_OUTLINE, offsetOutline } from '../../scene/geometries';
import { KeyboardConfig } from '../../types/keyboard';
import { keyColor } from '../../utils/keyColor';
import { onPlane, project, Pt, tone } from './iso';

const deg = (rad: number) => (-rad * 180) / Math.PI;

/** A whole build in miniature: its own layout, case and keycap colors, on the parts' drawing angle. */
export function BuildArt({ config, pressed }: { config: KeyboardConfig; pressed?: ReadonlySet<string> }) {
  const { shells, keys, knobs, box } = useMemo(() => {
    const geo = getLayoutGeometry(config.layout, config.hasKnob);
    const pad = 0.42;
    const corners = (cx: number, cz: number, yaw: number, pts: Array<[number, number]>) =>
      pts.map(([x, y]): [number, number] => [cx + x * Math.cos(yaw) + y * Math.sin(yaw), cz - x * Math.sin(yaw) + y * Math.cos(yaw)]);
    const shells: Array<Array<[number, number]>> = geo.isAlice
      ? [offsetOutline(ALICE_OUTLINE, pad)]
      : geo.sections.map((s) => {
          const w = s.width / 2;
          const d = s.depth / 2;
          const local: Array<[number, number]> = s.outline
            ? offsetOutline(s.outline, pad)
            : [[-w - pad, -d - pad], [w + pad, -d - pad], [w + pad, d + pad], [-w - pad, d + pad]];
          return corners(s.offsetX, s.offsetZ, s.yaw, local);
        });
    const keys = geo.keys
      .map((k) => ({ k, t: getKeyWorldTransform(k, geo.sections) }))
      .sort((a, b) => a.t.x + a.t.z - (b.t.x + b.t.z));
    const knobs = geo.sections.flatMap((s) =>
      s.knobPos ? [corners(s.offsetX, s.offsetZ, s.yaw, [[s.knobPos.x, s.knobPos.y]])[0]] : []
    );
    const seen: Pt[] = shells.flat().flatMap(([x, z]) => [project(x, -1.1, z), project(x, 0.9, z)]);
    const xs = seen.map((p) => p[0]);
    const ys = seen.map((p) => p[1]);
    const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    // One shared scale for ordinary boards, so a 60% looks smaller than a full size one.
    const w = Math.max(Math.max(...xs) - Math.min(...xs), 19) + 0.6;
    const h = Math.max(Math.max(...ys) - Math.min(...ys), 12) + 0.6;
    return { shells, keys, knobs, box: `${mid[0] - w / 2} ${mid[1] - h / 2} ${w} ${h}` };
  }, [config.layout, config.hasKnob]);

  const body = config.case.material === 'wood' ? WALNUT : config.case.color;
  const clear = config.case.material === 'acrylic' || config.case.material === 'polycarbonate';
  const slim = config.formFactor === 'low-profile';
  const bottom = slim ? -0.5 : -1.05;
  const capTop = slim ? 0.42 : 0.66;
  const glow = config.rgb.underglowMode !== 'off' ? config.rgb.underglowColor : null;
  const outline = (pts: Array<[number, number]>) => pts.map((p) => p.join(',')).join(' ');
  const layers = Array.from({ length: Math.round((0.2 - bottom) / 0.14) }, (_, i) => bottom + i * 0.14);

  return (
    <svg viewBox={box} className="block h-full w-full" aria-hidden="true">
      {glow && shells.map((s, i) => <polygon key={i} points={outline(s)} transform={onPlane(bottom - 0.3)} fill={glow} opacity={0.45} />)}
      <g opacity={clear ? 0.86 : 1}>
        {shells.map((s, i) => (
          <g key={i} strokeLinejoin="round">
            {layers.map((y) => (
              <polygon key={y} points={outline(s)} transform={onPlane(y)} fill={tone(body, -0.2)} stroke={tone(body, -0.2)} strokeWidth={0.2} />
            ))}
            <polygon points={outline(s)} transform={onPlane(0.2)} fill={tone(body, 0.06)} stroke={tone(body, 0.22)} strokeWidth={0.14} />
          </g>
        ))}
      </g>
      {keys.map(({ k, t }) => {
        const color = keyColor(k, config.keycaps);
        const cap = (inset: number, fill: string) => (
          <rect x={-k.width / 2 + inset} y={-k.height / 2 + inset} width={k.width - inset * 2} height={k.height - inset * 2} rx={0.16} fill={fill} />
        );
        const at = `translate(${t.x} ${t.z}) rotate(${deg(t.rotY)})`;
        const down = pressed?.has(k.code);
        const face = down ? tone(color, -0.3) : color;
        return (
          <g key={k.code}>
            <g transform={`${onPlane(0.22)} ${at}`}>{cap(0.04, tone(color, -0.38))}</g>
            {/* The cap sinks towards the case while its key is down */}
            <g style={{ transform: down ? 'translateY(0.42px)' : undefined, transition: 'transform 60ms ease-out' }}>
              <g transform={`${onPlane(capTop * 0.65)} ${at}`}>{cap(0.07, tone(face, -0.24))}</g>
              <g transform={`${onPlane(capTop)} ${at}`}>{cap(0.14, face)}</g>
            </g>
          </g>
        );
      })}
      {knobs.map(([x, z], i) => (
        <g key={i}>
          <circle cx={x} cy={z} r={0.5} transform={onPlane(0.3)} fill={tone(body, -0.35)} />
          <circle cx={x} cy={z} r={0.46} transform={onPlane(0.9)} fill={tone(body, 0.1)} />
        </g>
      ))}
    </svg>
  );
}
