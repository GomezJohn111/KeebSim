import { useId, useMemo } from 'react';
import { getLayoutGeometry, getKeyWorldTransform, sectionToWorld } from '../../data/layouts';
import { KEYCAP_SPECS } from '../../scene/geometries';
import {
  ArtisanId,
  CaseFoamType,
  CaseMaterial,
  DeskmatMaterial,
  KeycapMaterial, LegendStyle, KeycapProfile,
  LayoutId,
  PlateMaterial,
  StabilizerMod,
} from '../../types/keyboard';
import { Art, Block, Facet, onPlane, Prism, project, Pt, Pt3, ring, Shadow, tone, toPath } from './iso';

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
      {sections.map((s) => {
        const knob = s.knobPos && sectionToWorld(s, s.knobPos);
        const screen = s.screen && sectionToWorld(s, s.screen);
        return (
          <g key={s.id} fill="currentColor">
            {knob && <circle cx={knob.x} cy={knob.z} r={0.4} fillOpacity={0.85} />}
            {screen && <rect x={-0.36} y={-0.85} width={0.72} height={1.7} rx={0.12} transform={`translate(${screen.x} ${screen.z}) rotate(${deg(s.yaw)})`} fillOpacity={0.5} />}
          </g>
        );
      })}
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

const ARTISAN_BODY: Record<ArtisanId, string | null> = {
  none: null,
  'resin-koi': '#8CC9CC',
  sakura: '#F4C3D0',
  'ringed-planet': '#232650',
  'obsidian-peak': '#31353E',
  'titanium-geo': '#8E98A6',
  'brass-paw': '#C79F4E',
  jellyfish: '#3B4E9E',
  mushroom: '#CFE2C4',
  volcano: '#332D30',
  moon: '#1C2040',
};

/** What fills the bottom of each clear-resin cap. */
const RESIN_BASE: Partial<Record<ArtisanId, string>> = {
  'resin-koi': '#235A61',
  sakura: '#EBA9BA',
  jellyfish: '#101B45',
  mushroom: '#4A3423',
};

/** A ring of points in space, for cut stones. */
const facetRing = (r: number, y: number, twist: number, n = 8): Pt3[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + twist) / n) * Math.PI * 2;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });

function KoiShape({ patch, spots }: { patch: string; spots?: boolean }) {
  return (
    <g>
      <path d="M-3.9 1.2C-5.4 1.3 -6.2 2.4 -6.6 3.6C-5.2 3.2 -4.9 2.9 -4.2 2.6C-4.5 3.4 -4.5 4.3 -4.2 5C-3.3 4 -3 3 -2.9 2Z" fill="#F7DCD0" />
      <path d="M0.6 -2.3L-0.5 -4.1C0.9 -4 1.8 -3.4 2.2 -2.6ZM0.9 1L0.9 3C2.1 2.4 2.7 1.5 2.8 0.5Z" fill="#F7DCD0" />
      <path d="M-4 1.5C-3 -0.9 -0.6 -2.5 2 -2.5C4 -2.5 5.3 -1.7 5.3 -0.8C5.3 0.3 3.7 1 1.8 1.1C-0.4 1.2 -1.7 1.5 -3.4 2.4Z" fill="#FBF7EE" />
      <path d="M1.9 -2.5C3.3 -2.5 4.2 -2.1 4.5 -1.5C3.8 -0.8 2.5 -0.9 2 -1.5C1.7 -1.9 1.7 -2.2 1.9 -2.5ZM-1.9 -1.1C-0.8 -2 0 -2.2 0.7 -2.3C0.6 -1.2 -0.3 -0.3 -1.5 0.1C-2.4 0 -2.4 -0.6 -1.9 -1.1Z" fill={patch} />
      {spots && <path d="M0.4 0.3L1 0.1L0.8 0.7ZM-2.6 1.2L-2.1 1L-2.3 1.5Z" fill="#22252B" stroke="#22252B" strokeWidth="0.25" />}
      <circle cx="4.1" cy="-1.1" r="0.3" fill="#15171B" />
    </g>
  );
}

