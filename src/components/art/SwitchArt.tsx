import { useId } from 'react';
import { getStemShape, StemShape } from '../../scene/geometries';
import { SwitchSpec } from '../../types/keyboard';
import { Art, Block, Facet, Prism, project, Pt, Pt3, ring, Shadow, tone, toPath } from './iso';

/** Dimensions in millimetres, taken from real switches. The light window faces the front left. */
const CROSS: Pt[] = [
  [-0.65, -2.05], [0.65, -2.05], [0.65, -0.6], [2.05, -0.6], [2.05, 0.6], [0.65, 0.6],
  [0.65, 2.05], [-0.65, 2.05], [-0.65, 0.6], [-2.05, 0.6], [-2.05, -0.6], [-0.65, -0.6],
];

const rect = (w: number, d: number, x = 0, z = 0): Pt[] => [
  [x - w / 2, z - d / 2],
  [x + w / 2, z - d / 2],
  [x + w / 2, z + d / 2],
  [x - w / 2, z + d / 2],
];

function Spring({ y0, y1, color = '#B9BEC6' }: { y0: number; y1: number; color?: string }) {
  const turns = Math.max(4, Math.round((y1 - y0) / 1.15));
  const pts: Pt[] = [];
  for (let i = 0; i <= turns * 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    pts.push(project(Math.cos(a) * 2, y0 + ((y1 - y0) * i) / (turns * 20), Math.sin(a) * 2));
  }
  const d = `M${pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L')}`;
  return (
    <>
      <path d={d} stroke={tone(color, -0.45)} strokeWidth="0.75" strokeLinecap="round" />
      <path d={d} stroke={tone(color, 0.35)} strokeWidth="0.35" strokeLinecap="round" transform="translate(-0.1 -0.1)" />
    </>
  );
}

/** What the keycap pushes onto. This is the part that tells switch families apart. */
function StemTop({ shape, y, post, color }: { shape: StemShape; y: number; post: number; color: string }) {
  const hollow = tone(color, -0.42);
  if (shape === 'choc') {
    return (
      <>
        <Block w={10.4} d={4.7} y0={y - 3} y1={post} r={0.7} color={color} />
        {[-2.85, 2.85].map((x) => (
          <path key={x} d={toPath(ring(1.3, 3, 0.25, post, x))} fill={hollow} />
        ))}
      </>
    );
  }
  if (shape === 'box' || shape === 'round' || shape === 'walled') {
    const r = shape === 'round' ? 3.2 : shape === 'box' ? 1.1 : 0.35;
    const inner = shape === 'round' ? ring(5.2, 5.2, 2.6, post) : ring(5.3, 5.3, 0.6, post);
    return (
      <>
        <Block w={6.5} d={6.5} y0={y - 3} y1={post} r={r} color={color} />
        <path d={toPath(inner)} fill={hollow} />
        <path d={toPath(CROSS.map(([x, z]) => project(x, post, z)))} fill={tone(color, 0.26)} stroke="#fff" strokeOpacity="0.5" strokeWidth="0.2" />
        {shape === 'walled' && (
          // The wall is open in the middle of each side
          <>
            <Facet pts={[[3.25, y, -1.2], [3.25, y, 1.2], [3.25, post, 1.2], [3.25, post, -1.2]]} color={color} shade={-0.3} />
            {[-2.95, 2.95].map((x) => (
              <path key={x} d={toPath(ring(0.9, 2.4, 0.05, post, x))} fill={hollow} />
            ))}
          </>
        )}
      </>
    );
  }
  return (
    <>
      <Block w={7.1} d={5.9} y0={y - 3} y1={y + 0.5} r={0.35} color={color} />
      <Prism outline={CROSS} y0={y + 0.4} y1={post} color={color} />
    </>
  );
}

/**
 * The upper housing of a full-height switch: a tower with solid sloping sides, a maker's plate behind the
 * stem, and a light well cut into the front between two corner buttresses.
 */
