import { useId, useMemo } from 'react';
import { getLayoutGeometry, getKeyWorldTransform } from '../../data/layouts';
import { KEYCAP_SPECS } from '../../scene/geometries';
import {
  ArtisanId,
  CaseFoamType,
  CaseMaterial,
  DeskmatMaterial,
  KeycapProfile,
  LayoutId,
  PlateMaterial,
  StabilizerMod,
} from '../../types/keyboard';
import { Art, Block, onPlane, Prism, project, Pt, ring, Shadow, tone, toPath } from './iso';

/** The layout as it really is: every key, drawn from the same data as the 3D model. */
export function LayoutArt({ layout, size }: { layout: LayoutId; size: number | string }) {
  const { keys, sections, width, depth } = useMemo(() => {
    const geo = getLayoutGeometry(layout, layout === '75');
    return {
      sections: geo.sections,
      width: geo.totalWidth,
      depth: geo.totalDepth,
      keys: geo.keys.map((k) => ({ k, t: getKeyWorldTransform(k, geo.sections) })),
    };
  }, [layout]);
  // Every layout shares one scale, so the tiles also show how much desk each one takes.
  const w = Math.max(width, 23) + 0.4;
  const h = Math.max(depth, 6.5) + 0.4;
  const deg = (rad: number) => (-rad * 180) / Math.PI;
  return (
    <svg viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} width={size} className="block" aria-hidden="true">
      {keys.map(({ k, t }) => (
        <rect
          key={k.code}
          x={-k.width / 2 + 0.07}
          y={-k.height / 2 + 0.07}
          width={k.width - 0.14}
          height={k.height - 0.14}
          rx={0.16}
          transform={`translate(${t.x} ${t.z}) rotate(${deg(t.rotY)})`}
          fill="currentColor"
          fillOpacity={k.zone === 'alpha' ? 0.26 : k.zone === 'accent' ? 0.85 : 0.5}
        />
      ))}
      {sections.map(
        (s) =>
          s.knobPos && (
            <circle key={s.id} cx={s.offsetX + s.knobPos.x} cy={s.offsetZ + s.knobPos.y} r={0.4} fill="currentColor" fillOpacity={0.85} />
          )
      )}
    </svg>
  );
}

const GRAIN = [-9, -6.6, -4.6, -2, 0.6, 2.8, 5.4, 7.6, 9.4];

export function CaseArt({ material, color, size }: { material: CaseMaterial; color: string; size: number | string }) {
  const clip = useId();
  const W = 44;
  const D = 21;
  const inner = { w: W - 4.5, d: D - 4.5 };
  const wood = material === 'wood';
  const c = wood ? '#7A5540' : color;
  const layers =
    material === 'acrylic'
      ? [0, 1, 2, 3].map((i) => <Block key={i} w={W} d={D} y0={i * 2.1} y1={i * 2.1 + 1.9} r={3} color={i % 2 ? '#F4F7FA' : c} opacity={0.72} shine={1} />)
      : [
          <Block key="a" w={W} d={D} y0={0} y1={4.4} r={3} color={c} opacity={material === 'polycarbonate' ? 0.62 : 1} />,
          <Block key="b" w={W} d={D} y0={4.7} y1={8} r={3} color={c} opacity={material === 'polycarbonate' ? 0.62 : 1} shine={material === 'aluminum' ? 1 : 0.4} />,
        ];
  return (
    <Art size={size} box={[-30, -24, 60, 42]}>
      <Shadow w={W} d={D} y={-0.6} />
      {layers}
      {wood && (
        <g clipPath={`url(#${clip})`}>
          <clipPath id={clip}>
            <path d={toPath(ring(W, D, 3, 8))} />
          </clipPath>
          <g transform={onPlane(8)} stroke="#3E271A" strokeOpacity="0.4" strokeWidth="0.45">
            {GRAIN.map((z, i) => (
              <path key={z} d={`M-22 ${z}C-10 ${z + (i % 3) - 1} 6 ${z - (i % 2)} 22 ${z + 0.7}`} />
            ))}
          </g>
        </g>
      )}
      {material === 'aluminum' && <path d={toPath(ring(W - 1.4, D - 1.4, 2.4, 8))} stroke="#fff" strokeOpacity="0.9" strokeWidth="0.45" />}
      <path d={toPath(ring(inner.w, inner.d, 1.4, 8))} fill={tone(c, -0.55)} opacity={material === 'acrylic' || material === 'polycarbonate' ? 0.35 : 0.9} />
      <path d={toPath(ring(inner.w - 1.6, inner.d - 1.6, 1, 6.4))} fill={tone(c, -0.7)} opacity={material === 'acrylic' || material === 'polycarbonate' ? 0.25 : 0.75} />
    </Art>
  );
}