function BlossomShape({ r }: { r: number }) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} transform={`rotate(${a}) scale(${r})`} d="M0 0C0.5 -0.14 0.62 -0.68 0.2 -1L0 -0.84L-0.2 -1C-0.62 -0.68 -0.5 -0.14 0 0Z" fill="#FFEDF2" stroke="#E995AC" strokeWidth="0.07" />
      ))}
      <circle r={r * 0.17} fill="#E27F9B" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} transform={`rotate(${a})`} cy={-r * 0.34} r={r * 0.065} fill="#E0A92F" />
      ))}
    </g>
  );
}

export function ArtisanArt({ id, color, legend, size }: { id: ArtisanId; color: string; legend: string; size: number | string }) {
  const body = ARTISAN_BODY[id] ?? color;
  const clip = useId();
  const TOP = 8;
  const resin = id in RESIN_BASE;
  const metal = id === 'brass-paw';
  const face = toPath(ring(13.4, 13.8, 2, TOP));
  return (
    <Art size={size} box={[-18, -20, 36, 33]}>
      <clipPath id={clip}>
        <path d={face} />
      </clipPath>
      <Shadow w={18} d={18} y={-0.5} />
      {id === 'titanium-geo' ? (
        <TitaniumGemArt />
      ) : resin ? (
        <>
          {/* An opaque pour at the bottom, then the clear one */}
          <Block w={18} d={18} w1={16.4} d1={16.5} y0={0} y1={2.8} r={2} color={RESIN_BASE[id]!} shine={0.2} />
          <Block w={16.4} d={16.5} w1={13.4} d1={13.8} y0={2.8} y1={TOP} r={2} color={body} opacity={0.78} shine={1} />
        </>
      ) : (
        <Block w={18} d={18} w1={13.4} d1={13.8} y0={0} y1={TOP} r={2} color={body} shine={metal ? 1 : 0.6} />
      )}
      <g clipPath={`url(#${clip})`}>
        <g transform={onPlane(TOP)}>
          {id === 'none' && (
            <text x="-4.9" y="-1.6" fontSize="4" fontWeight="600" fill={legend} fontFamily='"National Park Variable", sans-serif'>
              Esc
            </text>
          )}
          {id === 'resin-koi' && (
            <>
              <rect x="-7" y="-7" width="14" height="14" fill="#3D8F93" fillOpacity="0.55" />
              {[[-5, 4.6, 1], [-3.4, 5.4, 0.7], [4.6, 4.7, 1.1], [3, 5.6, 0.7], [5.4, 2.6, 0.7], [-5.6, 1.6, 0.6], [0.2, 5.6, 0.8]].map(([x, y, r]) => (
                <ellipse key={`${x}${y}`} cx={x} cy={y} rx={r} ry={r * 0.7} fill="#1E5358" fillOpacity="0.7" />
              ))}
              <g transform="translate(1.6 -3.9) rotate(168) scale(0.62)" opacity="0.8">
                <KoiShape patch="#EE9A3A" />
              </g>
              <g transform="translate(0.8 1.9) rotate(-14) scale(0.98)">
                <KoiShape patch="#DF4B26" spots />
              </g>
              {[[-4.5, -4, 1.9, 20], [5, -1.8, 1.25, 140]].map(([x, y, r, a]) => (
                <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${r})`}>
                  <path d="M0 0L0.96 0.26A1 1 0 1 1 0.99 -0.12Z" fill="#5E9A57" />
                  <path d="M0 0L-0.8 0M0 0L-0.4 -0.7M0 0L-0.4 0.7M0 0L0.4 0.7M0 0L0.4 -0.7" stroke="#A5CF93" strokeWidth="0.08" />
                </g>
              ))}
              <g transform="translate(-4.5 -4)">
                <BlossomShape r={1.15} />
              </g>
            </>
          )}
          {id === 'sakura' && (
            <>
              <path d="M-7 5.6C-4 4 -1.6 2.2 0.4 0.6C2.6 -1.2 4.4 -3.6 6.8 -6.4M-2.4 2.8C-3.2 0.8 -4 -1.6 -5 -3.6M1.6 -0.4C3.4 0.6 4.4 2 5.2 3.8" stroke="#5B4034" strokeWidth="0.75" strokeLinecap="round" />
              {[[-5.5, 0.4], [-1, -5.4], [2.6, 4.8], [5.8, 0.4], [-2.6, 5.6], [0.8, -3.4], [5.4, 5.6]].map(([x, y], i) => (
                <path key={x} d="M0 0L0.6 -0.35L0.95 0.25L0.3 0.6Z" transform={`translate(${x} ${y}) rotate(${i * 50})`} fill="#DDAA3C" />
              ))}
              <g transform="translate(-0.5 1.3)">
                <BlossomShape r={3.5} />
              </g>
              <g transform="translate(3.9 -3.7) rotate(30)">
                <BlossomShape r={2.2} />
              </g>
              <g transform="translate(-4.6 -4) rotate(14)">
                <BlossomShape r={1.8} />
              </g>
            </>
          )}
          {id === 'ringed-planet' && (
            <>
              <path d="M-7 -1C-3 -5 2 -3 7 -7V-2C3 1 -2 -1 -7 5Z" fill="#6B4FB0" fillOpacity="0.35" />
              {[[-5.6, -4.6, 0.24], [-4, 4.9, 0.34], [5.2, 4.6, 0.26], [4.4, -5, 0.38], [-5.6, 2, 0.2], [0.6, 5.8, 0.22], [5.9, 0.4, 0.2], [-1.6, -5.6, 0.26], [2.2, 4.4, 0.16], [-3, -3.4, 0.16]].map(([x, y, r]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#FFF8E2" />
              ))}
            </>
          )}
          {id === 'brass-paw' && (
            <g>
              {[2, 3.2, 4.4, 5.6, 6.8].map((r) => (
                <circle key={r} r={r} stroke="#8D6A2C" strokeOpacity="0.4" strokeWidth="0.16" />
              ))}
              {[{ fill: '#6B4E1E', grow: 1.16, dy: 0 }, { fill: '#E8C775', grow: 0.96, dy: -0.25 }].map(({ fill, grow, dy }) => (
                <g key={fill} fill={fill} transform={`translate(${dy} ${dy})`}>
                  <path transform={`translate(0 2.3) scale(${grow})`} d="M0 -2.3C1.4 -2.4 2 -0.5 3.1 0.7C3.9 2 2.4 2.9 1 2.2Q0 1.8 -1 2.2C-2.4 2.9 -3.9 2 -3.1 0.7C-2 -0.5 -1.4 -2.4 0 -2.3Z" />
                  {[[-4.3, -0.9, -24], [-1.6, -3.5, -7], [1.6, -3.5, 7], [4.3, -0.9, 24]].map(([x, y, a]) => (
                    <ellipse key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${grow})`} rx="1.15" ry="1.6" />
                  ))}
                </g>
              ))}
              {[[-4.7, -1.8], [-2, -4.4], [1.2, -4.4], [3.9, -1.8], [-1, 0.9]].map(([x, y]) => (
                <ellipse key={x} cx={x} cy={y} rx="0.5" ry="0.34" fill="#FFF6DA" />
              ))}
            </g>
          )}
        </g>
      </g>
      {resin && <path d={toPath([project(-5.6, TOP, -5.9), project(-5.6, TOP, 4), project(-4.8, TOP, 4), project(-3.6, TOP, -5.9)])} fill="#fff" fillOpacity="0.28" />}
      {metal &&
        [1.6, 2.5, 3.4].map((y) => {
          const w = 9 - (2.3 * y) / TOP;
          return <path key={y} d={`M${[project(-w + 1.4, y, w), project(w - 1.2, y, w), project(w, y, w - 1.2), project(w, y, -w + 1.4)].map((q) => q.map((n) => n.toFixed(2)).join(' ')).join('L')}`} stroke="#6B4E1E" strokeOpacity="0.75" strokeWidth="0.4" />;
        })}
      {id === 'ringed-planet' && <PlanetArt y={TOP} />}
      {id === 'obsidian-peak' && <PeakArt y={TOP} />}
      {id === 'jellyfish' && <JellyfishArt y={TOP} />}
      {id === 'mushroom' && <ToadstoolArt y={TOP} />}
      {id === 'volcano' && <VolcanoArt y={TOP} />}
      {id === 'moon' && <MoonArt y={TOP} />}
    </Art>
  );
}

