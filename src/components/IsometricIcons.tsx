import {
  ArtisanId,
  DeskmatMaterial,
  KeycapProfile,
  LayoutId,
  StabilizerMod,
  SwitchSpec,
} from '../types/keyboard';

export function SwitchIsoSvg({
  topColor,
  bottomColor,
  stemColor,
  opacity = 1,
  size = 54,
  isBox = false,
  isLowProfile = false,
}: {
  topColor: string;
  bottomColor: string;
  stemColor: string;
  opacity?: number;
  size?: number;
  isBox?: boolean;
  isLowProfile?: boolean;
}) {
  const ySquash = isLowProfile ? 0.68 : 1;
  const yOffset = isLowProfile ? 13 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="32" cy="55" rx="18" ry="5.5" fill="rgba(17,24,39,0.08)" />
      {/* Brass bottom contact pins */}
      <path d="M27 51V57.5" stroke="#D4AF6A" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M36 51V56.8" stroke="#C59E55" strokeWidth="2.1" strokeLinecap="round" />
      <g transform={`translate(0 ${yOffset}) scale(1 ${ySquash})`}>
        <g opacity={opacity}>
          {/* Bottom housing */}
          <path d="M12 31L32 42L52 31L52 42L32 53L12 42Z" fill={bottomColor} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
          {/* Right bottom shade */}
          <path d="M32 42L52 31L52 42L32 53Z" fill="rgba(0,0,0,0.12)" />
          {/* Top housing */}
          <path d="M12 24L32 13L52 24L32 35Z" fill={topColor} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M12 24L32 35L32 42L12 31Z" fill={topColor} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M52 24L32 35L32 42L52 31Z" fill={bottomColor} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
          {/* Inner chamfer highlight */}
          <path d="M17.5 24L32 16L46.5 24L32 32Z" fill="rgba(255,255,255,0.2)" stroke="rgba(31,41,55,0.34)" strokeWidth="0.9" />
        </g>
        {/* Front LED diffuser lens window */}
        <path d="M21 31.5L27 34.8L27 37.2L21 33.9Z" fill="rgba(255,255,255,0.68)" stroke="rgba(31,41,55,0.35)" strokeWidth="0.7" />
        {/* Side latch clips */}
        <path d="M18.5 34.5L21.5 36.2L21.5 41.5L18.5 39.8Z" fill="#1F2937" opacity="0.32" />
        <path d="M45.5 34.5L42.5 36.2L42.5 41.5L45.5 39.8Z" fill="#1F2937" opacity="0.32" />
        {/* Optional Kailh Box dustproof stem wall */}
        {isBox && (
          <path d="M24.5 19.5L32 15.5L39.5 19.5L39.5 25.5L32 29.5L24.5 25.5Z" fill="none" stroke={stemColor} strokeWidth="2.1" strokeLinejoin="round" opacity="0.88" />
        )}
        {/* Stem collar */}
        <path d="M26.5 20.5L32 17.5L37.5 20.5L37.5 25L32 28L26.5 25Z" fill={stemColor} stroke="#1F2937" strokeWidth="1.05" strokeLinejoin="round" />
        {/* Bold MX "+" cross stem top */}
        <path d="M27.8 15.5L30.8 14L30.8 10.6L33.2 10.6L33.2 14L36.2 15.5L36.2 17.9L33.2 19.4L33.2 22.8L30.8 22.8L30.8 19.4L27.8 17.9Z" fill={stemColor} stroke="#1F2937" strokeWidth="1.05" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/**
 * Interactive SVG Force-Travel Curve plotting 0–4.0mm vs 0–90gf.
 */
export function ForceCurveSvg({ spec }: { spec: SwitchSpec }) {
  const W = 236;
  const H = 68;
  const padL = 24;
  const padR = 10;
  const padT = 10;
  const padB = 16;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxMm = 4.0;
  const maxG = 95;
  const xOf = (mm: number) => padL + (Math.min(maxMm, mm) / maxMm) * plotW;
  const yOf = (g: number) => padT + (1 - Math.min(maxG, Math.max(0, g)) / maxG) * plotH;

  const pre = spec.preTravelMm;
  const tot = spec.totalTravelMm;
  const act = spec.actuationG;
  const bot = spec.bottomOutG;
  const startG = Math.max(24, act * 0.62);

  let d = '';
  let peakY = yOf(act);
  if (spec.type === 'Tactile') {
    const bumpMm = Math.max(0.55, pre * 0.52);
    const bumpG = Math.min(maxG - 4, act + Math.max(10, spec.dsp.tactileBump * 22));
    peakY = yOf(bumpG);
    d = `M ${xOf(0)} ${yOf(startG)} Q ${xOf(bumpMm * 0.55)} ${yOf(bumpG + 4)} ${xOf(bumpMm)} ${yOf(bumpG)} Q ${xOf(bumpMm + 0.4)} ${yOf(act - 10)} ${xOf(pre)} ${yOf(act)} L ${xOf(tot)} ${yOf(bot)}`;
  } else if (spec.type === 'Clicky') {
    const clickMm = Math.max(0.7, pre - 0.15);
    const peakG = Math.min(maxG - 2, act + Math.max(12, spec.dsp.clickBar * 24));
    peakY = yOf(peakG);
    d = `M ${xOf(0)} ${yOf(startG)} Q ${xOf(clickMm * 0.7)} ${yOf(startG + 8)} ${xOf(clickMm)} ${yOf(peakG)} L ${xOf(pre)} ${yOf(Math.max(26, act - 12))} L ${xOf(tot)} ${yOf(bot)}`;
  } else if (spec.type === 'Silent') {
    // Soft cushioned linear ramp
    d = `M ${xOf(0)} ${yOf(startG)} L ${xOf(tot - 0.35)} ${yOf(bot - 4)} Q ${xOf(tot - 0.1)} ${yOf(bot + 3)} ${xOf(tot)} ${yOf(Math.min(maxG - 2, bot + 5))}`;
  } else {
    // Pure linear spring
    d = `M ${xOf(0)} ${yOf(startG)} L ${xOf(tot)} ${yOf(bot)}`;
  }

  const areaD = `${d} L ${xOf(tot)} ${yOf(0)} L ${xOf(0)} ${yOf(0)} Z`;
  const ax = xOf(pre);
  const ay = yOf(act);
  const strokeColor =
    spec.type === 'Clicky'
      ? '#0EA5E9'
      : spec.type === 'Tactile'
        ? '#F97316'
        : spec.type === 'Silent'
          ? '#64748B'
          : 'var(--accent)';

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-[64px] select-none"
      role="img"
      aria-label={`Force curve: ${act}g actuation at ${pre}mm, ${bot}g bottom-out at ${tot}mm`}
    >
      {/* Subtle horizontal grid */}
      {[30, 60, 90].map((g) => (
        <g key={g}>
          <line
            x1={padL}
            y1={yOf(g)}
            x2={W - padR}
            y2={yOf(g)}
            stroke="currentColor"
            strokeOpacity={0.08}
            strokeDasharray="2 3"
          />
          <text
            x={padL - 4}
            y={yOf(g) + 3}
            textAnchor="end"
            fontSize="7.5"
            fill="currentColor"
            fillOpacity={0.42}
            fontFamily="SF Mono, JetBrains Mono, monospace"
          >
            {g}
          </text>
        </g>
      ))}
      {/* Travel axis ticks */}
      {[0, 2, 4].map((mm) => (
        <text
          key={mm}
          x={xOf(mm)}
          y={H - 3}
          textAnchor="middle"
          fontSize="7.5"
          fill="currentColor"
          fillOpacity={0.42}
          fontFamily="SF Mono, JetBrains Mono, monospace"
        >
          {mm}mm
        </text>
      ))}
      {/* Actuation dashed guide */}
      <line
        x1={ax}
        y1={padT}
        x2={ax}
        y2={yOf(0)}
        stroke="var(--accent)"
        strokeOpacity={0.38}
        strokeDasharray="2 2"
      />
      {/* Area under force curve */}
      <path d={areaD} fill={strokeColor} fillOpacity={0.12} />
      {/* Force curve line */}
      <path d={d} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Actuation marker dot */}
      <circle cx={ax} cy={ay} r="3.2" fill="var(--accent)" stroke="var(--surface-solid)" strokeWidth="1.2" />
      <text
        x={Math.min(W - padR - 2, ax + 5)}
        y={Math.max(12, Math.min(peakY, ay) - 2)}
        fontSize="7.5"
        fontWeight="600"
        fill="var(--accent)"
        fontFamily="SF Mono, JetBrains Mono, monospace"
      >
        {act}g
      </text>
    </svg>
  );
}

