import { useEffect } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Keyboard,
  Layers,
  LayoutGrid,
  Paintbrush,
  Sliders,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  ARTISANS,
  CASE_COLOR_SWATCHES,
  CASE_FINISHES,
  CASE_FOAMS,
  CASE_MATERIALS,
  DESKMAT_COLORS,
  DESKMAT_MATERIALS,
  KEYCAP_COLORWAYS,
  KEYCAP_MATERIALS,
  KEYCAP_PROFILES,
  LEGEND_STYLES,
  MOUNT_STYLES,
  PLATES,
  RGB_SWATCHES,
  STABILIZER_OPTIONS,
  SWITCHES,
} from '../data/catalog';
import { LAYOUT_OPTIONS } from '../data/layouts';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { CustomizerTab, RgbMode, TapeModLayers } from '../types/keyboard';
import {
  ArtisanIsoSvg,
  CaseIsoSvg,
  DeskmatIsoSvg,
  FoamIsoSvg,
  KeycapProfileIsoSvg,
  LayoutIsoSvg,
  PlateIsoSvg,
  StabIsoSvg,
  SwitchIsoSvg,
} from './IsometricIcons';

const TABS: Array<{ id: CustomizerTab; label: string; icon: typeof Layers }> = [
  { id: 'switches', label: 'Switches', icon: Sliders },
  { id: 'layout', label: 'Layout', icon: LayoutGrid },
  { id: 'case', label: 'Case', icon: Box },
  { id: 'plate', label: 'Plate', icon: Layers },
  { id: 'mods', label: 'Mods', icon: Wrench },
  { id: 'stabilizers', label: 'Stabs', icon: Sliders },
  { id: 'keycaps', label: 'Keycaps', icon: Keyboard },
  { id: 'rgb-desk', label: 'RGB & Desk', icon: Sparkles },
];

const RGB_MODES: Array<{ id: RgbMode; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'static', label: 'Static' },
  { id: 'breathing', label: 'Breath' },
  { id: 'rainbow', label: 'Rainbow' },
  { id: 'reactive', label: 'Reactive' },
];

