import { computeAcousticProfile } from '../audio/acousticProfile';
import { getSwitchById, PLATES } from '../data/catalog';
import { getKeyWorldTransform, getLayoutGeometry } from '../data/layouts';
import { KeyboardConfig } from '../types/keyboard';

export function renderSpecCardDataUrl(config: KeyboardConfig): string {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const sw = getSwitchById(config.switch.id);
  const plateSpec = PLATES.find((p) => p.id === config.plate);
  const profile = computeAcousticProfile(config);
  const layout = getLayoutGeometry(config.layout, config.hasKnob);

  // Clean Apple Studio background
  ctx.fillStyle = '#F5F5F7';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 40, 40, W - 80, H - 80, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const sf = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Plus Jakarta Sans", "Inter", sans-serif';

  ctx.fillStyle = '#86868B';
  ctx.font = `600 13px ${sf}`;
  ctx.fillText('KEEBSIM · BUILD SPECIFICATION', 88, 102);

  ctx.fillStyle = '#1D1D1F';
  ctx.font = `700 46px ${sf}`;
  ctx.fillText(config.name || 'Custom Keyboard', 88, 158);

  // Apple Blue descriptor pill
  ctx.fillStyle = '#0071E3';
  roundRect(ctx, 88, 184, 210, 36, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 15px ${sf}`;
  ctx.textAlign = 'center';
  ctx.fillText(profile.descriptor, 193, 207);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#515154';
  ctx.font = '500 15px "SF Mono", "JetBrains Mono", monospace';
  ctx.fillText(
    `~${profile.estimatedPeakHz} Hz · ${(profile.estimatedWeightG / 1000).toFixed(2)} kg · ${config.layout.toUpperCase()}${config.formFactor === 'low-profile' ? ' Low-Profile' : ''}`,
    316,
    207
  );

  // Top-down colorway preview (supports split & rotated ergonomic sections)
  const kbX = 88;
  const kbY = 258;
  const maxKbW = 540;
  const maxKbH = 230;
  const u = Math.min(28, maxKbW / (layout.totalWidth + 1.2), maxKbH / (layout.totalDepth + 1.2));
  const kbW = (layout.totalWidth + 0.8) * u;
  const kbH = (layout.totalDepth + 0.8) * u;
  const centerX = kbX + kbW / 2;
  const centerY = kbY + kbH / 2;

  if (!layout.isSplit) {
    ctx.fillStyle = config.case.color;
    roundRect(ctx, kbX, kbY, kbW, kbH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    for (const sec of layout.sections) {
      ctx.save();
      ctx.translate(centerX + sec.offsetX * u, centerY + sec.offsetZ * u);
      ctx.rotate(-sec.yaw);
      ctx.fillStyle = config.case.color;
      roundRect(
        ctx,
        (-(sec.width + 0.5) / 2) * u,
        (-(sec.depth + 0.5) / 2) * u,
        (sec.width + 0.5) * u,
        (sec.depth + 0.5) * u,
        10
      );
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const k of layout.keys) {
    const custom = config.keycaps.perKeyColors[k.code];
    const fill =
      custom ??
      (k.zone === 'space'
        ? config.keycaps.colors.space
        : k.zone === 'accent'
          ? config.keycaps.colors.accent
          : k.zone === 'modifier'
            ? config.keycaps.colors.modifier
            : config.keycaps.colors.alpha);
    const t = getKeyWorldTransform(k, layout.sections);
    ctx.save();
    ctx.translate(centerX + t.x * u, centerY + t.z * u);
    ctx.rotate(-t.rotY);
    ctx.fillStyle = fill;
    roundRect(
      ctx,
      -(k.width * u - 2) / 2,
      -(k.height * u - 2) / 2,
      k.width * u - 2,
      k.height * u - 2,
      3.5
    );
    ctx.fill();
    ctx.restore();
  }

  // Acoustic Signature meters
  const sx = 688;
  const sy = 102;
  ctx.fillStyle = '#86868B';
  ctx.font = `600 12px ${sf}`;
  ctx.fillText('ACOUSTIC SIGNATURE', sx, sy);

  const metrics: Array<[string, number]> = [
    ['Thock', profile.scores.thock],
    ['Clack', profile.scores.clack],
    ['Creamy', profile.scores.creamy],
    ['Poppy', profile.scores.poppy],
    ['Quiet', profile.scores.quiet],
  ];
  metrics.forEach(([label, val], idx) => {
    const my = sy + 26 + idx * 32;
    ctx.fillStyle = '#1D1D1F';
    ctx.font = `500 14px ${sf}`;
    ctx.fillText(label, sx, my + 11);

    const barX = sx + 78;
    const barW = 294;
    ctx.fillStyle = '#E5E5EA';
    roundRect(ctx, barX, my + 2, barW, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#1D1D1F';
    roundRect(ctx, barX, my + 2, Math.max(8, (barW * val) / 100), 8, 4);
    ctx.fill();

    ctx.fillStyle = '#515154';
    ctx.font = '500 13px "SF Mono", "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(String(val), sx + 422, my + 11);
    ctx.textAlign = 'left';
  });

  const modsList = [
    config.mods.caseFoam !== 'none' ? `${config.mods.caseFoam.toUpperCase()} foam` : null,
    config.mods.plateFoam ? 'Plate foam' : null,
    config.mods.peSwitchPad ? 'PE pad' : null,
    config.mods.tapeModLayers > 0 ? `Tape ${config.mods.tapeModLayers}L` : null,
    config.mods.forceBreak ? 'Force break' : null,
  ].filter(Boolean);

  const rows: Array<[string, string]> = [
    ['Case & Mount', `${capitalize(config.case.material)} · ${capitalize(config.case.mount)}`],
    ['Plate', plateSpec?.name ?? capitalize(config.plate)],
    ['Switches', `${sw.shortName}${config.switch.lubed ? ' · Lubed' : ''}${config.switch.filmed ? ' · Filmed' : ''}`],
    ['Stabilizers', capitalize(config.stabilizers)],
    ['Mods', modsList.length ? modsList.join(', ') : 'Stock (no foam)'],
    ['Keycaps', `${config.keycaps.profile.toUpperCase()} ${config.keycaps.material.toUpperCase()} · ${config.keycaps.osLegends.toUpperCase()}`],
  ];

  const ryStart = 318;
  rows.forEach(([k, v], i) => {
    const y = ryStart + i * 38;
    ctx.fillStyle = '#86868B';
    ctx.font = `500 13.5px ${sf}`;
    ctx.fillText(k, sx, y);
    ctx.fillStyle = '#1D1D1F';
    ctx.font = `600 15px ${sf}`;
    ctx.fillText(v, sx + 124, y);
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.beginPath();
    ctx.moveTo(sx, y + 12);
    ctx.lineTo(sx + 422, y + 12);
    ctx.stroke();
  });

  if (profile.insights[0]) {
    ctx.fillStyle = '#515154';
    ctx.font = `500 13.5px ${sf}`;
    ctx.fillText(`• ${profile.insights[0]}`, 88, H - 96);
  }

  ctx.fillStyle = '#86868B';
  ctx.font = `500 12.5px ${sf}`;
  ctx.fillText('Designed with KeebSim · 3D Mechanical Keyboard Mod Simulator', 88, H - 64);

  return canvas.toDataURL('image/png');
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