export function LayoutIsoSvg({ layout, size = 54 }: { layout: LayoutId; size?: number }) {
  if (layout === 'split-ergo') {
    return (
      <svg width={size} height={size * 0.72} viewBox="0 0 64 46" fill="none" aria-hidden="true">
        <path d="M24 14C29 9 35 9 40 14" stroke="#6B7280" strokeWidth="1.5" strokeLinecap="round" />
        <g transform="translate(17 24) rotate(-10)">
          <rect x="-11" y="-9" width="22" height="19" rx="3.5" fill="#F1F3F5" stroke="#1F2937" strokeWidth="1.15" />
          <rect x="-8" y="-6" width="16" height="10" rx="1.5" fill="#D8DDE4" />
          <rect x="-2" y="5.5" width="10" height="2.5" rx="1" fill="#8C97A6" />
        </g>
        <g transform="translate(47 24) rotate(10)">
          <rect x="-11" y="-9" width="22" height="19" rx="3.5" fill="#F1F3F5" stroke="#1F2937" strokeWidth="1.15" />
          <rect x="-8" y="-6" width="16" height="10" rx="1.5" fill="#D8DDE4" />
          <rect x="-8" y="5.5" width="10" height="2.5" rx="1" fill="#8C97A6" />
        </g>
      </svg>
    );
  }
  if (layout === 'split-65') {
    return (
      <svg width={size} height={size * 0.72} viewBox="0 0 64 46" fill="none" aria-hidden="true">
        <path d="M26 14C30 9 34 9 38 14" stroke="#6B7280" strokeWidth="1.5" strokeLinecap="round" />
        <g transform="translate(16 24) rotate(-5)">
          <rect x="-12" y="-9" width="23" height="19" rx="3" fill="#F1F3F5" stroke="#1F2937" strokeWidth="1.15" />
          <rect x="-9" y="-6" width="17" height="13" rx="1.2" fill="#D8DDE4" />
        </g>
        <g transform="translate(46 24) rotate(5)">
          <rect x="-13" y="-9" width="27" height="19" rx="3" fill="#F1F3F5" stroke="#1F2937" strokeWidth="1.15" />
          <rect x="-10" y="-6" width="21" height="13" rx="1.2" fill="#D8DDE4" />
        </g>
      </svg>
    );
  }
  if (layout === 'alice') {
    return (
      <svg width={size} height={size * 0.72} viewBox="0 0 64 46" fill="none" aria-hidden="true">
        <path d="M32 10L57 16L54 36L32 30L10 36L7 16Z" fill="#CBD2DA" stroke="#1F2937" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M32 8L57 14L54 34L32 28L10 34L7 14Z" fill="#F1F3F5" stroke="#1F2937" strokeWidth="1.15" strokeLinejoin="round" />
        <path d="M12 17L29 13L29 24L13 28Z" fill="#D8DDE4" />
        <path d="M52 17L35 13L35 24L51 28Z" fill="#D8DDE4" />
      </svg>
    );
  }
  if (layout === 'macropad') {
    return (
      <svg width={size} height={size * 0.72} viewBox="0 0 64 46" fill="none" aria-hidden="true">
        <rect x="21" y="10" width="22" height="29" rx="4" fill="#CBD2DA" stroke="#1F2937" strokeWidth="1.15" />
        <rect x="21" y="7" width="22" height="29" rx="4" fill="#F1F3F5" stroke="#1F2937" strokeWidth="1.15" />
        <circle cx="38" cy="12" r="2.6" fill="#C8A559" stroke="#1F2937" strokeWidth="0.9" />
        <rect x="24.5" y="17" width="15" height="15" rx="1.5" fill="#D8DDE4" />
      </svg>
    );
  }
  if (layout === 'ortho') {
    return (
      <svg width={size} height={size * 0.72} viewBox="0 0 64 46" fill="none" aria-hidden="true">
        <rect x="13" y="14" width="38" height="21" rx="3.5" fill="#CBD2DA" stroke="#1F2937" strokeWidth="1.15" />
        <rect x="13" y="11" width="38" height="21" rx="3.5" fill="#F1F3F5" stroke="#1F2937" strokeWidth="1.15" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((c) =>
          [0, 1, 2, 3].map((r) => (
            <rect key={`${c}_${r}`} x={16 + c * 4.1} y={14 + r * 4} width="3.1" height="3" rx="0.6" fill="#CFD6DE" />
          ))
        )}
      </svg>
    );
  }

  const widthMap: Partial<Record<LayoutId, number>> = {
    '40': 32,
    '60': 38,
    '65': 42,
    '75': 44,
    tkl: 49,
    '96': 52,
    '100': 56,
  };
  const w = widthMap[layout] ?? 42;
  const x = (64 - w) / 2;
  const hasFRow = layout === '75' || layout === 'tkl' || layout === '96' || layout === '100';
  const hasNumpad = layout === '96' || layout === '100';
  const h = layout === '40' ? 16 : hasFRow ? 24 : 20;
  const y = 32 - h / 2;

  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 64 46" fill="none" aria-hidden="true">
      <rect x={x} y={y + 3} width={w} height={h} rx="4" fill="#CBD2DA" stroke="#1F2937" strokeWidth="1.15" />
      <rect x={x} y={y} width={w} height={h} rx="4" fill="#F1F3F5" stroke="#1F2937" strokeWidth="1.15" />
      {/* Alpha key grid */}
      <rect x={x + 3.5} y={y + 3.5} width={hasNumpad ? w - 16 : layout === 'tkl' ? w - 12 : w - 7} height={h - 7} rx="1.5" fill="#D8DDE4" />
      {hasFRow && (
        <line x1={x + 3.5} y1={y + 7} x2={x + w - 3.5} y2={y + 7} stroke="#1F2937" strokeWidth="0.9" strokeOpacity="0.45" />
      )}
      {layout === '75' && (
        <circle cx={x + w - 5.5} cy={y + 5.2} r="2.2" fill="#C8A559" stroke="#1F2937" strokeWidth="0.8" />
      )}
      {hasNumpad && (
        <rect x={x + w - 10.5} y={y + 3.5} width="7" height={h - 7} rx="1.5" fill="#8C97A6" />
      )}
      {layout === 'tkl' && (
        <rect x={x + w - 7.5} y={y + 3.5} width="4" height={h - 7} rx="1" fill="#8C97A6" />
      )}
    </svg>
  );
}

