import { ArtisanId, DeskmatMaterial, KeycapProfile, LayoutId, StabilizerMod } from '../types/keyboard';

export function SwitchIsoSvg({
  topColor,
  bottomColor,
  stemColor,
  opacity = 1,
  size = 54,
}: {
  topColor: string;
  bottomColor: string;
  stemColor: string;
  opacity?: number;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="32" cy="54" rx="18" ry="6" fill="rgba(17,24,39,0.08)" />
      {/* Bottom housing */}
      <g opacity={opacity}>
        <path d="M12 32L32 43L52 32L52 43L32 54L12 43Z" fill={bottomColor} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Top housing */}
        <path d="M12 24L32 13L52 24L32 35Z" fill={topColor} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M12 24L32 35L32 43L12 32Z" fill={topColor} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M52 24L32 35L32 43L52 32Z" fill={bottomColor} stroke="#1F2937" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Inner highlight rim */}
        <path d="M18 24L32 16.5L46 24L32 31.5Z" fill="rgba(255,255,255,0.16)" stroke="rgba(31,41,55,0.35)" strokeWidth="0.9" />
      </g>
      {/* Side latch tabs */}
      <path d="M21 37L24 39L24 44L21 42Z" fill="#1F2937" opacity="0.28" />
      <path d="M43 37L40 39L40 44L43 42Z" fill="#1F2937" opacity="0.28" />
      {/* Stem collar */}
      <path d="M26 20L32 17L38 20L38 25L32 28L26 25Z" fill={stemColor} stroke="#1F2937" strokeWidth="1.1" strokeLinejoin="round" />
      {/* Cross stem top */}
      <path d="M28.5 16L31 14.8L31 11.8L33 11.8L33 14.8L35.5 16L35.5 18L33 19.2L33 22L31 22L31 19.2L28.5 18Z" fill={stemColor} stroke="#1F2937" strokeWidth="1.05" strokeLinejoin="round" />
    </svg>
  );
}

export function LayoutIsoSvg({ layout, size = 58 }: { layout: LayoutId; size?: number }) {
  const widthMap: Record<LayoutId, number> = {
    '60': 38,
    '65': 42,
    '75': 44,
    tkl: 49,
    '96': 52,
    '100': 56,
  };
  const w = widthMap[layout];
  const x = (64 - w) / 2;
  const hasFRow = layout === '75' || layout === 'tkl' || layout === '96' || layout === '100';
  const hasNumpad = layout === '96' || layout === '100';
  const h = hasFRow ? 24 : 20;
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
  };
  return (
    <svg width={size} height={size * 0.76} viewBox="0 0 64 46" fill="none" aria-hidden="true">
      <path d={paths[profile]} fill="#E9ECEF" stroke="#1F2937" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M18 19C26 22 38 22 46 19" stroke="#1F2937" strokeWidth="1" strokeOpacity="0.4" />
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