function JellyfishArt({ y }: { y: number }) {
  const one = (x: number, dy: number, s: number, fill: string) => (
    <g transform={`translate(${x} ${dy}) scale(${s})`}>
      {[-3.4, -1.7, 0, 1.7, 3.4].map((t, i) => (
        <path key={t} d={`M${t} 0q${i % 2 ? 1.4 : -1.4} 2 0 3.6t0 3.4`} fill="none" stroke={fill} strokeWidth="0.55" strokeLinecap="round" />
      ))}
      <path d="M-4.6 0.4C-4.6 -6 4.6 -6 4.6 0.4Q3.4 -0.6 2.3 0.4Q1.1 -0.6 0 0.4Q-1.1 -0.6 -2.3 0.4Q-3.4 -0.6 -4.6 0.4Z" fill={fill} fillOpacity="0.9" />
      <ellipse cy="-2.2" rx="2.2" ry="1.4" fill="#FFF1F7" fillOpacity="0.8" />
    </g>
  );
  const lift = -y * 0.92;
  return (
    <g>
      {one(-1, lift - 1.6, 1.15, '#F58FC4')}
      {one(6, lift - 4.4, 0.55, '#8FD8FF')}
      {[[-8, -1], [-6.4, -4.6], [7.4, 1.6], [2.6, -6.4], [-3, 4]].map(([x, dy]) => (
        <circle key={x} cx={x} cy={lift + dy} r="0.5" fill="none" stroke="#DDF4FF" strokeWidth="0.25" />
      ))}
    </g>
  );
}