export function CaseIsoSvg({ color, opacity = 1, size = 50 }: { color: string; opacity?: number; size?: number }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 64 50" fill="none" aria-hidden="true">
      <ellipse cx="32" cy="42" rx="22" ry="5" fill="rgba(17,24,39,0.08)" />
      <g opacity={opacity}>
        <path d="M8 23L32 11L56 23L32 35Z" fill={color} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M8 23L32 35L32 41L8 29Z" fill={color} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M56 23L32 35L32 41L56 29Z" fill={color} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M16 23L32 15L48 23L32 31Z" fill="rgba(17,24,39,0.18)" stroke="#1F2937" strokeWidth="0.9" />
      </g>
    </svg>
  );
}

export function PlateIsoSvg({ color, opacity = 1, size = 50 }: { color: string; opacity?: number; size?: number }) {
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 64 46" fill="none" aria-hidden="true">
      <g opacity={opacity}>
        <path d="M8 24L32 12L56 24L32 36Z" fill={color} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M8 24L32 36L32 39L8 27Z" fill={color} stroke="#1F2937" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M56 24L32 36L32 39L56 27Z" fill={color} stroke="#1F2937" strokeWidth="1.1" strokeLinejoin="round" />
        {/* Cutout grid hint */}
        {[22, 28, 34, 40].map((cx) => (
          <circle key={cx} cx={cx} cy={24} r="1.4" fill="rgba(17,24,39,0.32)" />
        ))}
      </g>
    </svg>
  );
}