function ToggleRow({
  label,
  subtitle,
  checked,
  onChange,
}: {
  label: string;
  subtitle: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] hover:border-[var(--border-strong)] transition cursor-pointer text-left"
    >
      <div className="min-w-0">
        <div className="text-[12.5px] font-semibold text-[var(--text)]">{label}</div>
        <div className="text-[11px] text-[var(--text-muted)] truncate">{subtitle}</div>
      </div>
      <div
        className={`relative w-9 h-5 rounded-full shrink-0 transition-colors ${
          checked ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
        }`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 rounded-full bg-[var(--surface-solid)] shadow-xs transition-all ${
            checked ? 'left-4.5' : 'left-0.5'
          }`}
        />
      </div>
    </button>
  );
}

function ColorSwatchStrip({
  colors,
  activeColor,
  onSelect,
}: {
  colors: string[];
  activeColor: string;
  onSelect: (c: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {colors.map((hex) => (
        <button
          key={hex}
          type="button"
          onClick={() => onSelect(hex)}
          aria-label={`Select color ${hex}`}
          className={`w-6 h-6 rounded-full border transition cursor-pointer ${
            activeColor.toLowerCase() === hex.toLowerCase()
              ? 'ring-2 ring-[var(--text)] ring-offset-2 ring-offset-[var(--surface-solid)] scale-105'
              : 'border-black/15 hover:scale-105'
          }`}
          style={{ backgroundColor: hex }}
        />
      ))}
      <label
        className="w-6 h-6 rounded-full border border-dashed border-[var(--border-strong)] flex items-center justify-center text-[11px] text-[var(--text-muted)] cursor-pointer hover:text-[var(--text)]"
        title="Custom color"
      >
        +
        <input
          type="color"
          value={activeColor}
          onChange={(e) => onSelect(e.target.value)}
          className="sr-only"
        />
      </label>
    </div>
  );
}

export function LeftRail() {
  const uiMode = useKeyboardStore((s) => s.uiMode);
  const activeTab = useKeyboardStore((s) => s.activeTab);
  const config = useKeyboardStore((s) => s.config);
  const paintMode = useKeyboardStore((s) => s.paintMode);
  const paintColor = useKeyboardStore((s) => s.paintColor);
  const mobileDrawerOpen = useKeyboardStore((s) => s.mobileDrawerOpen);

  const setActiveTab = useKeyboardStore((s) => s.setActiveTab);
  const setLayout = useKeyboardStore((s) => s.setLayout);
  const setHasKnob = useKeyboardStore((s) => s.setHasKnob);
  const setCase = useKeyboardStore((s) => s.setCase);
  const setCaseMaterial = useKeyboardStore((s) => s.setCaseMaterial);
  const setCaseFinish = useKeyboardStore((s) => s.setCaseFinish);
  const setMountStyle = useKeyboardStore((s) => s.setMountStyle);
  const setPlate = useKeyboardStore((s) => s.setPlate);
  const setMods = useKeyboardStore((s) => s.setMods);
  const setCaseFoam = useKeyboardStore((s) => s.setCaseFoam);
  const setTapeModLayers = useKeyboardStore((s) => s.setTapeModLayers);
  const setSwitchId = useKeyboardStore((s) => s.setSwitchId);
  const setSwitchMod = useKeyboardStore((s) => s.setSwitchMod);
  const setStabilizers = useKeyboardStore((s) => s.setStabilizers);
  const setKeycapProfile = useKeyboardStore((s) => s.setKeycapProfile);
  const setKeycapMaterial = useKeyboardStore((s) => s.setKeycapMaterial);
  const setColorway = useKeyboardStore((s) => s.setColorway);
  const setKeycapColor = useKeyboardStore((s) => s.setKeycapColor);
  const setLegendStyle = useKeyboardStore((s) => s.setLegendStyle);
  const setArtisan = useKeyboardStore((s) => s.setArtisan);
  const setPaintMode = useKeyboardStore((s) => s.setPaintMode);
  const setPaintColor = useKeyboardStore((s) => s.setPaintColor);
  const clearPaintedKeys = useKeyboardStore((s) => s.clearPaintedKeys);
  const setRgb = useKeyboardStore((s) => s.setRgb);
  const setPerKeyRgbMode = useKeyboardStore((s) => s.setPerKeyRgbMode);
  const setUnderglowRgbMode = useKeyboardStore((s) => s.setUnderglowRgbMode);
  const setDeskmatMaterial = useKeyboardStore((s) => s.setDeskmatMaterial);
  const setDeskmat = useKeyboardStore((s) => s.setDeskmat);
  const setMobileDrawerOpen = useKeyboardStore((s) => s.setMobileDrawerOpen);

  // Tab key cycles switches when on the Switches tab (Typer's Guild nod!)
  useEffect(() => {
    if (uiMode !== 'build' || activeTab !== 'switches') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && !e.shiftKey && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        const idx = SWITCHES.findIndex((s) => s.id === config.switch.id);
        const next = SWITCHES[(idx + 1) % SWITCHES.length];
        setSwitchId(next.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [uiMode, activeTab, config.switch.id, setSwitchId]);

  if (uiMode === 'soundtest') return null;

  const panelBody = (
    <div className="flex flex-col h-full min-h-0">
      {/* Tab pills */}
      <div className="flex flex-wrap gap-1 p-2.5 border-b border-[var(--border)]">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              id={`tab-${t.id}`}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                active
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Icon className="w-3 h-3" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable tab content */}
      <div className="flex-1 overflow-y-auto keeb-scroll p-3 space-y-2.5">
        {activeTab === 'switches' && (
          <>
            <div className="flex items-center justify-between px-0.5 pb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Switch Archetypes
              </span>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--text-muted)] border border-[var(--border)]">
                Tab to cycle
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {SWITCHES.map((sw) => {
                const selected = config.switch.id === sw.id;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => setSwitchId(sw.id)}
                    className={`flex flex-col items-center p-2.5 rounded-2xl border transition text-center cursor-pointer ${
                      selected
                        ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-sm'
                        : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--surface-solid)]'
                    }`}
                  >
                    <SwitchIsoSvg
                      topColor={sw.housingTopColor}
                      bottomColor={sw.housingBottomColor}
                      stemColor={sw.stemColor}
                      opacity={sw.housingOpacity}
                      size={50}
                    />
                    <div className="mt-1 text-[11.5px] font-semibold text-[var(--text)] leading-tight">
                      {sw.shortName}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {sw.type} · {sw.bottomOutG}g
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Switch Mods
              </div>
              <ToggleRow
                label="Hand-Lubed (205g0)"
                subtitle="Smooths scratch & lowers pitch"
                checked={config.switch.lubed}
                onChange={(lubed) => setSwitchMod({ lubed })}
              />
              <ToggleRow
                label="Switch Films"
                subtitle="Tightens housing for deeper pop"
                checked={config.switch.filmed}
                onChange={(filmed) => setSwitchMod({ filmed })}
              />
            </div>
          </>
        )}

        {activeTab === 'layout' && (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
              ANSI Sizes
            </div>
            <div className="space-y-1.5">
              {LAYOUT_OPTIONS.map((opt) => {
                const selected = config.layout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLayout(opt.id)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border transition cursor-pointer text-left ${
                      selected
                        ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-sm'
                        : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <LayoutIsoSvg layout={opt.id} size={52} />
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[var(--text)]">
                        {opt.name}
                      </div>
                      <div className="text-[10.5px] text-[var(--text-muted)]">
                        {opt.keyCount} · {opt.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {config.layout === '75' && (
              <div className="pt-1">
                <ToggleRow
                  label="Rotary Media Knob"
                  subtitle="Click knob in 3D to test detents"
                  checked={config.hasKnob}
                  onChange={setHasKnob}
                />
              </div>
            )}
          </>
        )}

        {activeTab === 'case' && (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
              Case Material
            </div>
            <div className="space-y-1.5">
              {CASE_MATERIALS.map((mat) => {
                const selected = config.case.material === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => setCaseMaterial(mat.id)}
                    className={`w-full flex items-center gap-2.5 p-2 rounded-2xl border transition cursor-pointer text-left ${
                      selected
                        ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-sm'
                        : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <CaseIsoSvg
                      color={mat.id === 'wood' ? '#6D4C37' : config.case.color}
                      opacity={mat.opacity}
                      size={44}
                    />
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-[var(--text)]">{mat.name}</div>
                      <div className="text-[10.5px] text-[var(--text-muted)]">{mat.soundNote}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Case Color
              </div>
              <ColorSwatchStrip
                colors={CASE_COLOR_SWATCHES.map((s) => s.color)}
                activeColor={config.case.color}
                onSelect={(color) => setCase({ color })}
              />
            </div>

            <div className="pt-2 space-y-1.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Surface Finish
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CASE_FINISHES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCaseFinish(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                      config.case.finish === f.id
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-1.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Mounting Style
              </div>
              <div className="space-y-1.5">
                {MOUNT_STYLES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMountStyle(m.id)}
                    className={`w-full px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                      config.case.mount === m.id
                        ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-xs'
                        : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="text-[12px] font-semibold text-[var(--text)]">{m.name}</div>
                    <div className="text-[10.5px] text-[var(--text-muted)]">{m.soundNote}</div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'plate' && (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
              Switch Plate / Baseplate
            </div>
            <div className="space-y-1.5">
              {PLATES.map((p) => {
                const selected = config.plate === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlate(p.id)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-2xl border transition cursor-pointer text-left ${
                      selected
                        ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-sm'
                        : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <PlateIsoSvg color={p.color} opacity={p.opacity} size={46} />
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-[var(--text)]">{p.name}</div>
                      <div className="text-[10.5px] text-[var(--text-muted)]">
                        {p.stiffness} · {p.soundNote}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'mods' && (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
              Case Foam
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {CASE_FOAMS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCaseFoam(f.id)}
                  className={`flex flex-col items-center p-2 rounded-2xl border text-center transition cursor-pointer ${
                    config.mods.caseFoam === f.id
                      ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-xs'
                      : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                  }`}
                >
                  <FoamIsoSvg color={f.color} size={40} />
                  <div className="text-[11px] font-semibold text-[var(--text)] mt-0.5">{f.name.replace(' Case Foam', '')}</div>
                  <div className="text-[9.5px] text-[var(--text-muted)] leading-tight">{f.soundNote}</div>
                </button>
              ))}
            </div>

            <div className="pt-2 space-y-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Acoustic Layers
              </div>
              <ToggleRow
                label="Plate Foam"
                subtitle="Dampens hollow plate-to-base air"
                checked={config.mods.plateFoam}
                onChange={(plateFoam) => setMods({ plateFoam })}
              />
              <ToggleRow
                label="PE Switch Pad"
                subtitle="Iconic creamy, marbly mid-pop"
                checked={config.mods.peSwitchPad}
                onChange={(peSwitchPad) => setMods({ peSwitchPad })}
              />
              <ToggleRow
                label="Force Break Mod"
                subtitle="Silicone pads kill metallic case ping"
                checked={config.mods.forceBreak}
                onChange={(forceBreak) => setMods({ forceBreak })}
              />
            </div>

            <div className="pt-2 space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Tempest Tape Mod
                </span>
                <span className="text-[11px] font-mono-keeb font-semibold text-[var(--text)]">
                  {config.mods.tapeModLayers} {config.mods.tapeModLayers === 1 ? 'Layer' : 'Layers'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([0, 1, 2, 3] as TapeModLayers[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setTapeModLayers(l)}
                    className={`py-1.5 rounded-lg text-[11.5px] font-semibold border transition cursor-pointer ${
                      config.mods.tapeModLayers === l
                        ? 'bg-[#3B78B8] text-white border-transparent'
                        : 'border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {l === 0 ? 'Off' : `${l}L`}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'stabilizers' && (
          <>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
              Stabilizer Tuning
            </div>
            <p className="text-[11px] text-[var(--text-muted)] px-0.5 leading-relaxed">
              Tap <span className="font-semibold text-[var(--text)]">Spacebar</span>,{' '}
              <span className="font-semibold text-[var(--text)]">Enter</span>, or{' '}
              <span className="font-semibold text-[var(--text)]">Backspace</span> to hear wire rattle vanish.
            </p>
            <div className="space-y-2 pt-1">
              {STABILIZER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStabilizers(opt.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition cursor-pointer ${
                    config.stabilizers === opt.id
                      ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-sm'
                      : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                  }`}
                >
                  <StabIsoSvg mod={opt.id} size={46} />
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-[var(--text)]">{opt.name}</div>
                    <div className="text-[10.5px] font-medium text-[var(--text-muted)]">{opt.soundNote}</div>
                    <div className="text-[10px] text-[var(--text-subtle)] mt-0.5 leading-snug">{opt.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {activeTab === 'keycaps' && (
          <>
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
              Profile
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {KEYCAP_PROFILES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setKeycapProfile(p.id)}
                  className={`flex flex-col items-center p-2 rounded-xl border transition cursor-pointer ${
                    config.keycaps.profile === p.id
                      ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-xs'
                      : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                  }`}
                >
                  <KeycapProfileIsoSvg profile={p.id} size={36} />
                  <span className="text-[11.5px] font-semibold text-[var(--text)]">{p.name}</span>
                  <span className="text-[9.5px] text-[var(--text-muted)]">{p.heightNote}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {KEYCAP_MATERIALS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setKeycapMaterial(m.id)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    config.keycaps.material === m.id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                >
                  {m.id.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="pt-2 space-y-1.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Legend Style
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {LEGEND_STYLES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLegendStyle(l.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                      config.keycaps.legendStyle === l.id
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'border-[var(--border)] text-[var(--text-muted)]'
                    }`}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-1.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Colorway Presets
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {KEYCAP_COLORWAYS.map((cw) => (
                  <button
                    key={cw.id}
                    type="button"
                    onClick={() => setColorway(cw.id)}
                    className={`flex flex-col gap-1 p-2 rounded-xl border text-left transition cursor-pointer ${
                      config.keycaps.colorwayId === cw.id
                        ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-xs'
                        : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex gap-1">
                      <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: cw.colors.alpha }} />
                      <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: cw.colors.modifier }} />
                      <span className="w-3.5 h-3.5 rounded-full border border-black/10" style={{ backgroundColor: cw.colors.accent }} />
                    </div>
                    <span className="text-[11px] font-semibold text-[var(--text)] truncate">{cw.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Zone Colors
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['alpha', 'modifier', 'accent', 'space'] as const).map((zone) => (
                  <label
                    key={zone}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] cursor-pointer"
                  >
                    <span className="text-[11px] font-semibold capitalize text-[var(--text)]">
                      {zone}
                    </span>
                    <input
                      type="color"
                      value={config.keycaps.colors[zone]}
                      onChange={(e) => setKeycapColor(zone, e.target.value)}
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Per-Key Paint Tool */}
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Per-Key Paint Tool
                </span>
                {Object.keys(config.keycaps.perKeyColors).length > 0 && (
                  <button
                    type="button"
                    onClick={clearPaintedKeys}
                    className="text-[10.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] underline cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPaintMode(!paintMode)}
                className={`w-full flex items-center justify-center gap-2 py-2 rounded-xl text-[12px] font-semibold border transition cursor-pointer ${
                  paintMode
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                    : 'border-[var(--border)] bg-[var(--surface-solid)] text-[var(--text)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                {paintMode ? 'Painting Active — Click 3D Keys' : 'Enable Per-Key Paint'}
              </button>
              {paintMode && (
                <ColorSwatchStrip
                  colors={['#DF6D5B', '#D89A94', '#5C705C', '#38BDF8', '#FBBF24', '#242933', '#F4F4F0', '#A5B4FC']}
                  activeColor={paintColor}
                  onSelect={setPaintColor}
                />
              )}
            </div>

            {/* Artisan Esc Keycap */}
            <div className="pt-2 space-y-1.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Artisan Esc Keycap
              </div>
              <div className="space-y-1.5">
                {ARTISANS.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setArtisan(art.id)}
                    className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-left transition cursor-pointer ${
                      config.keycaps.artisan === art.id
                        ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-xs'
                        : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <ArtisanIsoSvg id={art.id} size={34} />
                    <div>
                      <div className="text-[12px] font-semibold text-[var(--text)]">{art.name}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">{art.materialNote}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'rgb-desk' && (
          <>
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
              Per-Key Backlight
            </div>
            <div className="flex flex-wrap gap-1">
              {RGB_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPerKeyRgbMode(m.id)}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border transition cursor-pointer ${
                    config.rgb.perKeyMode === m.id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {config.rgb.perKeyMode !== 'off' && (
              <div className="space-y-2 pt-1">
                {config.rgb.perKeyMode !== 'rainbow' && (
                  <ColorSwatchStrip
                    colors={RGB_SWATCHES}
                    activeColor={config.rgb.perKeyColor}
                    onSelect={(perKeyColor) => setRgb({ perKeyColor })}
                  />
                )}
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={config.rgb.perKeyBrightness}
                  onChange={(e) => setRgb({ perKeyBrightness: parseFloat(e.target.value) })}
                  className="keeb-slider w-full"
                />
              </div>
            )}

            <div className="pt-3 space-y-1.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Case Underglow
              </div>
              <div className="flex flex-wrap gap-1">
                {RGB_MODES.filter((m) => m.id !== 'reactive').map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setUnderglowRgbMode(m.id)}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border transition cursor-pointer ${
                      config.rgb.underglowMode === m.id
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'border-[var(--border)] text-[var(--text-muted)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {config.rgb.underglowMode !== 'off' && (
                <div className="space-y-2 pt-1">
                  {config.rgb.underglowMode !== 'rainbow' && (
                    <ColorSwatchStrip
                      colors={RGB_SWATCHES}
                      activeColor={config.rgb.underglowColor}
                      onSelect={(underglowColor) => setRgb({ underglowColor })}
                    />
                  )}
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={config.rgb.underglowBrightness}
                    onChange={(e) => setRgb({ underglowBrightness: parseFloat(e.target.value) })}
                    className="keeb-slider w-full"
                  />
                </div>
              )}
            </div>

            <div className="pt-3 space-y-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-0.5">
                Deskmat / Surface
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {DESKMAT_MATERIALS.map((dm) => (
                  <button
                    key={dm.id}
                    type="button"
                    onClick={() => setDeskmatMaterial(dm.id, dm.defaultColor)}
                    className={`flex flex-col items-center p-2 rounded-xl border text-center transition cursor-pointer ${
                      config.deskmat.material === dm.id
                        ? 'border-[var(--text)] bg-[var(--surface-solid)] shadow-xs'
                        : 'border-[var(--border)] bg-[var(--surface-solid)]/60 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <DeskmatIsoSvg material={dm.id} color={dm.defaultColor} size={40} />
                    <div className="text-[11px] font-semibold text-[var(--text)] mt-1">{dm.name}</div>
                    <div className="text-[9.5px] text-[var(--text-muted)]">{dm.soundNote}</div>
                  </button>
                ))}
              </div>
              <ColorSwatchStrip
                colors={DESKMAT_COLORS}
                activeColor={config.deskmat.color}
                onSelect={(color) => setDeskmat({ color })}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Floating Left Rail */}
      <aside className="hidden md:flex fixed top-[70px] left-4 bottom-[86px] w-[280px] z-20 glass-panel rounded-3xl shadow-lg overflow-hidden flex-col">
        {panelBody}
      </aside>

      {/* Mobile Collapsible Bottom Drawer */}
      <div
        className={`md:hidden fixed left-3 right-3 bottom-3 z-20 glass-panel rounded-3xl shadow-xl overflow-hidden transition-all duration-300 flex flex-col ${
          mobileDrawerOpen ? 'h-[52vh]' : 'h-12'
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
          className="h-12 px-4 flex items-center justify-between text-[12.5px] font-semibold text-[var(--text)] shrink-0 cursor-pointer"
        >
          <span>Customize · {TABS.find((t) => t.id === activeTab)?.label}</span>
          {mobileDrawerOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
        {mobileDrawerOpen && <div className="flex-1 min-h-0 overflow-hidden">{panelBody}</div>}
      </div>
    </>
  );
}