function ToadstoolArt({ y }: { y: number }) {
  const one = (x: number, z: number, s: number, tilt: number) => {
    const [px, py] = project(x, y - 1.4, z);
    return (
      <g transform={`translate(${px} ${py}) rotate(${tilt}) scale(${s})`}>
        <path d="M-1.4 0C-1 -2.4 -0.8 -4 -0.9 -5.4H0.9C0.8 -4 1 -2.4 1.4 0Q0 0.7 -1.4 0Z" fill="#F2E9D6" />
        <path d="M-4.8 -5C-4.6 -10.8 4.6 -10.8 4.8 -5Q0 -3.4 -4.8 -5Z" fill="#C4302B" />
        <path d="M-4.8 -5Q0 -6.2 4.8 -5Q0 -3.4 -4.8 -5Z" fill="#E8D8BC" />
        {[[-2.6, -7, 0.75], [0.4, -8.6, 0.9], [2.8, -6.6, 0.6], [-0.4, -6.4, 0.45]].map(([cx, cy, r]) => (
          <ellipse key={cx} cx={cx} cy={cy} rx={r} ry={r * 0.72} fill="#FBF7EC" />
        ))}
      </g>
    );
  };
  return (
    <g>
      {[[-6, 2], [-3.4, 5], [0, 6], [4, 4.4], [6, 1], [5, -4], [-5.6, -3.4], [1.8, 2.6]].map(([x, z], i) => {
        const [px, py] = project(x, y - 2.2, z);
        return <ellipse key={i} cx={px} cy={py} rx={1.9 - (i % 3) * 0.3} ry="1" fill={i % 2 ? '#5C8A3E' : '#6F9E4A'} />;
      })}
      {one(3.4, -3, 0.72, 9)}
      {one(-1.8, 0.6, 1.05, -4)}
      {one(4, 3.6, 0.45, 14)}
    </g>
  );
}

