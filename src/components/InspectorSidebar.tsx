import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Eraser,
  EyeOff,
  Keyboard,
  Layers,
  LayoutGrid,
  Paintbrush,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Search,
  Sliders,
  Sparkles,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { computeAcousticProfile } from '../audio/acousticProfile';
import { soundEngine } from '../audio/soundEngine';
import {
  ARTISANS,
  CASE_COLOR_SWATCHES,
  CASE_FINISHES,
  CASE_FOAMS,
  CASE_MATERIALS,
  DESKMAT_COLORS,
  DESKMAT_MATERIALS,
  getSwitchById,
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
import { CustomizerTab, RgbMode, SwitchType, TapeModLayers } from '../types/keyboard';
import { keyStateBus } from '../utils/keyStateBus';
import {
  ArtisanIsoSvg,
  CaseIsoSvg,
  DeskmatIsoSvg,
  FoamIsoSvg,
  ForceCurveSvg,
  KeycapProfileIsoSvg,
  LayoutIsoSvg,
  PlateIsoSvg,
  StabIsoSvg,
  SwitchIsoSvg,
} from './IsometricIcons';

const TABS: Array<{ id: CustomizerTab; label: string; shortLabel: string; icon: typeof Layers }> = [
  { id: 'switches', label: 'Switches', shortLabel: 'Switch', icon: Sliders },
  { id: 'layout', label: 'Layout', shortLabel: 'Size', icon: LayoutGrid },
  { id: 'case', label: 'Case', shortLabel: 'Case', icon: Box },
  { id: 'plate', label: 'Plate', shortLabel: 'Plate', icon: Layers },
  { id: 'mods', label: 'Mods', shortLabel: 'Mods', icon: Wrench },
  { id: 'stabilizers', label: 'Stabs', shortLabel: 'Stabs', icon: Volume2 },
  { id: 'keycaps', label: 'Keycaps', shortLabel: 'Caps', icon: Keyboard },
  { id: 'rgb-desk', label: 'Desk', shortLabel: 'Desk', icon: Sparkles },
];

const SWITCH_FILTERS: Array<'All' | SwitchType> = ['All', 'Linear', 'Tactile', 'Clicky', 'Silent'];
const LAYOUT_CAT_FILTERS: Array<'All' | 'Standard' | 'Compact' | 'ErgoSplit'> = [
  'All',
  'Standard',
  'Compact',
  'ErgoSplit',
];

const TYPE_DOT: Record<SwitchType, string> = {
  Linear: '#0071E3',
  Tactile: '#F97316',
  Clicky: '#0EA5E9',
  Silent: '#64748B',
};

const RGB_MODES: Array<{ id: RgbMode; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'static', label: 'Static' },
  { id: 'breathing', label: 'Breath' },
  { id: 'rainbow', label: 'Rainbow' },
  { id: 'reactive', label: 'Reactive' },
];

/** Authentic Apple HIG Toggle Switch (green pill!) */
function HigToggle({
  label,
  subtitle,
  checked,
  onChange,
}: {
  label: string;
  subtitle?: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-[var(--surface-muted)]/40 cursor-pointer first:rounded-t-[14px] last:rounded-b-[14px]"
    >
      <div className="min-w-0">
        <div className="text-[12.5px] font-medium text-[var(--text)] leading-tight">{label}</div>
        {subtitle && (
          <div className="text-[10.5px] text-[var(--text-subtle)] truncate mt-0.5">{subtitle}</div>
        )}
      </div>
      <div
        className="relative w-[38px] h-[22px] rounded-full shrink-0 transition-colors duration-200"
        style={{ backgroundColor: checked ? 'var(--toggle-on)' : 'var(--toggle-off)' }}
      >
        <span
          className={`absolute top-[2px] w-[18px] h-[18px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.26)] transition-all duration-200 ${
            checked ? 'left-[18px]' : 'left-[2px]'
          }`}
        />
      </div>
    </button>
  );
}

function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 px-1 pb-1.5 pt-1">
      <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-subtle)] truncate">
        {children}
      </span>
      <div className="flex items-center gap-1 shrink-0">{right}</div>
    </div>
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
    <div className="flex flex-wrap items-center gap-2">
      {colors.map((hex) => {
        const active = activeColor.toLowerCase() === hex.toLowerCase();
        return (
          <button
            key={hex}
            type="button"
            onClick={() => onSelect(hex)}
            aria-label={`Select color ${hex}`}
            className={`w-[22px] h-[22px] rounded-full transition cursor-pointer ${
              active
                ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface-solid)] scale-105'
                : 'border border-black/15 hover:scale-105'
            }`}
            style={{ backgroundColor: hex }}
          />
        );
      })}
      <label
        className="w-[22px] h-[22px] rounded-full border border-dashed border-[var(--border-strong)] flex items-center justify-center text-[12px] text-[var(--text-muted)] cursor-pointer hover:text-[var(--text)]"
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