export function FoamIsoSvg({ color, size = 46 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 64 46" fill="none" aria-hidden="true">
      <path d="M10 22L32 11L54 22L32 33Z" fill={color} stroke="#1F2937" strokeWidth="1.15" strokeLinejoin="round" />
      <path d="M10 22L32 33L32 38L10 27Z" fill={color} stroke="#1F2937" strokeWidth="1.15" strokeLinejoin="round" />
      <path d="M54 22L32 33L32 38L54 27Z" fill={color} stroke="#1F2937" strokeWidth="1.15" strokeLinejoin="round" />
      <circle cx="24" cy="22" r="1" fill="rgba(255,255,255,0.35)" />
      <circle cx="32" cy="19" r="1" fill="rgba(255,255,255,0.35)" />
      <circle cx="38" cy="24" r="1" fill="rgba(255,255,255,0.35)" />
    </svg>
  );
}

export function StabIsoSvg({ mod, size = 50 }: { mod: StabilizerMod; size?: number }) {
  const body = mod === 'holee' ? '#26292E' : mod === 'lubed' ? '#4B5563' : '#CBD2DA';
  const wire = mod === 'stock' ? '#9CA3AF' : '#C8A559';
  return (
    <svg width={size} height={size * 0.76} viewBox="0 0 64 48" fill="none" aria-hidden="true">
      <path d="M15 30L49 30" stroke={wire} strokeWidth="2.8" strokeLinecap="round" />
      <rect x="11" y="16" width="12" height="20" rx="2.5" fill={body} stroke="#1F2937" strokeWidth="1.15" />
      <rect x="41" y="16" width="12" height="20" rx="2.5" fill={body} stroke="#1F2937" strokeWidth="1.15" />
      {mod === 'holee' && (
        <>
          <rect x="13" y="13" width="8" height="4" rx="1" fill="#E09A94" stroke="#1F2937" strokeWidth="0.9" />
          <rect x="43" y="13" width="8" height="4" rx="1" fill="#E09A94" stroke="#1F2937" strokeWidth="0.9" />
        </>
      )}
    </svg>
  );
}