function VolcanoArt({ y }: { y: number }) {
  const lip = ring(3.4, 3.4, 1.4, y + 7);
  const foot = ring(12.4, 12.8, 5, y);
  const mouth = project(0, y + 7, 0);
  const top = mouth[1];
  return (
    <g>
      <path d={toPath(foot)} fill="#2A2527" />
      <path d={`M${project(-6.2, y, 6.4).join(' ')}L${mouth[0] - 3} ${top}L${mouth[0] + 3} ${top}L${project(6.2, y, -6.4).join(' ')}Q${project(7, y, 7).join(' ')} ${project(-6.2, y, 6.4).join(' ')}Z`} fill="#3A3234" />
      <path d={toPath(lip)} fill="#F2661F" />
      <ellipse cx={mouth[0]} cy={top} rx="1.7" ry="0.9" fill="#FFC23D" />
      {[`M${mouth[0] - 1.6} ${top + 0.8}q-1.8 2.6 -0.6 4.4t-2.4 4.4`, `M${mouth[0] + 1.2} ${top + 1}q0.4 3 2.2 4t1.4 3.8`].map((d) => (
        <path key={d} d={d} fill="none" stroke="#F2661F" strokeWidth="0.95" strokeLinecap="round" />
      ))}
      {[[-1.6, -3], [1.2, -4.6], [2.8, -2.2], [-0.2, -6]].map(([x, dy]) => (
        <circle key={x} cx={mouth[0] + x} cy={top + dy} r="0.45" fill="#FF8A2A" />
      ))}
    </g>
  );
}

function MoonArt({ y }: { y: number }) {
  const [cx, base] = project(0, y, 0);
  const cy = base - 2;
  return (
    <g>
      {[[-6, -4, 0.3], [6, 3, 0.24], [4.6, -5.2, 0.36], [-5, 4.4, 0.22], [1, 6, 0.28]].map(([x, z, r]) => {
        const [px, py] = project(x, y, z);
        return <circle key={`${x}${z}`} cx={px} cy={py} r={r} fill="#FFF8E2" />;
      })}
      <circle cx={cx} cy={cy} r="6.6" fill="#BDBCB7" />
      <path d={`M${cx + 2.4} ${cy - 6.15}A6.6 6.6 0 0 1 ${cx - 4} ${cy + 5.25}A8 8 0 0 0 ${cx + 2.4} ${cy - 6.15}Z`} fill="#6E6E72" fillOpacity="0.55" />
      {[[-2.6, -2, 1.7], [1.8, 0.6, 1.1], [-0.8, 3, 1.3], [1.4, -3.8, 0.7], [-4, 1.4, 0.6], [3.8, -1.8, 0.55]].map(([x, dy, r]) => (
        <g key={`${x}${dy}`}>
          <circle cx={cx + x} cy={cy + dy} r={r} fill="#95948F" />
          <path d={`M${cx + x - r * 0.9} ${cy + dy + r * 0.4}A${r} ${r} 0 0 0 ${cx + x + r * 0.9} ${cy + dy + r * 0.4}`} fill="none" stroke="#DEDDD8" strokeWidth="0.3" />
        </g>
      ))}
    </g>
  );
}