export function PlateArt({ material, color, opacity, size }: { material: PlateMaterial; color: string; opacity: number; size: number | string }) {
  const weave = useId();
  const metal = material === 'aluminum' || material === 'brass';
  const holes: string[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) holes.push(toPath(ring(3.5, 3.5, 0.4, 1, -16.5 + c * 5.5, -5.5 + r * 5.5)));
  return (
    <Art size={size} box={[-30, -19, 60, 38]}>
      <Shadow w={43} d={20} y={-2.2} />
      {material === 'fr4' && <Block w={43.6} d={20.6} y0={-0.1} y1={0.7} r={1.6} color="#C9A25A" />}
      <Block w={43} d={20} y0={0} y1={1} r={1.5} color={color} opacity={Math.max(opacity, 0.8)} shine={metal ? 1 : 0.35} />
      {material === 'carbon-fiber' && (
        <>
          <pattern id={weave} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform={onPlane(1)}>
            <path d="M0 0H1.5V1.5H0ZM1.5 1.5H3V3H1.5Z" fill="#fff" fillOpacity="0.13" />
          </pattern>
          <path d={toPath(ring(43, 20, 1.5, 1))} fill={`url(#${weave})`} />
        </>
      )}
      <path d={holes.join('')} fill={tone(color, -0.66)} opacity={metal ? 0.8 : 0.72} />
      <path d={holes.join('')} stroke="#fff" strokeOpacity="0.3" strokeWidth="0.2" />
    </Art>
  );
}

export function FoamArt({ kind, color, size }: { kind: CaseFoamType; color: string; size: number | string }) {
  if (kind === 'none') {
    return (
      <Art size={size} box={[-22, -15, 44, 28]}>
        <path d={toPath(ring(28, 17, 2, 0))} stroke="currentColor" strokeOpacity="0.4" strokeWidth="0.5" strokeDasharray="1.6 1.4" />
      </Art>
    );
  }
  const h = kind === 'silicone' ? 3.2 : 4.6;
  const pores = kind === 'silicone' ? [] : Array.from({ length: kind === 'poron' ? 60 : 26 }, (_, i) => i);
  return (
    <Art size={size} box={[-22, -15, 44, 28]}>
      <Shadow w={28} d={17} y={-0.4} />
      <Block w={28} d={17} y0={0} y1={h} r={kind === 'silicone' ? 3 : 1} color={color} shine={kind === 'silicone' ? 1 : 0.25} />
      <g transform={onPlane(h)}>
        {pores.map((i) => (
          <circle
            key={i}
            cx={((i * 7.31) % 26) - 13}
            cy={((i * 4.77) % 15) - 7.5}
            r={kind === 'poron' ? 0.22 : 0.36}
            fill={i % 3 ? '#000' : '#fff'}
            fillOpacity={i % 3 ? 0.4 : 0.2}
          />
        ))}
        {kind === 'silicone' && <path d="M-11 -5.5C-5 -7 2 -6.6 8 -5.8" stroke="#fff" strokeOpacity="0.6" strokeWidth="0.9" strokeLinecap="round" />}
      </g>
    </Art>
  );
}

const STEM_CROSS: Pt[] = [
  [-0.6, -1.9], [0.6, -1.9], [0.6, -0.6], [1.9, -0.6], [1.9, 0.6], [0.6, 0.6],
  [0.6, 1.9], [-0.6, 1.9], [-0.6, 0.6], [-1.9, 0.6], [-1.9, -0.6], [-0.6, -0.6],
];

export function StabArt({ mod, size }: { mod: StabilizerMod; size: number | string }) {
  const body = { stock: '#C4C9D0', lubed: '#4A4F58', holee: '#33363C' }[mod];
  const wire = mod === 'stock' ? '#A9AFB8' : '#C9A25A';
  const at = (x: number) => (
    <g key={x}>
      <Block w={6.4} d={12} y0={0} y1={7} x={x} r={0.9} color={body} />
      <Block w={4.6} d={6} y0={7} y1={7.4} x={x} z={-0.6} r={0.5} color={tone2(body)} />
      <Prism outline={STEM_CROSS.map(([a, b]) => [a + x, b - 0.6])} y0={7.2} y1={11} color={mod === 'stock' ? '#F0F1F3' : '#DADDE2'} />
      {mod === 'holee' && <Block w={4.8} d={1.3} y0={7.3} y1={8.3} x={x} z={3.3} r={0.3} color="#D99A8C" />}
    </g>
  );
  const path = [project(-12, 1.6, 2), project(-12, 1.6, 8.2), project(12, 1.6, 8.2), project(12, 1.6, 2)];
  const d = `M${path.map((p) => p.join(' ')).join('L')}`;
  return (
    <Art size={size} box={[-21, -20, 42, 36]}>
      {[-12, 12].map((x) => (
        <g key={x} transform={`translate(${project(x, 0, 0).join(' ')})`}>
          <Shadow w={7.4} d={13} r={1} y={-0.5} />
        </g>
      ))}
      {at(-12)}
      {at(12)}
      <path d={d} stroke={tone(wire, -0.35)} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} stroke={tone(wire, 0.45)} strokeWidth="0.5" strokeLinejoin="round" strokeLinecap="round" transform="translate(-0.15 -0.35)" />
      {mod !== 'stock' && [-12, 12].map((x) => {
        const [cx, cy] = project(x, 1.6, 7.4);
        return <ellipse key={x} cx={cx} cy={cy - 0.2} rx="1.7" ry="1.1" fill="#fff" fillOpacity="0.62" />;
      })}
    </Art>
  );
}