function AuditionButton({
  label,
  kind,
}: {
  label: string;
  kind: 'alpha' | 'space' | 'chord';
}) {
  return (
    <button
      type="button"
      onClick={() => {
        const cfg = useKeyboardStore.getState().getEffectiveConfig();
        soundEngine.playQuickTest(
          kind,
          cfg,
          (code) => keyStateBus.press(code),
          (code) => keyStateBus.release(code)
        );
      }}
      className="whitespace-nowrap shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium text-[var(--accent)] bg-[var(--accent)]/10 hover:bg-[var(--accent)]/18 transition cursor-pointer"
    >
      <Play className="w-2.5 h-2.5 fill-current" />
      {label}
    </button>
  );
}

export function InspectorSidebar() {
  const [switchQuery, setSwitchQuery] = useState('');
  const [switchTypeFilter, setSwitchTypeFilter] = useState<'All' | SwitchType>('All');
  const [layoutCatFilter, setLayoutCatFilter] = useState<'All' | 'Standard' | 'Compact' | 'ErgoSplit'>('All');

  const uiMode = useKeyboardStore((s) => s.uiMode);
  const activeTab = useKeyboardStore((s) => s.activeTab);
  const config = useKeyboardStore((s) => s.config);
  const exploded = useKeyboardStore((s) => s.exploded);
  const hideKeycaps = useKeyboardStore((s) => s.hideKeycaps);
  const paintMode = useKeyboardStore((s) => s.paintMode);
  const paintTool = useKeyboardStore((s) => s.paintTool);
  const paintColor = useKeyboardStore((s) => s.paintColor);
  const sidebarCollapsed = useKeyboardStore((s) => s.sidebarCollapsed);
  const mobileDrawerOpen = useKeyboardStore((s) => s.mobileDrawerOpen);

  const setActiveTab = useKeyboardStore((s) => s.setActiveTab);
  const setFormFactor = useKeyboardStore((s) => s.setFormFactor);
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
  const setOsLegends = useKeyboardStore((s) => s.setOsLegends);
  const setArtisan = useKeyboardStore((s) => s.setArtisan);
  const setPaintMode = useKeyboardStore((s) => s.setPaintMode);
  const setPaintTool = useKeyboardStore((s) => s.setPaintTool);
  const setPaintColor = useKeyboardStore((s) => s.setPaintColor);
  const clearPaintedKeys = useKeyboardStore((s) => s.clearPaintedKeys);
  const setRgb = useKeyboardStore((s) => s.setRgb);
  const setPerKeyRgbMode = useKeyboardStore((s) => s.setPerKeyRgbMode);
  const setUnderglowRgbMode = useKeyboardStore((s) => s.setUnderglowRgbMode);
  const setDeskmatMaterial = useKeyboardStore((s) => s.setDeskmatMaterial);
  const setDeskmat = useKeyboardStore((s) => s.setDeskmat);
  const toggleExploded = useKeyboardStore((s) => s.toggleExploded);
  const toggleHideKeycaps = useKeyboardStore((s) => s.toggleHideKeycaps);
  const toggleSidebarCollapsed = useKeyboardStore((s) => s.toggleSidebarCollapsed);
  const setMobileDrawerOpen = useKeyboardStore((s) => s.setMobileDrawerOpen);

  const profile = useMemo(() => computeAcousticProfile(config), [config]);
  const selectedSwitch = useMemo(() => getSwitchById(config.switch.id), [config.switch.id]);

  const formFactorSwitches = useMemo(
    () => SWITCHES.filter((s) => s.formFactor === config.formFactor),
    [config.formFactor]
  );

  const filteredSwitches = useMemo(() => {
    const q = switchQuery.trim().toLowerCase();
    return formFactorSwitches.filter((sw) => {
      if (switchTypeFilter !== 'All' && sw.type !== switchTypeFilter) return false;
      if (!q) return true;
      return (
        sw.name.toLowerCase().includes(q) ||
        sw.brand.toLowerCase().includes(q) ||
        sw.soundTag.toLowerCase().includes(q) ||
        sw.materials.toLowerCase().includes(q)
      );
    });
  }, [formFactorSwitches, switchTypeFilter, switchQuery]);

  const filteredLayouts = useMemo(() => {
    return LAYOUT_OPTIONS.filter((opt) => {
      if (layoutCatFilter === 'All') return true;
      if (layoutCatFilter === 'ErgoSplit') {
        return opt.category === 'Ergonomic' || opt.category === 'Split';
      }
      return opt.category === layoutCatFilter;
    });
  }, [layoutCatFilter]);

  useEffect(() => {
    if (uiMode !== 'build' || activeTab !== 'switches') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && !e.shiftKey && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        const pool = filteredSwitches.length > 0 ? filteredSwitches : formFactorSwitches;
        const idx = pool.findIndex((s) => s.id === config.switch.id);
        const next = pool[(idx + 1) % pool.length];
        setSwitchId(next.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [uiMode, activeTab, config.switch.id, setSwitchId, filteredSwitches, formFactorSwitches]);

  if (uiMode === 'soundtest') return null;

  const content = (
    <div className="flex-1 overflow-y-auto keeb-scroll p-3 space-y-3.5">
      {activeTab === 'switches' && (
        <>
          {/* Selected Switch Hero Spec Card */}
          <div className="hig-group rounded-2xl p-3 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="w-[60px] h-[60px] rounded-xl bg-[var(--surface-muted)]/60 flex items-center justify-center shrink-0">
                <SwitchIsoSvg
                  topColor={selectedSwitch.housingTopColor}
                  bottomColor={selectedSwitch.housingBottomColor}
                  stemColor={selectedSwitch.stemColor}
                  opacity={selectedSwitch.housingOpacity}
                  isBox={selectedSwitch.id.startsWith('box-')}
                  isLowProfile={selectedSwitch.formFactor === 'low-profile'}
                  size={52}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-subtle)] truncate">
                    {selectedSwitch.brand} · {selectedSwitch.formFactor === 'low-profile' ? 'LP' : 'MX'}
                  </span>
                  <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold bg-[var(--surface-muted)] text-[var(--text)]">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: TYPE_DOT[selectedSwitch.type] }}
                    />
                    {selectedSwitch.soundTag}
                  </span>
                </div>
                <div className="text-[13px] font-semibold text-[var(--text)] leading-tight mt-0.5 truncate">
                  {selectedSwitch.name}
                </div>
                <div className="text-[10px] text-[var(--text-subtle)] mt-0.5 truncate">
                  {selectedSwitch.materials}
                </div>
              </div>
            </div>

            {/* Live Force-Travel Curve */}
            <div className="rounded-xl bg-[var(--surface-muted)]/45 px-2 pt-1.5 pb-0.5 text-[var(--text)]">
              <ForceCurveSvg spec={selectedSwitch} />
            </div>

            {/* 3-Cell Telemetry Strip */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl bg-[var(--surface-muted)]/55 py-1.5">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-subtle)]">Actuation</div>
                <div className="text-[11.5px] font-semibold font-mono-keeb text-[var(--text)]">
                  {selectedSwitch.actuationG}g
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-muted)]/55 py-1.5">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-subtle)]">Bottom</div>
                <div className="text-[11.5px] font-semibold font-mono-keeb text-[var(--text)]">
                  {selectedSwitch.bottomOutG}g
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-muted)]/55 py-1.5">
                <div className="text-[9px] uppercase tracking-wider text-[var(--text-subtle)]">Travel</div>
                <div className="text-[11.5px] font-semibold font-mono-keeb text-[var(--text)]">
                  {selectedSwitch.preTravelMm}/{selectedSwitch.totalTravelMm}
                </div>
              </div>
            </div>

            {/* Quick Actions Row */}
            <div className="flex items-center gap-1.5">
              <AuditionButton label="Test Tap" kind="chord" />
              <button
                type="button"
                onClick={toggleHideKeycaps}
                className={`flex-1 whitespace-nowrap inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-medium transition cursor-pointer ${
                  hideKeycaps
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                <EyeOff className="w-3 h-3" />
                {hideKeycaps ? 'Show Caps (K)' : 'Hide Keycaps (K)'}
              </button>
            </div>
          </div>

          {/* Standard MX vs Low-Profile Segmented Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
            {([
              ['standard', 'Standard MX (28)'],
              ['low-profile', 'Low-Profile (6)'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setFormFactor(id);
                  setSwitchQuery('');
                  setSwitchTypeFilter('All');
                }}
                className={`py-1 rounded-full text-[10.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                  config.formFactor === id
                    ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Search & Family Filters */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={switchQuery}
                onChange={(e) => setSwitchQuery(e.target.value)}
                placeholder={`Search ${formFactorSwitches.length} ${config.formFactor === 'low-profile' ? 'low-profile ' : ''}switches…`}
                className="w-full pl-8 pr-7 py-1.5 rounded-full bg-[var(--surface-muted)] text-[11.5px] text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
              />
              {switchQuery && (
                <button
                  type="button"
                  onClick={() => setSwitchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto keeb-scroll pb-0.5">
              {SWITCH_FILTERS.map((type) => {
                const active = switchTypeFilter === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSwitchTypeFilter(type)}
                    className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[10.5px] font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[var(--text)] text-[var(--bg)]'
                        : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Switch Grid */}
          {filteredSwitches.length === 0 ? (
            <div className="hig-group rounded-2xl p-4 text-center text-[11.5px] text-[var(--text-subtle)]">
              No switches match “{switchQuery}”.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {filteredSwitches.map((sw) => {
                const selected = config.switch.id === sw.id;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => setSwitchId(sw.id)}
                    className={`relative flex flex-col items-center p-2.5 rounded-2xl transition text-center cursor-pointer ${
                      selected
                        ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                        : 'hig-group hover:bg-[var(--surface-solid)]'
                    }`}
                  >
                    <span
                      className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: TYPE_DOT[sw.type] }}
                      title={sw.type}
                    />
                    <SwitchIsoSvg
                      topColor={sw.housingTopColor}
                      bottomColor={sw.housingBottomColor}
                      stemColor={sw.stemColor}
                      opacity={sw.housingOpacity}
                      isBox={sw.id.startsWith('box-')}
                      isLowProfile={sw.formFactor === 'low-profile'}
                      size={44}
                    />
                    <div className="mt-0.5 text-[9px] uppercase tracking-wider text-[var(--text-subtle)]">
                      {sw.brand}
                    </div>
                    <div className="text-[11px] font-semibold text-[var(--text)] leading-tight truncate max-w-full">
                      {sw.shortName}
                    </div>
                    <div className="text-[9.5px] text-[var(--text-subtle)] mt-0.5 font-mono-keeb">
                      {sw.bottomOutG}g · {sw.soundTag}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div>
            <SectionLabel>Switch Mods</SectionLabel>
            <div className="hig-group divide-y hig-divider overflow-hidden">
              <HigToggle
                label="Hand-Lubed (205g0)"
                subtitle="Smooths scratch & lowers pitch"
                checked={config.switch.lubed}
                onChange={(lubed) => setSwitchMod({ lubed })}
              />
              <HigToggle
                label="Switch Films"
                subtitle="Tightens housing for deeper pop"
                checked={config.switch.filmed}
                onChange={(filmed) => setSwitchMod({ filmed })}
              />
            </div>
          </div>
        </>
      )}

      {activeTab === 'layout' && (
        <>
          <div>
            <SectionLabel>Chassis Profile</SectionLabel>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
              {([
                ['standard', 'Standard MX'],
                ['low-profile', 'Low-Profile'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFormFactor(id)}
                  className={`py-1.5 rounded-full text-[11px] font-medium transition cursor-pointer ${
                    config.formFactor === id
                      ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-[var(--text-subtle)] px-1.5 mt-1.5 leading-snug">
              {config.formFactor === 'low-profile'
                ? 'Slim CNC case · Kailh Choc / Gateron LP hot-swap · nSA caps & foams'
                : 'Full-height MX case · 28 standard switches · Cherry/OEM/SA/XDA caps'}
            </p>
          </div>

          <div>
            <SectionLabel>Keyboard Type · 12 Layouts</SectionLabel>
            <div className="flex items-center gap-1 overflow-x-auto keeb-scroll pb-1.5">
              {LAYOUT_CAT_FILTERS.map((cat) => {
                const active = layoutCatFilter === cat;
                const label = cat === 'ErgoSplit' ? 'Ergo & Split' : cat === 'All' ? 'All (12)' : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setLayoutCatFilter(cat)}
                    className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[10.5px] font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[var(--text)] text-[var(--bg)]'
                        : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 mt-1">
              {filteredLayouts.map((opt) => {
                const selected = config.layout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLayout(opt.id)}
                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-2xl transition cursor-pointer text-left ${
                      selected
                        ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                        : 'hig-group hover:bg-[var(--surface-solid)]'
                    }`}
                  >
                    <LayoutIsoSvg layout={opt.id} size={48} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="text-[12px] font-semibold text-[var(--text)] truncate">
                          {opt.name}
                        </div>
                        <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-subtle)]">
                          {opt.category}
                        </span>
                      </div>
                      <div className="text-[10px] text-[var(--text-subtle)] truncate mt-0.5">
                        {opt.keyCount} · {opt.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {config.layout === '75' && (
            <div>
              <SectionLabel>75% Extras</SectionLabel>
              <div className="hig-group overflow-hidden">
                <HigToggle
                  label="Rotary Media Knob"
                  subtitle="Click to mute, scroll for volume"
                  checked={config.hasKnob}
                  onChange={setHasKnob}
                />
              </div>
            </div>
          )}

          {config.layout === 'macropad' && (
            <div className="hig-group rounded-2xl px-3 py-2 text-[10.5px] text-[var(--text-muted)]">
              Includes built-in fluted rotary encoder knob (click to mute, scroll for volume).
            </div>
          )}
        </>
      )}

      {activeTab === 'case' && (
        <>
          <SectionLabel>Case Material</SectionLabel>
          <div className="space-y-1.5">
            {CASE_MATERIALS.map((mat) => {
              const selected = config.case.material === mat.id;
              return (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => setCaseMaterial(mat.id)}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-2xl transition cursor-pointer text-left ${
                    selected
                      ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                      : 'hig-group hover:bg-[var(--surface-solid)]'
                  }`}
                >
                  <CaseIsoSvg
                    color={mat.id === 'wood' ? '#6D4C37' : config.case.color}
                    opacity={mat.opacity}
                    size={42}
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[var(--text)]">{mat.name}</div>
                    <div className="text-[10.5px] text-[var(--text-subtle)]">{mat.soundNote}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <SectionLabel>Finish Color</SectionLabel>
            <div className="hig-group p-3">
              <ColorSwatchStrip
                colors={CASE_COLOR_SWATCHES.map((s) => s.color)}
                activeColor={config.case.color}
                onSelect={(color) => setCase({ color })}
              />
            </div>
          </div>

          <div>
            <SectionLabel>Surface Finish</SectionLabel>
            <div className="flex flex-wrap gap-1.5">
              {CASE_FINISHES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCaseFinish(f.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                    config.case.finish === f.id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <SectionLabel>Mounting Style</SectionLabel>
            <div className="hig-group divide-y hig-divider overflow-hidden">
              {MOUNT_STYLES.map((m) => {
                const active = config.case.mount === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMountStyle(m.id)}
                    className="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-[var(--surface-muted)]/40 transition cursor-pointer"
                  >
                    <div>
                      <div className="text-[12px] font-medium text-[var(--text)]">{m.name}</div>
                      <div className="text-[10.5px] text-[var(--text-subtle)]">{m.soundNote}</div>
                    </div>
                    <span
                      className={`w-4 h-4 rounded-full border-2 transition ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] shadow-[inset_0_0_0_3px_var(--surface-solid)]'
                          : 'border-[var(--border-strong)]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {activeTab === 'plate' && (
        <>
          <SectionLabel
            right={
              <>
                <button
                  type="button"
                  onClick={toggleExploded}
                  className={`whitespace-nowrap px-2 py-1 rounded-full text-[10px] font-medium transition cursor-pointer ${
                    exploded
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Exploded
                </button>
                <AuditionButton label="Test" kind="chord" />
              </>
            }
          >
            Switch Plate
          </SectionLabel>
          <div className="space-y-1.5">
            {PLATES.map((p) => {
              const selected = config.plate === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlate(p.id)}
                  className={`w-full flex items-center gap-2.5 p-2.5 rounded-2xl transition cursor-pointer text-left ${
                    selected
                      ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                      : 'hig-group hover:bg-[var(--surface-solid)]'
                  }`}
                >
                  <PlateIsoSvg color={p.color} opacity={p.opacity} size={44} />
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[var(--text)]">{p.name}</div>
                    <div className="text-[10.5px] text-[var(--text-subtle)]">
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
          <SectionLabel
            right={
              <>
                <button
                  type="button"
                  onClick={toggleExploded}
                  className={`whitespace-nowrap px-2 py-1 rounded-full text-[10px] font-medium transition cursor-pointer ${
                    exploded
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Exploded
                </button>
                <AuditionButton label="Test" kind="chord" />
              </>
            }
          >
            Case Foam
          </SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            {CASE_FOAMS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCaseFoam(f.id)}
                className={`flex flex-col items-center p-2.5 rounded-2xl text-center transition cursor-pointer ${
                  config.mods.caseFoam === f.id
                    ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                    : 'hig-group hover:bg-[var(--surface-solid)]'
                }`}
              >
                <FoamIsoSvg color={f.color} size={38} />
                <div className="text-[11px] font-semibold text-[var(--text)] mt-1">{f.shortName}</div>
                <div className="text-[9.5px] text-[var(--text-subtle)] leading-tight">{f.soundNote}</div>
              </button>
            ))}
          </div>

          <div>
            <SectionLabel>Acoustic Layers</SectionLabel>
            <div className="hig-group divide-y hig-divider overflow-hidden">
              <HigToggle
                label="Plate Foam"
                subtitle="Dampens hollow plate-to-base air"
                checked={config.mods.plateFoam}
                onChange={(plateFoam) => setMods({ plateFoam })}
              />
              <HigToggle
                label="PE Switch Pad"
                subtitle="Crisp marbly mid-range pop"
                checked={config.mods.peSwitchPad}
                onChange={(peSwitchPad) => setMods({ peSwitchPad })}
              />
              <HigToggle
                label="Force Break Mod"
                subtitle="Silicone pads kill metallic ping"
                checked={config.mods.forceBreak}
                onChange={(forceBreak) => setMods({ forceBreak })}
              />
            </div>
          </div>

          <div>
            <SectionLabel
              right={
                <span className="text-[10.5px] font-mono-keeb text-[var(--text-muted)]">
                  {config.mods.tapeModLayers}L
                </span>
              }
            >
              Tempest Tape Mod
            </SectionLabel>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
              {([0, 1, 2, 3] as TapeModLayers[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setTapeModLayers(l)}
                  className={`py-1 rounded-full text-[11.5px] font-medium transition cursor-pointer ${
                    config.mods.tapeModLayers === l
                      ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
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
          <SectionLabel
            right={
              <>
                <button
                  type="button"
                  onClick={toggleHideKeycaps}
                  className={`whitespace-nowrap px-2 py-1 rounded-full text-[10px] font-medium transition cursor-pointer ${
                    hideKeycaps
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Hide Caps
                </button>
                <AuditionButton label="Test Space" kind="space" />
              </>
            }
          >
            Stabilizer Tuning
          </SectionLabel>
          <div className="space-y-2">
            {STABILIZER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStabilizers(opt.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left transition cursor-pointer ${
                  config.stabilizers === opt.id
                    ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                    : 'hig-group hover:bg-[var(--surface-solid)]'
                }`}
              >
                <StabIsoSvg mod={opt.id} size={44} />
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
          <SectionLabel>Profile & Material</SectionLabel>
          <div className="grid grid-cols-2 gap-1.5">
            {KEYCAP_PROFILES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setKeycapProfile(p.id)}
                className={`flex flex-col items-center p-2 rounded-2xl transition cursor-pointer ${
                  config.keycaps.profile === p.id
                    ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                    : 'hig-group hover:bg-[var(--surface-solid)]'
                } ${p.id === 'low-profile' ? 'col-span-2 flex-row justify-center gap-3 py-2' : ''}`}
              >
                <KeycapProfileIsoSvg profile={p.id} size={34} />
                <div className={p.id === 'low-profile' ? 'text-left' : 'flex flex-col items-center'}>
                  <span className="text-[11px] font-semibold text-[var(--text)] block">{p.name}</span>
                  <span className="text-[9.5px] text-[var(--text-subtle)] block">{p.heightNote}</span>
                </div>
              </button>
            ))}
          </div>
          {config.formFactor === 'low-profile' && (
            <p className="text-[10px] text-[var(--text-subtle)] px-1 -mt-1.5 leading-snug">
              Slim nSA / Choc keycaps match low-profile switches — colorways, legends & artisans remain customizable.
            </p>
          )}

          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
            {KEYCAP_MATERIALS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setKeycapMaterial(m.id)}
                className={`py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  config.keycaps.material === m.id
                    ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {m.id.toUpperCase()}
              </button>
            ))}
          </div>

          <div>
            <SectionLabel>Legends</SectionLabel>
            <div className="space-y-1.5">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
                {LEGEND_STYLES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLegendStyle(l.id)}
                    className={`py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                      config.keycaps.legendStyle === l.id
                        ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {l.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--surface-muted)]">
                {([
                  ['mac', 'Mac (⌘ ⌥)'],
                  ['win', 'Windows'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOsLegends(id)}
                    className={`py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                      config.keycaps.osLegends === id
                        ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <SectionLabel>Colorways</SectionLabel>
            <div className="grid grid-cols-2 gap-1.5">
              {KEYCAP_COLORWAYS.map((cw) => (
                <button
                  key={cw.id}
                  type="button"
                  onClick={() => setColorway(cw.id)}
                  className={`flex flex-col gap-1 p-2 rounded-2xl text-left transition cursor-pointer ${
                    config.keycaps.colorwayId === cw.id
                      ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                      : 'hig-group hover:bg-[var(--surface-solid)]'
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

          <div>
            <SectionLabel>Zone Colors</SectionLabel>
            <div className="hig-group grid grid-cols-2 gap-px overflow-hidden">
              {(['alpha', 'modifier', 'accent', 'space'] as const).map((zone) => (
                <label
                  key={zone}
                  className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-[var(--surface-muted)]/40"
                >
                  <span className="text-[11.5px] font-medium capitalize text-[var(--text)]">{zone}</span>
                  <input
                    type="color"
                    value={config.keycaps.colors[zone]}
                    onChange={(e) => setKeycapColor(zone, e.target.value)}
                    className="w-5 h-5 rounded-full cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              ))}
            </div>
          </div>

          <div>
            <SectionLabel
              right={
                Object.keys(config.keycaps.perKeyColors).length > 0 ? (
                  <button
                    type="button"
                    onClick={clearPaintedKeys}
                    className="text-[10.5px] font-medium text-[var(--accent)] cursor-pointer"
                  >
                    Clear All
                  </button>
                ) : null
              }
            >
              Per-Key Paint
            </SectionLabel>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setPaintMode(!paintMode)}
                className={`w-full flex items-center justify-center gap-2 py-2 rounded-full text-[12px] font-semibold transition cursor-pointer ${
                  paintMode
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'hig-group text-[var(--text)] hover:bg-[var(--surface-solid)]'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                {paintMode ? 'Click or Drag Keys' : 'Enable Key Painting'}
              </button>
              {paintMode && (
                <div className="hig-group p-2.5 space-y-2">
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-full bg-[var(--surface-muted)]">
                    <button
                      type="button"
                      onClick={() => setPaintTool('brush')}
                      className={`inline-flex items-center justify-center gap-1 py-1 rounded-full text-[11px] font-medium cursor-pointer ${
                        paintTool === 'brush'
                          ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <Paintbrush className="w-3 h-3" /> Brush
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaintTool('eraser')}
                      className={`inline-flex items-center justify-center gap-1 py-1 rounded-full text-[11px] font-medium cursor-pointer ${
                        paintTool === 'eraser'
                          ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <Eraser className="w-3 h-3" /> Eraser
                    </button>
                  </div>
                  {paintTool === 'brush' && (
                    <ColorSwatchStrip
                      colors={['#DF6D5B', '#D89A94', '#5C705C', '#0071E3', '#FBBF24', '#1D1D1F', '#F5F5F2', '#8CC0DE']}
                      activeColor={paintColor}
                      onSelect={setPaintColor}
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          <div>
            <SectionLabel>Artisan Esc Keycap</SectionLabel>
            <div className="space-y-1.5">
              {ARTISANS.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setArtisan(art.id)}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-2xl text-left transition cursor-pointer ${
                    config.keycaps.artisan === art.id
                      ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                      : 'hig-group hover:bg-[var(--surface-solid)]'
                  }`}
                >
                  <ArtisanIsoSvg id={art.id} size={34} />
                  <div>
                    <div className="text-[12px] font-semibold text-[var(--text)]">{art.name}</div>
                    <div className="text-[10px] text-[var(--text-subtle)]">{art.materialNote}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {activeTab === 'rgb-desk' && (
        <>
          <div>
            <SectionLabel>Surface / Deskmat</SectionLabel>
            <div className="grid grid-cols-2 gap-1.5">
              {DESKMAT_MATERIALS.map((dm) => (
                <button
                  key={dm.id}
                  type="button"
                  onClick={() => setDeskmatMaterial(dm.id, dm.defaultColor)}
                  className={`flex flex-col items-center p-2 rounded-2xl text-center transition cursor-pointer text-[var(--text)] ${
                    config.deskmat.material === dm.id
                      ? 'bg-[var(--surface-solid)] ring-2 ring-[var(--accent)] shadow-xs'
                      : 'hig-group hover:bg-[var(--surface-solid)]'
                  }`}
                >
                  <DeskmatIsoSvg material={dm.id} color={dm.defaultColor} size={38} />
                  <div className="text-[10.5px] font-semibold mt-1">{dm.name}</div>
                  <div className="text-[9.5px] text-[var(--text-subtle)]">{dm.soundNote}</div>
                </button>
              ))}
            </div>
            {config.deskmat.material !== 'none' && (
              <div className="hig-group p-2.5 mt-2">
                <ColorSwatchStrip
                  colors={DESKMAT_COLORS}
                  activeColor={config.deskmat.color}
                  onSelect={(color) => setDeskmat({ color })}
                />
              </div>
            )}
          </div>

          <div>
            <SectionLabel>Per-Key Backlight</SectionLabel>
            <div className="flex flex-wrap gap-1 p-1 rounded-2xl bg-[var(--surface-muted)]">
              {RGB_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPerKeyRgbMode(m.id)}
                  className={`flex-1 px-2 py-1 rounded-xl text-[10.5px] font-medium transition cursor-pointer ${
                    config.rgb.perKeyMode === m.id
                      ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {config.rgb.perKeyMode !== 'off' && (
              <div className="hig-group p-3 mt-2 space-y-2.5">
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
                  className="hig-slider w-full"
                />
              </div>
            )}
          </div>

          <div>
            <SectionLabel>Case Underglow</SectionLabel>
            <div className="flex flex-wrap gap-1 p-1 rounded-2xl bg-[var(--surface-muted)]">
              {RGB_MODES.filter((m) => m.id !== 'reactive').map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setUnderglowRgbMode(m.id)}
                  className={`flex-1 px-2 py-1 rounded-xl text-[10.5px] font-medium transition cursor-pointer ${
                    config.rgb.underglowMode === m.id
                      ? 'bg-[var(--surface-solid)] text-[var(--text)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {config.rgb.underglowMode !== 'off' && (
              <div className="hig-group p-3 mt-2 space-y-2.5">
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
                  className="hig-slider w-full"
                />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Collapsed Re-Open Pill */}
      {sidebarCollapsed && (
        <button
          id="btn-expand-inspector"
          type="button"
          onClick={toggleSidebarCollapsed}
          title="Show Inspector (⌘\)"
          className="hidden md:inline-flex items-center gap-1.5 fixed top-[68px] left-4 z-20 hig-material px-3 py-2 rounded-full text-[12px] font-medium text-[var(--text)] hover:scale-[1.02] transition cursor-pointer"
        >
          <PanelLeftOpen className="w-4 h-4" />
          <span>Inspector</span>
        </button>
      )}

      {/* Desktop Two-Column macOS Inspector Sidebar */}
      {!sidebarCollapsed && (
        <aside className="hidden md:flex fixed top-[66px] left-4 bottom-[80px] w-[344px] z-20 hig-material rounded-[22px] overflow-hidden">
          {/* Narrow Icon Rail */}
          <nav
            aria-label="Inspector sections"
            className="w-[54px] shrink-0 border-r hig-divider py-2.5 px-1.5 flex flex-col items-center gap-1"
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  id={`tab-${t.id}`}
                  type="button"
                  title={t.label}
                  onClick={() => setActiveTab(t.id)}
                  className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <Icon className="w-[16px] h-[16px]" />
                  <span className="text-[8px] font-semibold tracking-tight leading-none">
                    {t.shortLabel}
                  </span>
                </button>
              );
            })}

            <div className="mt-auto">
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                title="Hide Inspector (⌘\)"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
          </nav>

          {/* Main Inspector Body + Subtle Weight/Acoustic Footer */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            {content}
            <footer className="px-3.5 py-2 border-t hig-divider flex items-center justify-between text-[10.5px] text-[var(--text-subtle)] shrink-0">
              <span className="font-medium text-[var(--text-muted)] truncate">{profile.descriptor}</span>
              <span className="font-mono-keeb shrink-0">~{(profile.estimatedWeightG / 1000).toFixed(2)} kg</span>
            </footer>
          </div>
        </aside>
      )}

      {/* Mobile iOS-Style Collapsible Bottom Sheet */}
      <div
        className={`md:hidden fixed left-3 right-3 bottom-3 z-20 hig-material rounded-[24px] overflow-hidden transition-all duration-300 flex flex-col ${
          mobileDrawerOpen ? 'h-[54vh]' : 'h-[56px]'
        }`}
      >
        <div className="h-[56px] px-4 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
            className="flex-1 flex items-center gap-2 text-left cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="text-[12.5px] font-semibold text-[var(--text)] leading-tight">
                {TABS.find((t) => t.id === activeTab)?.label}
              </span>
              <span className="text-[10px] text-[var(--text-subtle)]">{profile.descriptor}</span>
            </div>
          </button>
          <AuditionButton label="Listen" kind="chord" />
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
            className="p-1.5 rounded-full hover:bg-[var(--surface-muted)] text-[var(--text-muted)] cursor-pointer"
            aria-label={mobileDrawerOpen ? 'Collapse customizer' : 'Expand customizer'}
          >
            {mobileDrawerOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {mobileDrawerOpen && (
          <>
            <div className="flex gap-1 px-3 pb-2 overflow-x-auto keeb-scroll shrink-0 border-b hig-divider">
              {TABS.map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">{content}</div>
          </>
        )}
      </div>
    </>
  );
}