function TitaniumGemArt() {
  const rings = [facetRing(10.6, 0, 0.5), facetRing(10.3, 3, 0.5), facetRing(8.6, 6.2, 0), facetRing(6, 9, 0.5), facetRing(3.8, 10.6, 0)];
  const heat = ['#AEB6C1', '#C3A982', '#8E6E9F', '#5470B6', '#7FB0D2'];
  const faces: Array<{ pts: Pt3[]; color: string }> = [];
  for (let r = 1; r < rings.length; r++) {
    const lo = rings[r - 1];
    const hi = rings[r];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const next = (r === 2 || r === 4 ? i + 1 : i + 7) % 8;
      if (r === 1) faces.push({ pts: [lo[i], lo[j], hi[j], hi[i]], color: heat[0] });
      else {
        const point = r === 2 || r === 4 ? hi[next] : hi[i];
        faces.push({ pts: [lo[i], lo[j], point], color: heat[r] });
        const nextPoint = r === 2 || r === 4 ? hi[(next + 1) % 8] : hi[j];
        faces.push({ pts: [point, lo[j], nextPoint], color: heat[r - 1] });
      }
    }
  }
  const mid = (pts: Pt3[]) => pts.reduce((s, q) => s + q[0] + q[2], 0) / pts.length;
  return (
    <g>
      {faces
        .filter((f) => {
          // Keep only what faces the viewer
          const q = f.pts.map((v) => project(...v));
          const area = q.reduce((s, v, i) => s + v[0] * q[(i + 1) % q.length][1] - q[(i + 1) % q.length][0] * v[1], 0);
          return area > 0;
        })
        .sort((a, b) => mid(a.pts) - mid(b.pts))
        .map((f, i) => (
          <Facet key={i} pts={f.pts} color={f.color} edge={0.35} shade={0.05} />
        ))}
      <path d={toPath(rings[4].map((v) => project(...v)))} fill="#C5DCEB" stroke="#fff" strokeOpacity="0.8" strokeWidth="0.3" />
    </g>
  );
}

function PlanetArt({ y }: { y: number }) {
  const id = useId();
  const [cx, cy] = project(0, y + 3.4, 0);
  const ringBand = (rx: number, w: number, color: string, front: boolean) => (
    <path key={`${rx}${front}`} d={front ? `M${-rx} 0A${rx} ${rx * 0.3} 0 0 0 ${rx} 0` : `M${-rx} 0A${rx} ${rx * 0.3} 0 0 1 ${rx} 0`} stroke={color} strokeWidth={w} />
  );
  const bands: Array<[number, number, string]> = [[6.3, 0.6, '#9C8467'], [7.3, 1, '#E8D5B0'], [8.5, 0.8, '#CDB48B']];
  return (
    <g>
      <ellipse cx={cx + 1} cy={cy + 4.6} rx="5.4" ry="2.1" fill="#000" fillOpacity="0.35" />
      <g transform={`translate(${cx} ${cy}) rotate(-16)`}>
        {bands.map(([r, w, c]) => ringBand(r, w, c, false))}
        <clipPath id={id}>
          <circle r="5" />
        </clipPath>
        <radialGradient id={`${id}g`} cx="0.32" cy="0.26" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#1A0E0A" stopOpacity="0.55" />
        </radialGradient>
        <g clipPath={`url(#${id})`}>
          {['#B98660', '#E7CFA6', '#C99A6C', '#F0DDB8', '#A96E4C', '#D9B282', '#8C5A44'].map((c, i) => (
            <path key={i} d={`M-5 ${-5 + i * 1.43}Q0 ${-4.2 + i * 1.43} 5 ${-5 + i * 1.43}V6H-5Z`} fill={c} />
          ))}
          <ellipse cx="1.6" cy="1.5" rx="1" ry="0.5" fill="#B9502F" />
          <circle r="5" fill={`url(#${id}g)`} />
        </g>
        {bands.map(([r, w, c]) => ringBand(r, w, c, true))}
      </g>
      <circle cx={cx + 8} cy={cy + 3} r="0.95" fill="#CFD2D8" />
      <path d={`M${cx + 8.3} ${cy + 2.1}a0.95 0.95 0 0 1 -0.5 1.8a1.1 1.1 0 0 0 0.5 -1.8`} fill="#8D9199" />
    </g>
  );
}

