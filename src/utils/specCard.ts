import { ALICE_OUTLINE, offsetOutline } from '../scene/geometries';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { CASE_MATERIALS, getSwitchById, KEYCAP_MATERIALS, KEYCAP_PROFILES, PLATES, WALNUT } from '../data/catalog';
import { getKeyWorldTransform, sectionToWorld, getLayoutGeometry } from '../data/layouts';
import { KeyboardConfig, LayoutGeometry } from '../types/keyboard';

const FONT = '"Instrument Sans Variable", system-ui, sans-serif';
const INK = '#17181A';
const MUTED = '#6A6E75';

/** The image people post: the board big and centred, its sound as the headline, its parts below. */
export function renderSpecCardDataUrl(config: KeyboardConfig): string {
  const W = 1200;
  const H = 630;
  const SCALE = 2;
  const M = 72;
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SCALE, SCALE);

  const sw = getSwitchById(config.switch.id);
  const plate = PLATES.find((p) => p.id === config.plate);
  const caseMaterial = CASE_MATERIALS.find((m) => m.id === config.case.material);
  const profile = computeAcousticProfile(config);
  const layout = getLayoutGeometry(config.layout, config.hasKnob);

  ctx.fillStyle = '#E9EAEC';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = INK;
  ctx.font = `600 44px ${FONT}`;
  ctx.letterSpacing = '-1px';
  ctx.fillText(fit(ctx, config.name || 'Custom keyboard', 720), M, 104);
  ctx.textAlign = 'right';
  ctx.font = `500 22px ${FONT}`;
  ctx.letterSpacing = '0px';
  ctx.fillText(profile.descriptor, W - M, 102);
  ctx.textAlign = 'left';

  drawBoard(ctx, config, layout, W / 2, 302, W - M * 2, 290);

  const mods = [
    config.mods.caseFoam !== 'none' && 'case foam',
    config.mods.plateFoam && 'plate foam',
    config.mods.peSwitchPad && 'PE pad',
    config.mods.tapeModLayers > 0 && 'tape',
    config.mods.forceBreak && 'force break',
  ].filter(Boolean) as string[];
  const tuned = [config.switch.lubed && 'lubed', config.switch.filmed && 'filmed'].filter(Boolean).join(', ');

  const columns: Array<[string, string, string]> = [
    ['Switches', sw.shortName, tuned || sw.type],
    ['Case', caseMaterial?.name ?? config.case.material, `${capitalize(config.case.mount)} mount`],
    ['Plate', (plate?.name ?? config.plate).replace(/ \(.*\)|Sandblasted /, ''), plate?.stiffness ?? ''],
    ['Keycaps', capName(config), KEYCAP_MATERIALS.find((m) => m.id === config.keycaps.material)?.name ?? ''],
    ['Mods', mods.length ? `${mods.length} fitted` : 'None', mods.slice(0, 2).join(', ')],
  ];
  const colW = (W - M * 2) / columns.length;
  columns.forEach(([label, value, detail], i) => {
    const x = M + i * colW;
    ctx.fillStyle = MUTED;
    ctx.font = `400 16px ${FONT}`;
    ctx.fillText(label, x, 508);
    ctx.fillText(fit(ctx, detail, colW - 20), x, 560);
    ctx.fillStyle = INK;
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText(fit(ctx, value, colW - 20), x, 535);
  });

  return canvas.toDataURL('image/png');
}

const capName = (config: KeyboardConfig) =>
  KEYCAP_PROFILES.find((p) => p.id === config.keycaps.profile)?.name ?? config.keycaps.profile;

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  config: KeyboardConfig,
  layout: LayoutGeometry,
  cx: number,
  cy: number,
  maxW: number,
  maxH: number
) {
  const pad = 0.9;
  const u = Math.min(64, maxW / (layout.totalWidth + pad), maxH / (layout.totalDepth + pad));
  const { colors, perKeyColors } = config.keycaps;
  const caseColor = config.case.material === 'wood' ? WALNUT : config.case.color;

  const cases = layout.isAlice
    ? [{ offsetX: 0, offsetZ: 0, yaw: 0, outline: ALICE_OUTLINE }]
    : layout.sections.map((s) => ({
        ...s,
        outline: s.outline ?? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]): [number, number] => [(x * s.width) / 2, (y * s.depth) / 2]),
      }));
  for (const s of cases) {
    ctx.save();
    ctx.translate(cx + s.offsetX * u, cy + s.offsetZ * u);
    ctx.rotate(-s.yaw);
    const fill = (grow: number, r: number, style: string) => {
      const pts = offsetOutline(s.outline, grow).map(([x, y]) => [x * u, y * u]);
      const last = pts[pts.length - 1];
      ctx.beginPath();
      ctx.moveTo((last[0] + pts[0][0]) / 2, (last[1] + pts[0][1]) / 2);
      pts.forEach((p, i) => {
        const next = pts[(i + 1) % pts.length];
        ctx.arcTo(p[0], p[1], next[0], next[1], Math.min(r * u, Math.hypot(next[0] - p[0], next[1] - p[1]) / 3));
      });
      ctx.closePath();
      ctx.fillStyle = style;
      ctx.fill();
    };
    ctx.shadowColor = 'rgba(20,22,28,0.28)';
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = 36;
    fill(pad / 2, 0.34, caseColor);
    ctx.shadowColor = 'transparent';
    fill(pad / 2 - 0.38, 0.14, 'rgba(0,0,0,0.42)');
    ctx.restore();
  }

  for (const k of layout.keys) {
    const color = perKeyColors[k.code] ?? (k.zone === 'modifier' ? colors.modifier : k.zone === 'accent' ? colors.accent : k.zone === 'space' ? colors.space : colors.alpha);
    const t = getKeyWorldTransform(k, layout.sections);
    const w = k.width * u - u * 0.06;
    const h = k.height * u - u * 0.06;
    ctx.save();
    ctx.translate(cx + t.x * u, cy + t.z * u);
    ctx.rotate(-t.rotY);
    ctx.fillStyle = color;
    roundRect(ctx, -w / 2, -h / 2, w, h, u * 0.1);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, -w / 2 + u * 0.12, -h / 2 + u * 0.06, w - u * 0.24, h - u * 0.26, u * 0.1);
    ctx.fill();
    ctx.restore();
  }

  for (const s of layout.sections) {
    if (!s.knobPos) continue;
    ctx.fillStyle = caseColor;
    ctx.beginPath();
    const knob = sectionToWorld(s, s.knobPos);
    ctx.arc(cx + knob.x * u, cy + knob.z * u, u * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
}

function capitalize(s: string): string {
  return s
    .split('-')
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ''))
    .join(' ');
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