function tone2(hex: string) {
  return hex === '#C4C9D0' ? '#AEB4BD' : '#24262A';
}

/** Side elevation of the sculpted rows, number row on the left, from the real keycap dimensions. */
export function KeycapProfileArt({ profile, size }: { profile: KeycapProfile; size: number | string }) {
  const id = useId();
  const spec = KEYCAP_SPECS[profile];
  const S = 15;
  return (
    <svg viewBox="-1 -15 64 16.5" width={size} className="block" aria-hidden="true">
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="currentColor" stopOpacity="0.34" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0.14" />
      </linearGradient>
      {[0, 1, 2, 3].map((row) => {
        const h = (spec.h + spec.bonus[row]) * S;
        const tilt = spec.tilt[row] * 0.62 * S;
        const inset = ((1 - spec.taper) / 2) * S * 0.92;
        const x = row * 16;
        const sag = spec.spherical ? spec.dish * S : 0;
        const back = -h + tilt;
        const front = -h - tilt;
        return (
          <path
            key={row}
            d={`M${x} 0L${x + inset} ${back}Q${x + 7} ${(back + front) / 2 + sag * 1.6} ${x + 14 - inset} ${front}L${x + 14} 0Z`}
            fill={`url(#${id})`}
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}

export function ArtisanArt({ id, color, legend, size }: { id: ArtisanId; color: string; legend: string; size: number | string }) {
  const body = { none: color, 'resin-koi': '#A9D9E6', 'brass-paw': '#C8A052', 'titanium-geo': '#7C8794', 'obsidian-peak': '#2B2E35' }[id];
  const TOP = 8;
  const metal = id === 'brass-paw' || id === 'titanium-geo';
  return (
    <Art size={size} box={[-18, -20, 36, 33]}>
      <Shadow w={18} d={18} y={-0.5} />
      <Block w={18} d={18} w1={13.4} d1={13.8} y0={0} y1={TOP} r={2} color={body} opacity={id === 'resin-koi' ? 0.72 : 1} shine={metal ? 1 : 0.6} />
      <g transform={onPlane(TOP)}>
        {id === 'none' && (
          <text x="-4.9" y="-1.6" fontSize="4" fontWeight="600" fill={legend} fontFamily='"National Park Variable", sans-serif'>
            Esc
          </text>
        )}
        {id === 'resin-koi' && (
          <>
            <path d="M-4 3.4C-4.6 0 -2 -3.6 2.2 -3.8C4 -3.8 4.6 -2.4 3.4 -1.2C1.6 0.6 0.4 2 -1.6 3L-3 5.4L-5.6 4.8Z" fill="#F3F1EC" />
            <path d="M-2.6 0.6C-1.8 -1.6 0 -3 2 -3.2C2.4 -1.6 0.4 0 -1.4 1.6Z" fill="#E4643C" />
            <circle cx="3" cy="-2.7" r="0.35" fill="#22252B" />
          </>
        )}
        {id === 'brass-paw' && (
          <g fill={tone('#C8A052', -0.42)}>
            <ellipse cx="0" cy="2.2" rx="3" ry="2.5" />
            {[[-3.7, -0.8], [-1.3, -2.9], [1.4, -2.9], [3.7, -0.8]].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="1.25" />
            ))}
          </g>
        )}
      </g>
      {id === 'titanium-geo' && (
        <g>
          {[
            { p: [[-5, 0], [0, 5], [0, 0]], t: 0.28 },
            { p: [[0, 5], [5, 0], [0, 0]], t: -0.3 },
            { p: [[-5, 0], [0, -5], [0, 0]], t: 0.5 },
            { p: [[0, -5], [5, 0], [0, 0]], t: 0.05 },
          ]
            .reverse()
            .map(({ p, t }, i) => (
              <path key={i} d={toPath([project(p[0][0], TOP, p[0][1]), project(p[1][0], TOP, p[1][1]), project(0, TOP + 6, 0)])} fill={tone('#9AA8B6', t)} />
            ))}
        </g>
      )}
      {id === 'obsidian-peak' && (
        <g>
          <path d={toPath([project(-5.5, TOP, 4), project(1, TOP, 5.5), project(-0.5, TOP + 8.5, 0)])} fill="#565C68" />
          <path d={toPath([project(1, TOP, 5.5), project(5.5, TOP, -2), project(-0.5, TOP + 8.5, 0)])} fill="#33373F" />
          <path d={toPath([project(-2.1, TOP + 5.7, 1.3), project(-0.9, TOP + 4.9, 1.9), project(0, TOP + 5.6, 1.8), project(-0.5, TOP + 8.5, 0)])} fill="#F2F3F5" />
          <path d={toPath([project(0, TOP + 5.6, 1.8), project(1.4, TOP + 5.7, -0.6), project(-0.5, TOP + 8.5, 0)])} fill="#C9CDD4" />
        </g>
      )}
    </Art>
  );
}

export function DeskmatArt({ material, color, size }: { material: DeskmatMaterial; color: string; size: number | string }) {
  const pattern = useId();
  const W = 36;
  const D = 24;
  const surface = toPath(ring(W, D, 2, 1));
  return (
    <Art size={size} box={[-27, -18, 54, 35]}>
      {material !== 'none' && (
        <>
          <Shadow w={W} d={D} y={-0.6} />
          <Block w={W} d={D} y0={0} y1={1} r={2} color={color} opacity={material === 'glass' ? 0.7 : 1} shine={material === 'glass' ? 1 : 0.3} />
        </>
      )}
      {(material === 'cloth' || material === 'felt') && (
        <>
          <pattern id={pattern} width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform={onPlane(1)}>
            {material === 'cloth' ? (
              <path d="M0 0H0.8V0.8H0ZM0.8 0.8H1.6V1.6H0.8Z" fill="#000" fillOpacity="0.08" />
            ) : (
              <path d="M0.1 0.4L1 0.1M0.6 1.3L1.5 1M1.2 0.5L0.9 1.5" stroke="#fff" strokeOpacity="0.16" strokeWidth="0.2" />
            )}
          </pattern>
          <path d={surface} fill={`url(#${pattern})`} />
          <path d={toPath(ring(W - 1.4, D - 1.4, 1.6, 1))} stroke="#000" strokeOpacity="0.22" strokeWidth="0.3" strokeDasharray="0.9 0.6" />
        </>
      )}
      {material === 'wood-desk' && (
        <g transform={onPlane(1)} stroke="#4B2F1C" strokeOpacity="0.32" strokeWidth="0.4">
          {GRAIN.map((z, i) => (
            <path key={z} d={`M-17.4 ${z}C-8 ${z + (i % 3) - 1} 5 ${z - (i % 2)} 17.4 ${z + 0.5}`} />
          ))}
        </g>
      )}
      {material === 'glass' && (
        <g transform={onPlane(1)} stroke="#fff" strokeOpacity="0.7" strokeLinecap="round">
          <path d="M-12 8L-4 -8" strokeWidth="1.6" />
          <path d="M-8 9L-1 -5" strokeWidth="0.6" />
        </g>
      )}
      <Shadow w={22} d={9} r={1} y={1} />
      <Block w={22} d={9} y0={1.3} y1={3.4} r={1.2} color="#E6E7E9" />
      <g transform={onPlane(3.4)} fill="#6B7078">
        {[0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((c) => <rect key={`${r}${c}`} x={-9.6 + c * 2.45} y={-3.3 + r * 2.3} width="2" height="1.9" rx="0.3" />))}
      </g>
    </Art>
  );
}

/** Three caps in a set's letter, modifier and accent colours. */
export function CapTrioArt({ colors, size }: { colors: { alpha: string; modifier: string; accent: string }; size: number | string }) {
  return (
    <Art size={size} box={[-25, -17, 50, 30]}>
      {[colors.modifier, colors.alpha, colors.accent].map((c, i) => (
        <g key={i} transform={`translate(${(i - 1) * 13.2} ${(i - 1) * -3.2})`}>
          <Shadow w={11.5} d={11.5} y={-0.4} r={1.5} />
          <Block w={11.5} d={11.5} w1={8.8} d1={9} y0={0} y1={4.8} r={1.5} color={c} shine={0.4} />
        </g>
      ))}
    </Art>
  );
}
