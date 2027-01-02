import { useState } from 'react';
import { ARTISANS, KEYCAP_COLORWAYS, KEYCAP_MATERIALS, KEYCAP_PROFILES, LEGEND_STYLES } from '../../data/catalog';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { ArtisanArt, CapTrioArt, KeycapMaterialArt, KeycapProfileArt, LegendStyleArt } from '../art/PartArt';
import { Section, Segmented, Swatches, Tile, TileGrid, Toggle } from '../ui';

const ZONES = [
  { id: 'alpha', label: 'Letters' },
  { id: 'modifier', label: 'Modifiers' },
  { id: 'accent', label: 'Accents' },
  { id: 'space', label: 'Spacebar' },
  { id: 'legend', label: 'Legends' },
] as const;

const TONES = [
  { id: 'Light', label: 'Light' },
  { id: 'Dark', label: 'Dark' },
  { id: 'Color', label: 'Colorful' },
  { id: 'Gradient', label: 'Fades' },
] as const;

const PAINT = ['#DF6D5B', '#D89A94', '#FBBF24', '#5C705C', '#8CC0DE', '#3E5C8A', '#1D1D1F', '#F5F5F2'];

export function KeycapsPanel() {
  const keycaps = useKeyboardStore((s) => s.config.keycaps);
  const formFactor = useKeyboardStore((s) => s.config.formFactor);
  const paintMode = useKeyboardStore((s) => s.paintMode);
  const paintTool = useKeyboardStore((s) => s.paintTool);
  const paintColor = useKeyboardStore((s) => s.paintColor);
  const store = useKeyboardStore.getState();
  const profiles = KEYCAP_PROFILES.filter((p) => p.formFactor === formFactor);
  const profile = KEYCAP_PROFILES.find((p) => p.id === keycaps.profile) ?? KEYCAP_PROFILES[0];
  const painted = Object.keys(keycaps.perKeyColors).length;
  const [tone, setTone] = useState(() => KEYCAP_COLORWAYS.find((c) => c.id === keycaps.colorwayId)?.tone ?? 'Light');

  return (
    <>
      <Section title="Colors">
        <Segmented label="Colorway group" options={TONES} value={tone} onChange={setTone} />
        <TileGrid>
          {KEYCAP_COLORWAYS.filter((c) => c.tone === tone).map((c) => (
            <Tile key={c.id} label={c.name} selected={c.id === keycaps.colorwayId} onClick={() => store.setColorway(c.id)}>
              <CapTrioArt colors={c.colors} size={74} />
            </Tile>
          ))}
        </TileGrid>
        <div className="flex justify-between pt-1">
          {ZONES.map((z) => (
            <label key={z.id} className="relative flex flex-col items-center gap-1.5 text-[11px] text-muted hover:text-ink">
              <span className="h-[22px] w-[22px] rounded-full shadow-[inset_0_0_0_1px_rgb(128_128_128/0.35)]" style={{ backgroundColor: keycaps.colors[z.id] }} />
              {z.label}
              <input
                type="color"
                aria-label={`${z.label} color`}
                value={keycaps.colors[z.id]}
                onChange={(e) => store.setKeycapColor(z.id, e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>
          ))}
        </div>
      </Section>

      <Section
        title="Paint single keys"
        action={
          painted > 0 && (
            <button type="button" onClick={store.clearPaintedKeys} className="text-[12px] text-muted underline decoration-line underline-offset-4 hover:text-ink">
              Clear {painted} {painted === 1 ? 'key' : 'keys'}
            </button>
          )
        }
      >
        <Toggle label="Paint mode" detail="Click or drag across the keyboard" checked={paintMode} onChange={store.setPaintMode} />
        {paintMode && (
          <div className="space-y-3">
            <Segmented
              label="Paint tool"
              options={[
                { id: 'brush', label: 'Paint' },
                { id: 'eraser', label: 'Erase' },
              ]}
              value={paintTool}
              onChange={store.setPaintTool}
            />
            {paintTool === 'brush' && <Swatches label="Paint color" colors={PAINT} value={paintColor} onChange={store.setPaintColor} />}
          </div>
        )}
      </Section>

      <Section title="Shape" note={`${profile.heightNote}. ${profile.soundNote}`}>
          <TileGrid cols={2}>
            {profiles.map((p) => (
              <Tile key={p.id} label={p.name} selected={p.id === keycaps.profile} onClick={() => store.setKeycapProfile(p.id)}>
                <KeycapProfileArt profile={p.id} size={104} />
              </Tile>
            ))}
          </TileGrid>
      </Section>

      <Section title="Material" note={KEYCAP_MATERIALS.find((m) => m.id === keycaps.material)?.soundNote}>
        <TileGrid>
          {KEYCAP_MATERIALS.map((m) => (
            <Tile key={m.id} label={m.name} selected={m.id === keycaps.material} onClick={() => store.setKeycapMaterial(m.id)}>
              <KeycapMaterialArt material={m.id} color={keycaps.colors.accent} size={64} />
            </Tile>
          ))}
        </TileGrid>
      </Section>

      <Section title="Legends">
        <TileGrid>
          {LEGEND_STYLES.map((l) => (
            <Tile key={l.id} label={l.name} selected={l.id === keycaps.legendStyle} onClick={() => store.setLegendStyle(l.id)}>
              <LegendStyleArt style={l.id} size={44} />
            </Tile>
          ))}
        </TileGrid>
        <Segmented
          label="Legend system"
          options={[
            { id: 'mac', label: 'Mac' },
            { id: 'win', label: 'Windows' },
          ]}
          value={keycaps.osLegends}
          onChange={store.setOsLegends}
        />
      </Section>

      <Section title="Escape key" note={ARTISANS.find((a) => a.id === keycaps.artisan)?.materialNote}>
        <TileGrid cols={2}>
          {ARTISANS.map((a) => (
            <Tile key={a.id} label={a.name} selected={a.id === keycaps.artisan} onClick={() => store.setArtisan(a.id)}>
              <ArtisanArt id={a.id} color={keycaps.colors.accent} legend={keycaps.colors.legend} size={104} />
            </Tile>
          ))}
        </TileGrid>
      </Section>
    </>
  );
}