function TallTop({ color, roof, glass, cherry }: { color: string; roof: number; glass: number; cherry: boolean }) {
  const f = 1.9; // top of the flange
  const edge = glass < 1 ? 0.55 : 0.16;
  const side = (z0: number, z1: number, t0: number, t1: number, out = 0): Pt3[] => [
    [6.9 + out, f, z0], [6.9 + out, f, z1], [5.4 + out * 0.4, roof, t1], [5.4 + out * 0.4, roof, t0],
  ];
  const buttress = (x0: number, x1: number, lean: number): Pt3[][] => [
    // sloping front edge, then the side that faces us
    [[x0 + lean, f, 7.1], [x1 + lean, f, 7.1], [x1, roof, 3.9], [x0, roof, 3.9]],
    [[x1 + lean, f, 7.1], [x1 + lean, f, 3.9], [x1, roof, 3.9]],
  ];
  return (
    <g opacity={glass}>
      <Block w={15} d={15} w1={14.7} d1={14.7} y0={0.9} y1={f} r={0.8} color={color} />
      {/* Floor of the light well and the opening the LED shines through */}
      <path
        d={cherry ? toPath(ring(3.2, 2.2, 1.1, f, 0, 5.7)) : toPath(ring(8.2, 1.7, 0.3, f, 0, 5.9))}
        fill={tone(color, -0.62)}
      />
      {!cherry && <path d={toPath(ring(0.8, 1.7, 0.1, f, 0, 5.9))} fill={tone(color, -0.06)} />}
      {/* Corner openings where the clips pass through the flange */}
      {[-5.9, 5.9].map((z) => (
        <path key={z} d={toPath(ring(0.8, 1.9, 0.2, f, 6.75, z))} fill={tone(color, -0.6)} />
      ))}

      {/* Left buttress, recessed front wall, right buttress */}
      <Facet pts={buttress(-5.4, -4.3, 0)[0]} color={color} edge={edge} />
      <Facet pts={buttress(-5.4, -4.3, 0)[1]} color={color} />
      <Facet pts={[[-4.9, f, 4.5], [4.9, f, 4.5], [4.9, roof, 3.9], [-4.9, roof, 3.9]]} color={color} shade={-0.2} />
      {cherry && (
        <Facet pts={[[-1.5, f, 4.7], [1.5, f, 4.7], [1.3, roof - 0.9, 4], [-1.3, roof - 0.9, 4]]} color={color} shade={-0.36} />
      )}
      <Facet pts={side(-6.9, 4.4, -5.6, 3.9)} color={color} edge={edge} />
      {/* The middle of the side wall stands proud, down to the flange */}
      <Facet pts={side(-3.9, 3.1, -3.5, 2.7, 0.45)} color={color} shade={0.07} edge={edge * 0.6} />
      <Facet pts={buttress(4.3, 5.4, 1.5)[1]} color={color} shade={-0.05} />
      <Facet pts={buttress(4.3, 5.4, 1.1)[0]} color={color} edge={edge} />

      {/* Flat top, with the raised name behind the stem */}
      <path
        fillRule="evenodd"
        d={toPath([[-5.4, -5.6], [5.4, -5.6], [5.4, 3.9], [-5.4, 3.9]].map(([x, z]) => project(x, roof, z))) + toPath(ring(7.5, 6.3, 0.3, roof))}
        fill={tone(color, 0.2)}
        stroke="#fff"
        strokeOpacity={glass < 1 ? 0.8 : 0.3}
        strokeWidth="0.28"
      />
      <path d={toPath(ring(6.4, 1, 0.3, roof, 0, -4.4))} fill={tone(color, 0.06)} stroke={tone(color, -0.22)} strokeWidth="0.16" />
    </g>
  );
}

/** Low-profile tops are a shallow tray with a wide flat roof. */
function FlatTop({ color, roof, glass, shape }: { color: string; roof: number; glass: number; shape: StemShape }) {
  const well = shape === 'choc' ? ring(11, 5.3, 0.8, roof) : shape === 'round' ? ring(7.4, 7.4, 3.7, roof) : ring(7.5, 6.3, 0.4, roof);
  return (
    <g opacity={glass}>
      <Block w={15} d={15} w1={14.8} d1={14.8} y0={0.9} y1={1.6} r={1} color={color} />
      <Block w={13.9} d={13.9} w1={12.9} d1={12.9} y0={1.6} y1={roof} r={1.2} color={color} shine={glass < 1 ? 0.9 : 0.4} />
      <path d={toPath(ring(5.3, 1.9, 0.3, roof, 0, 4.9))} fill={tone(color, -0.5)} opacity="0.8" />
      <path d={toPath(well)} fill={tone(color, -0.55)} />
    </g>
  );
}

