import { useId } from 'react';
import { getStemShape } from '../../scene/geometries';
import { SwitchSpec } from '../../types/keyboard';
import { Art, Block, Prism, project, Pt, ring, Shadow, tone, toPath } from './iso';

/** Dimensions in millimetres, close to a real MX switch. */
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
  const shape = getStemShape(spec.id);
  const { housingTopColor: top, housingBottomColor: bottom, stemColor: stem } = spec;
  const clear = spec.housingOpacity < 0.85;
  const glass = clear ? 0.55 + spec.housingOpacity * 0.28 : 1;

  const baseH = low ? 3 : 5.4;
  const capH = low ? 2.6 : 6;
  const roof = capH + 0.9;
  const post = roof + (low ? 1.5 : 3.5);
  const travel = low ? 1.3 : 3;
  const lift = open ? { spring: 3.4, stem: 9.5, film: 17, top: 20 } : { spring: 0, stem: 0, film: 0, top: 0 };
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
  const well = ring(6.9, 7.6, 0.9, roof + 0.35);
  const left = Math.min(...well.map((p) => p[0]));
  const right = Math.max(...well.map((p) => p[0]));
  const near = well.filter((p) => p[1] >= project(0, roof + 0.35, 0)[1]).sort((a, b) => a[0] - b[0]);
  const aboveWell = `M${left} -60L${left} ${near[0][1]}${near.map((p) => `L${p[0]} ${p[1]}`).join('')}L${right} -60Z`;

  // Points on the sloped front wall of the upper housing, for its window and maker's plate.
  const onFront = (u: number, v: number) =>
    project(u * (7.35 - v * 1.85), 0.9 + capH * v, 7.35 - v * 1.6);
  const frontQuad = (u0: number, u1: number, v0: number, v1: number) =>
    toPath([onFront(u0, v0), onFront(u1, v0), onFront(u1, v1), onFront(u0, v1)]);

  return (
    <Art size={size} box={frame === 'stage' ? [-30, -30, 60, 50] : low ? [-16, -15, 32, 27] : [-16, -17.5, 32, 32]}>
      <g style={zoom}>
      <Shadow w={15} d={15} y={-baseH - (low ? 1.4 : 2.6)} />

      {/* Contact pins and centre post */}
      {[[-2.6, 3.6], [3.4, 2]].map(([x, z]) => (
        <Block key={x} w={1.1} d={0.5} y0={-baseH - 3.1} y1={-baseH + 0.5} x={x} z={z} r={0.1} color="#C98F52" />
      ))}
      <Block w={4} d={4} y0={-baseH - 2.2} y1={-baseH + 0.5} r={2} color={bottom} />

      {/* Lower housing */}
      <Block w={12.6} d={12.6} w1={13.8} d1={13.8} y0={-baseH} y1={0} r={0.8} color={bottom} opacity={glass} />
      <Block w={15.4} d={15.4} y0={0} y1={0.9} r={0.9} color={bottom} opacity={glass} />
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
        <g opacity={glass}>
          <Block w={15} d={15} w1={14.6} d1={14.6} y0={0.9} y1={1.7} r={0.9} color={top} />
          <Block w={14} d={14.2} w1={10.8} d1={11.2} y0={1.7} y1={roof} r={1.1} color={top} />
        </g>
        {/* LED window, maker's plate, side clip */}
        <path d={frontQuad(-0.34, 0.34, 0.52, 0.86)} fill={tone(top, -0.55)} opacity="0.75" />
        <path d={frontQuad(-0.3, 0.3, 0.55, 0.72)} fill="#fff" opacity="0.28" />
        <path d={toPath([project(7.1, 1.7, -1.7), project(7.1, 1.7, 1.7), project(low ? 6.5 : 6.3, low ? 2.7 : 4, 1.5), project(low ? 6.5 : 6.3, low ? 2.7 : 4, -1.5)])} fill={tone(top, -0.5)} opacity="0.55" />
        {/* Stem well */}
        <Block w={7.9} d={8.6} y0={roof} y1={roof + 0.35} r={1.1} color={top} />
        <path d={toPath(ring(6.7, 7.4, 0.8, roof + 0.35))} fill={tone(top, -0.62)} />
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
          <Block w={6} d={6.6} y0={roof - 5} y1={roof - (open ? 0.6 : 0.1)} r={0.7} color={stem} />
          {shape === 'choc' ? (
            <>
              <Prism outline={rect(1.1, 2.9, -2.3)} y0={roof - 0.6} y1={post} color={stem} />
              <Prism outline={rect(1.1, 2.9, 2.3)} y0={roof - 0.6} y1={post} color={stem} />
            </>
          ) : (
            <>
              {shape === 'box' && (
                <>
                  <Prism outline={rect(6, 0.7, 0, -2.65)} y0={roof - 0.6} y1={post - 0.3} color={stem} />
                  <Prism outline={rect(0.7, 4.6, -2.65)} y0={roof - 0.6} y1={post - 0.3} color={stem} />
                </>
              )}
              <Prism outline={CROSS} y0={roof - 0.6} y1={post} color={stem} />
              {shape === 'box' && (
                <>
                  <Prism outline={rect(0.7, 4.6, 2.65)} y0={roof - 0.6} y1={post - 0.3} color={stem} />
                  <Prism outline={rect(6, 0.7, 0, 2.65)} y0={roof - 0.6} y1={post - 0.3} color={stem} />
                </>
              )}
            </>
          )}
        </g>
      </g>
      </g>
    </Art>
  );
}