function PeakArt({ y }: { y: number }) {
  // Foot of each ridge, then the same ridge at the snow line
  const top: Pt3 = [-0.3, y + 12, -0.2];
  const foot: Pt3[] = [[-6, y, 3.6], [-3.1, y, 5.6], [0.6, y, 4.9], [2.7, y, 6], [5.4, y, 2.9], [4.6, y, -0.4], [6, y, -3.4]];
  const at = (i: number, t: number): Pt3 => [foot[i][0] + (top[0] - foot[i][0]) * t, y + 12 * Math.pow(t, 1.25), foot[i][2] + (top[2] - foot[i][2]) * t];
  const shade = ['#59606E', '#3C424E', '#525967', '#2F343E', '#3A404B', '#272B33'];
  const snowAt = [0.5, 0.64, 0.46, 0.66, 0.5, 0.62, 0.5];
  const pines: Array<[number, number]> = [[-5.6, 5.2], [-4.2, 5.8], [-1, 6], [0.9, 6.1], [4.6, 4.8], [5.7, 3.8], [5.9, 0.6], [-2.4, 6.2]];
  return (
    <g strokeLinejoin="round">
      {shade.map((c, i) => (
        <path key={i} d={toPath([foot[i], at(i, 0.3), at(i, 0.6), top, at(i + 1, 0.6), at(i + 1, 0.3), foot[i + 1]].map((q) => project(...(q as Pt3))))} fill={c} stroke={c} strokeWidth="0.2" />
      ))}
      {shade.map((_, i) => {
        const mid = (snowAt[i] + snowAt[i + 1]) / 2 + 0.1;
        const a = at(i, mid);
        const b = at(i + 1, mid);
        const notch: Pt3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        return <path key={i} d={toPath([at(i, snowAt[i]), at(i, 0.8), top, at(i + 1, 0.8), at(i + 1, snowAt[i + 1]), notch].map((q) => project(...q)))} fill={['#FFFFFF', '#D5DEE8', '#F6F9FC', '#B9C5D2', '#CBD5E0', '#A9B6C5'][i]} />;
      })}
      {pines.map(([x, z]) => {
        const [px, py] = project(x, y, z);
        return <path key={x} d={`M${px} ${py - 2.3}L${px + 0.62} ${py - 1.1}H${px + 0.3}L${px + 0.82} ${py}H${px - 0.82}L${px - 0.3} ${py - 1.1}H${px - 0.62}Z`} fill={x > 3 ? '#2F5140' : '#44705A'} />;
      })}
    </g>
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
/** One cap showing what it's made of. */
export function KeycapMaterialArt({ material, color, size }: { material: KeycapMaterial; color: string; size: number | string }) {
  const body = { w: 14, d: 14, w1: 10.6, d1: 11, r: 2 };
  const shine = { pbt: 0.05, abs: 0.85, pc: 1, ceramic: 1, pudding: 0.2, pom: 0.45, wood: 0.3, metal: 1, jelly: 1, frosted: 0.1, marble: 0.9 }[material];
  const opacity = material === 'pc' ? 0.45 : material === 'jelly' ? 0.74 : material === 'frosted' ? 0.6 : 1;
  return (
    <Art size={size} box={[-14, -13, 28, 22]}>
      <Shadow w={14} d={14} y={-0.4} r={2} />
      {material === 'pudding' ? (
        <>
          <Block w={14} d={14} w1={11.1} d1={11.5} y0={0} y1={4.9} r={2} color="#F2F6F8" opacity={0.72} shine={1} />
          <Block w={11.1} d={11.5} w1={10.6} d1={11} y0={4.9} y1={5.8} r={2} color={color} shine={shine} />
        </>
      ) : (
        <Block {...body} y0={0} y1={5.8} color={color} shine={shine} opacity={opacity} />
      )}
      <g transform={onPlane(5.8)} strokeLinecap="round">
        {material === 'wood' &&
          [-3.4, -1.6, 0.4, 2.2, 3.8].map((z, i) => (
            <path key={z} d={`M-4 ${z}C-1.5 ${z - 1} 1.5 ${z + 1} 4 ${z + (i % 2 ? 0.5 : -0.4)}`} fill="none" stroke="#2A1404" strokeOpacity={0.42} strokeWidth={i % 2 ? 0.55 : 0.3} />
          ))}
        {material === 'metal' &&
          [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map((z) => <path key={z} d={`M-4 ${z}H4`} stroke="#fff" strokeOpacity="0.3" strokeWidth="0.25" />)}
        {material === 'ceramic' && <path d="M-3.8 2.6Q-4 -3.8 2.6 -3.8" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="0.9" />}
        {material === 'marble' && (
          <g fill="none">
            <path d="M-4 -2L-1.6 -1L-0.4 1.4L2 2L4 4" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.6" />
            <path d="M-0.4 1.4L-2.6 3.8M2 -4L1.4 -1.4L3.8 0.2" stroke="#fff" strokeOpacity="0.5" strokeWidth="0.35" />
          </g>
        )}
        {material === 'jelly' && <circle cx="-1.6" cy="-1.8" r="1.3" fill="#fff" fillOpacity="0.55" />}
        {material === 'frosted' && [-3, -1, 1, 3].flatMap((x) => [-3, -1, 1, 3].map((z) => <circle key={`${x}${z}`} cx={x} cy={z} r="0.35" fill="#fff" fillOpacity="0.6" />))}
        {material === 'pc' && <path d="M-3 3L3 -3M-1 3.6L3.6 -1" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.5" />}
      </g>
    </Art>
  );
}

/** Where the legend sits on a cap, seen from above. */
export function LegendStyleArt({ style, size }: { style: LegendStyle; size: number | string }) {
  const text = { fill: 'currentColor', fontFamily: '"National Park Variable", sans-serif', fontWeight: 600 };
  return (
    <svg viewBox="0 0 32 32" width={size} className="block" aria-hidden="true">
      <rect x="2.5" y="2.5" width="27" height="27" rx="5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.45" />
      {style === 'front' ? (
        <>
          <path d="M2.8 22H29.2" stroke="currentColor" strokeOpacity="0.45" />
          <text x="16" y="28" fontSize="6.5" textAnchor="middle" {...text}>A</text>
        </>
      ) : style === 'standard' ? (
        <text x="7.5" y="14.5" fontSize="11" {...text}>A</text>
      ) : style === 'centered' ? (
        <text x="16" y="20" fontSize="11" textAnchor="middle" {...text}>A</text>
      ) : style === 'large' ? (
        <text x="16" y="23.5" fontSize="21" textAnchor="middle" {...text}>A</text>
      ) : style === 'minimal' ? (
        <path d="M16 10.5L21 16H18V20.5H14V16H11Z" fill="currentColor" />
      ) : null}
    </svg>
  );
}

export function CapTrioArt({ colors, size }: { colors: { alpha: string; modifier: string; accent: string; gradient?: [string, string] }; size: number | string }) {
  return (
    <Art size={size} box={[-25, -17, 50, 30]}>
      {(colors.gradient ? [colors.gradient[0], colors.alpha, colors.gradient[1]] : [colors.modifier, colors.alpha, colors.accent]).map((c, i) => (
        <g key={i} transform={`translate(${(i - 1) * 13.2} ${(i - 1) * -3.2})`}>
          <Shadow w={11.5} d={11.5} y={-0.4} r={1.5} />
          <Block w={11.5} d={11.5} w1={8.8} d1={9} y0={0} y1={4.8} r={1.5} color={c} shine={0.4} />
        </g>
      ))}
    </Art>
  );
}