/**
 * One switch, drawn from its real parts. `open` lifts them apart along the stem axis, and
 * `pressed` drives the stem down into the housing.
 */
export function SwitchArt({
  spec,
  size,
  open = false,
  pressed = false,
  filmed = false,
  frame = 'tight',
}: {
  spec: SwitchSpec;
  size: number | string;
  open?: boolean;
  pressed?: boolean;
  filmed?: boolean;
  /** `stage` leaves room for the parts to separate. */
  frame?: 'tight' | 'stage';
}) {
  const clip = useId();
  const low = spec.formFactor === 'low-profile';
  const shape = getStemShape(spec.id, spec.walled);
  const { housingTopColor: top, housingBottomColor: bottom, stemColor: stem } = spec;
  const clear = spec.housingOpacity < 0.85;
  const cherry = spec.id.startsWith('mx-') || spec.id === 'silent-red';
  const glassOf = (o: number) => (o < 0.85 ? 0.46 + o * 0.42 : 1);
  const glass = glassOf(spec.housingOpacity);
  const baseGlass = glassOf(spec.bottomOpacity ?? spec.housingOpacity);

  const baseH = low ? 3 : 5.4;
  const capH = low ? 2.6 : 6;
  const roof = capH + 0.9;
  const post = roof + (shape === 'choc' ? 1.9 : low ? 2.2 : 3.9);
  const travel = low ? 1.3 : 3;
  // Far enough apart that no part is drawn across the one below it
  const lift = open ? { spring: 3.4, stem: 9.5, film: 22, top: 29 } : { spring: 0, stem: 0, film: 0, top: 0 };
  const shift = (y: number) => ({
    transform: `translateY(${-y * 0.92}px)`,
    transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
  });

  // On the stage the closed switch comes close, then steps back to make room for its parts.
  const zoom =
    frame === 'stage'
      ? {
          transform: open ? 'translateY(4px)' : `translateY(${low ? -3 : -4.5}px) scale(${low ? 1.55 : 1.45})`,
          transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : undefined;

  // The stem disappears behind the near edge of its well, so clip everything in front of that edge.
  const wellRing = (grow: number) =>
    shape === 'choc'
      ? ring(11 + grow, 5.3 + grow, 0.8, roof)
      : shape === 'round'
        ? ring(7.4 + grow, 7.4 + grow, 3.7, roof)
        : ring(7.5 + grow, 6.3 + grow, 0.3, roof);
  const well = wellRing(0);
  const left = Math.min(...well.map((p) => p[0]));
  const right = Math.max(...well.map((p) => p[0]));
  const leftPt = well.find((p) => p[0] === left)!;
  const rightPt = well.find((p) => p[0] === right)!;
  // Points below the line joining the two outermost corners are the near edge.
  const near = well
    .filter((p) => p[1] >= leftPt[1] + ((rightPt[1] - leftPt[1]) * (p[0] - left)) / (right - left) - 1e-6)
    .sort((a, b) => a[0] - b[0]);
  const aboveWell = `M${left} -60L${near.map((p) => `${p[0]} ${p[1]}`).join('L')}L${right} -60Z`;

  return (
    <Art size={size} box={frame === 'stage' ? [-30, -38, 60, 58] : low ? [-16, -15, 32, 27] : [-16, -17.5, 32, 32]}>
      <g style={zoom}>
      <Shadow w={15} d={15} y={-baseH - (low ? 1.4 : 2.6)} />

      {/* Contact pins and centre post */}
      {[[-2.6, 3.6], [3.4, 2]].map(([x, z]) => (
        <Block key={x} w={1.1} d={0.5} y0={-baseH - 3.1} y1={-baseH + 0.5} x={x} z={z} r={0.1} color="#C98F52" />
      ))}
      <Block w={4} d={4} y0={-baseH - 2.2} y1={-baseH + 0.5} r={2} color={bottom} />

      {/* Lower housing, with the clips that hold it in the plate */}
      <Block w={12.6} d={12.6} w1={13.8} d1={13.8} y0={-baseH} y1={0} r={0.7} color={bottom} opacity={baseGlass} />
      <g opacity={baseGlass}>
        {[-3.3, 3.3].map((u) => (
          <g key={u}>
            <Facet pts={[[u - 0.3, 0, 6.95], [u + 0.3, 0, 6.95], [u + 0.3, -baseH * 0.62, 6.65], [u - 0.3, -baseH * 0.62, 6.65]]} color={bottom} shade={-0.45} />
            <Facet pts={[[6.95, 0, u - 0.3], [6.95, 0, u + 0.3], [6.65, -baseH * 0.62, u + 0.3], [6.65, -baseH * 0.62, u - 0.3]]} color={bottom} shade={-0.3} />
          </g>
        ))}
        <Facet pts={[[-1.9, 0, 7], [1.9, 0, 7], [1.9, -baseH * 0.3, 7.7], [-1.9, -baseH * 0.3, 7.7]]} color={bottom} shade={0.1} edge={0.15} />
        <Facet pts={[[-1.9, -baseH * 0.3, 7.7], [1.9, -baseH * 0.3, 7.7], [1.9, -baseH * 0.55, 6.7], [-1.9, -baseH * 0.55, 6.7]]} color={bottom} shade={-0.25} />
        <Facet pts={[[7, 0, -1.9], [7, 0, 1.9], [7.7, -baseH * 0.3, 1.9], [7.7, -baseH * 0.3, -1.9]]} color={bottom} shade={0.08} edge={0.15} />
        <Facet pts={[[7.7, -baseH * 0.3, -1.9], [7.7, -baseH * 0.3, 1.9], [6.7, -baseH * 0.55, 1.9], [6.7, -baseH * 0.55, -1.9]]} color={bottom} shade={-0.2} />
      </g>
      <Block w={15.6} d={15.6} y0={0} y1={0.9} r={0.7} color={bottom} opacity={baseGlass} />
      {(open || clear) && <path d={toPath(ring(11.4, 11.4, 0.8, 0.9))} fill={tone(bottom, -0.5)} opacity={open ? 1 : 0.35} />}

      <g style={{ ...shift(lift.spring), opacity: open || clear ? 1 : 0 }}>
        <Spring y0={0} y1={open ? 7.5 : 4} />
      </g>

      {/* Stem body: only seen once the housing is off */}
      <g style={{ ...shift(lift.stem), opacity: open ? 1 : clear ? 0.5 : 0 }}>
        <Block w={7.2} d={7} y0={1.6} y1={low ? 3.4 : 5.4} r={0.6} color={stem} />
        {open && <Block w={2} d={1} y0={0.4} y1={2.6} x={-2.3} z={3.6} r={0.3} color={stem} />}
      </g>

      {filmed && (
        <g style={shift(lift.film)}>
          <path
            fillRule="evenodd"
            d={toPath(ring(15.4, 15.4, 0.9, 1.05)) + toPath(ring(11.6, 11.6, 0.6, 1.05))}
            fill="#DDE6F2"
            fillOpacity={open ? 0.85 : 0.6}
            stroke="#fff"
            strokeWidth="0.25"
          />
        </g>
      )}

      {/* Upper housing */}
      <g style={shift(lift.top)}>
        {low ? (
          <FlatTop color={top} roof={roof} glass={glass} shape={shape} />
        ) : (
          <TallTop color={top} roof={roof} glass={glass} cherry={cherry} />
        )}
        {/* Stem well */}
        {!low && <path d={toPath(wellRing(0))} fill={tone(top, -0.6)} />}
      </g>

      {/* Stem top */}
      <clipPath id={clip}>
        <path d={open ? 'M-60 -60H60V60H-60Z' : aboveWell} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <g
          style={{
            transform: `translateY(${(-(lift.stem - (open ? roof - (low ? 3.4 : 5.4) + 0.6 : 0)) + (pressed && !open ? travel : 0)) * 0.92}px)`,
            transition: pressed ? 'transform 45ms ease-in' : open ? 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)' : 'transform 110ms ease-out',
          }}
        >
          <StemTop shape={shape} y={roof - 0.1} post={post} color={stem} />
        </g>
      </g>
      </g>
    </Art>
  );
}