export function KeycapProfileIsoSvg({ profile, size = 46 }: { profile: KeycapProfile; size?: number }) {
  const paths: Record<KeycapProfile, string> = {
    cherry: 'M12 34L17 18L47 21L52 34Z',
    oem: 'M12 35L17 14L47 17L52 35Z',
    sa: 'M12 36L19 9C27 12 37 12 45 9L52 36Z',
    xda: 'M11 33L16 19L48 19L53 33Z',
    'low-profile': 'M10 34L14 26L50 26L54 34Z',
  };
  return (
    <svg width={size} height={size * 0.76} viewBox="0 0 64 46" fill="none" aria-hidden="true">
      <path d={paths[profile]} fill="#E9ECEF" stroke="#1F2937" strokeWidth="1.4" strokeLinejoin="round" />
      {profile !== 'low-profile' && (
        <path d="M18 19C26 22 38 22 46 19" stroke="#1F2937" strokeWidth="1" strokeOpacity="0.4" />
      )}
    </svg>
  );
}

export function ArtisanIsoSvg({ id, size = 42 }: { id: ArtisanId; size?: number }) {
  if (id === 'resin-koi') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="10" y="10" width="28" height="28" rx="6" fill="#C9EDF7" stroke="#1F2937" strokeWidth="1.2" />
        <path d="M18 28C22 18 28 16 32 22C28 24 24 27 18 28Z" fill="#EE6C4D" />
      </svg>
    );
  }
  if (id === 'brass-paw') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="10" y="10" width="28" height="28" rx="6" fill="#C8A252" stroke="#1F2937" strokeWidth="1.2" />
        <circle cx="24" cy="28" r="5" fill="#E6B2B8" />
        <circle cx="17.5" cy="21" r="2.6" fill="#E6B2B8" />
        <circle cx="24" cy="18.5" r="2.6" fill="#E6B2B8" />
        <circle cx="30.5" cy="21" r="2.6" fill="#E6B2B8" />
      </svg>
    );
  }
  if (id === 'titanium-geo') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="10" y="10" width="28" height="28" rx="6" fill="#586372" stroke="#1F2937" strokeWidth="1.2" />
        <polygon points="24,13 33,24 24,35 15,24" fill="#9BB1C4" stroke="#1F2937" strokeWidth="1" />
      </svg>
    );
  }
  if (id === 'obsidian-peak') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="10" y="10" width="28" height="28" rx="6" fill="#21242A" stroke="#1F2937" strokeWidth="1.2" />
        <polygon points="24,14 34,33 14,33" fill="#434A57" />
        <polygon points="24,14 28,22 20,22" fill="#ECEEF2" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="10" y="10" width="28" height="28" rx="6" fill="#ECEEF2" stroke="#1F2937" strokeWidth="1.2" />
      <text x="24" y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1F2937">ESC</text>
    </svg>
  );
}

export function DeskmatIsoSvg({ material, color, size = 44 }: { material: DeskmatMaterial; color: string; size?: number }) {
  if (material === 'none') {
    return (
      <svg width={size} height={size * 0.65} viewBox="0 0 56 36" fill="none" aria-hidden="true">
        <rect x="6" y="7" width="44" height="22" rx="5" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.2" strokeDasharray="3 3" />
        <rect x="15" y="13" width="26" height="10" rx="2.5" fill="currentColor" fillOpacity="0.16" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size * 0.65} viewBox="0 0 56 36" fill="none" aria-hidden="true">
      <rect x="4" y="6" width="48" height="24" rx="4" fill={color} stroke="#1F2937" strokeWidth="1.2" />
      {material === 'glass' && (
        <path d="M10 26L22 10M24 26L36 10" stroke="rgba(255,255,255,0.55)" strokeWidth="2" strokeLinecap="round" />
      )}
      {material === 'wood-desk' && (
        <path d="M8 14H48M8 21H48" stroke="rgba(40,20,10,0.22)" strokeWidth="1" />
      )}
      {(material === 'cloth' || material === 'felt') && (
        <rect x="7" y="9" width="42" height="18" rx="2.5" stroke="rgba(17,24,39,0.2)" strokeWidth="1" strokeDasharray="2 2" />
      )}
    </svg>
  );
}
