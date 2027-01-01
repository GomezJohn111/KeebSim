import { create } from 'zustand';
import { getSwitchById, KEYCAP_COLORWAYS } from '../data/catalog';
import { BUILD_PRESETS, DEFAULT_CONFIG } from '../data/presets';
import {
  ArtisanId,
  CaseFinish,
  CaseFoamType,
  CaseMaterial,
  CustomizerTab,
  DeskmatMaterial,
  KeyboardConfig,
  KeycapMaterial,
  KeycapProfile,
  LayoutId,
  LegendStyle,
  MountStyle,
  PlateMaterial,
  RgbMode,
  SavedBuild,
  StabilizerMod,
  SwitchId,
  TapeModLayers,
} from '../types/keyboard';
import { decodeBuildFromHash, encodeBuildToHash } from '../utils/share';

const STORAGE_KEY = 'keebsim_saved_builds_v1';

function loadSavedBuilds(): SavedBuild[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedBuilds(builds: SavedBuild[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(builds));
  } catch {
    // ignore storage quota errors
  }
}

function getInitialConfig(): KeyboardConfig {
  if (typeof window !== 'undefined') {
    const fromHash = decodeBuildFromHash(window.location.hash);
    if (fromHash) return fromHash;
  }
  return structuredClone(DEFAULT_CONFIG);
}

export interface KeyboardStore {
  config: KeyboardConfig;
  uiMode: 'build' | 'soundtest';
  activeTab: CustomizerTab;
  theme: 'light' | 'dark';
  exploded: boolean;
  xray: boolean;
  volume: number;
  muted: boolean;
  paintMode: boolean;
  paintColor: string;
  cameraResetTick: number;
  mobileDrawerOpen: boolean;

  // Modals
  saveModalOpen: boolean;
  creditsModalOpen: boolean;

  // A/B Compare
  abSnapshot: { label: string; config: KeyboardConfig } | null;
  abActiveSlot: 'current' | 'snapshot';

  // Auto-play
  isAutoPlaying: boolean;

  // Saved builds
  savedBuilds: SavedBuild[];

  // Actions
  getEffectiveConfig: () => KeyboardConfig;
  setUiMode: (mode: 'build' | 'soundtest') => void;
  setActiveTab: (tab: CustomizerTab) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setExploded: (val: boolean) => void;
  toggleExploded: () => void;
  setXray: (val: boolean) => void;
  toggleXray: () => void;
  setVolume: (v: number) => void;
  toggleMuted: () => void;
  setPaintMode: (val: boolean) => void;
  setPaintColor: (color: string) => void;
  triggerCameraReset: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setSaveModalOpen: (open: boolean) => void;
  setCreditsModalOpen: (open: boolean) => void;
  setIsAutoPlaying: (val: boolean) => void;

  // Config mutators
  loadPreset: (presetId: string) => void;
  setConfig: (config: KeyboardConfig) => void;
  setLayout: (layout: LayoutId) => void;
  setHasKnob: (hasKnob: boolean) => void;
  setCase: (patch: Partial<KeyboardConfig['case']>) => void;
  setCaseMaterial: (material: CaseMaterial) => void;
  setCaseFinish: (finish: CaseFinish) => void;
  setMountStyle: (mount: MountStyle) => void;
  setPlate: (plate: PlateMaterial) => void;
  setMods: (patch: Partial<KeyboardConfig['mods']>) => void;
  setCaseFoam: (caseFoam: CaseFoamType) => void;
  setTapeModLayers: (layers: TapeModLayers) => void;
  setSwitchId: (id: SwitchId) => void;
  setSwitchMod: (patch: Partial<Pick<KeyboardConfig['switch'], 'lubed' | 'filmed'>>) => void;
  setStabilizers: (stabilizers: StabilizerMod) => void;
  setKeycapProfile: (profile: KeycapProfile) => void;
  setKeycapMaterial: (material: KeycapMaterial) => void;
  setColorway: (colorwayId: string) => void;
  setKeycapColor: (zone: keyof KeyboardConfig['keycaps']['colors'], color: string) => void;
  setLegendStyle: (style: LegendStyle) => void;
  setArtisan: (artisan: ArtisanId) => void;
  paintKey: (code: string, color?: string) => void;
  clearPaintedKeys: () => void;
  setRgb: (patch: Partial<KeyboardConfig['rgb']>) => void;
  setPerKeyRgbMode: (mode: RgbMode) => void;
  setUnderglowRgbMode: (mode: RgbMode) => void;
  setDeskmat: (patch: Partial<KeyboardConfig['deskmat']>) => void;
  setDeskmatMaterial: (material: DeskmatMaterial, color?: string) => void;

  // A/B actions
  captureAbSnapshot: (label?: string) => void;
  clearAbSnapshot: () => void;
  setAbActiveSlot: (slot: 'current' | 'snapshot') => void;
  toggleAbSlot: () => void;

  // Persistence
  saveCurrentBuild: (name: string) => void;
  loadSavedBuild: (id: string) => void;
  deleteSavedBuild: (id: string) => void;
  getShareUrl: () => string;
}

function mutateConfig(
  state: KeyboardStore,
  updater: (prev: KeyboardConfig) => KeyboardConfig
): Partial<KeyboardStore> {
  const next = updater(state.config);
  return {
    config: next,
    abActiveSlot: 'current',
  };
}

export const useKeyboardStore = create<KeyboardStore>((set, get) => ({
  config: getInitialConfig(),
  uiMode: 'build',
  activeTab: 'switches',
  theme: 'light',
  exploded: false,
  xray: false,
  volume: 0.8,
  muted: false,
  paintMode: false,
  paintColor: '#DF6D5B',
  cameraResetTick: 0,
  mobileDrawerOpen: false,
  saveModalOpen: false,
  creditsModalOpen: false,
  abSnapshot: null,
  abActiveSlot: 'current',
  isAutoPlaying: false,
  savedBuilds: typeof window !== 'undefined' ? loadSavedBuilds() : [],

  getEffectiveConfig: () => {
    const s = get();
    if (s.abActiveSlot === 'snapshot' && s.abSnapshot) {
      return s.abSnapshot.config;
    }
    return s.config;
  },

  setUiMode: (uiMode) => set({ uiMode, paintMode: uiMode === 'soundtest' ? false : get().paintMode }),
  setActiveTab: (activeTab) => set({ activeTab, paintMode: activeTab !== 'keycaps' ? false : get().paintMode }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
  setExploded: (exploded) => set({ exploded }),
  toggleExploded: () => set((s) => ({ exploded: !s.exploded })),
  setXray: (xray) => set({ xray }),
  toggleXray: () => set((s) => ({ xray: !s.xray })),
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
  toggleMuted: () => set((s) => ({ muted: !s.muted })),
  setPaintMode: (paintMode) => set({ paintMode }),
  setPaintColor: (paintColor) => set({ paintColor }),
  triggerCameraReset: () => set((s) => ({ cameraResetTick: s.cameraResetTick + 1 })),
  setMobileDrawerOpen: (mobileDrawerOpen) => set({ mobileDrawerOpen }),
  setSaveModalOpen: (saveModalOpen) => set({ saveModalOpen }),
  setCreditsModalOpen: (creditsModalOpen) => set({ creditsModalOpen }),
  setIsAutoPlaying: (isAutoPlaying) => set({ isAutoPlaying }),

  loadPreset: (presetId) => {
    const preset = BUILD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    set({
      config: structuredClone(preset.config),
      abActiveSlot: 'current',
      paintMode: false,
    });
  },
  setConfig: (config) => set({ config: structuredClone(config), abActiveSlot: 'current' }),
  setLayout: (layout) =>
    set((s) =>
      mutateConfig(s, (prev) => ({
        ...prev,
        layout,
        keycaps: { ...prev.keycaps, perKeyColors: {} },
      }))
    ),
  setHasKnob: (hasKnob) => set((s) => mutateConfig(s, (prev) => ({ ...prev, hasKnob }))),
  setCase: (patch) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, case: { ...prev.case, ...patch } }))),
  setCaseMaterial: (material) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, case: { ...prev.case, material } }))),
  setCaseFinish: (finish) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, case: { ...prev.case, finish } }))),
  setMountStyle: (mount) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, case: { ...prev.case, mount } }))),
  setPlate: (plate) => set((s) => mutateConfig(s, (prev) => ({ ...prev, plate }))),
  setMods: (patch) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, mods: { ...prev.mods, ...patch } }))),
  setCaseFoam: (caseFoam) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, mods: { ...prev.mods, caseFoam } }))),
  setTapeModLayers: (tapeModLayers) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, mods: { ...prev.mods, tapeModLayers } }))),
  setSwitchId: (id) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, switch: { ...prev.switch, id } }))),
  setSwitchMod: (patch) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, switch: { ...prev.switch, ...patch } }))),
  setStabilizers: (stabilizers) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, stabilizers }))),
  setKeycapProfile: (profile) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, keycaps: { ...prev.keycaps, profile } }))),
  setKeycapMaterial: (material) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, keycaps: { ...prev.keycaps, material } }))),
  setColorway: (colorwayId) => {
    const cw = KEYCAP_COLORWAYS.find((c) => c.id === colorwayId);
    if (!cw) return;
    set((s) =>
      mutateConfig(s, (prev) => ({
        ...prev,
        keycaps: {
          ...prev.keycaps,
          colorwayId,
          colors: { ...cw.colors },
          perKeyColors: {},
        },
      }))
    );
  },
  setKeycapColor: (zone, color) =>
    set((s) =>
      mutateConfig(s, (prev) => ({
        ...prev,
        keycaps: {
          ...prev.keycaps,
          colorwayId: 'custom',
          colors: { ...prev.keycaps.colors, [zone]: color },
        },
      }))
    ),
  setLegendStyle: (legendStyle) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, keycaps: { ...prev.keycaps, legendStyle } }))),
  setArtisan: (artisan) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, keycaps: { ...prev.keycaps, artisan } }))),
  paintKey: (code, color) =>
    set((s) =>
      mutateConfig(s, (prev) => ({
        ...prev,
        keycaps: {
          ...prev.keycaps,
          perKeyColors: {
            ...prev.keycaps.perKeyColors,
            [code]: color ?? s.paintColor,
          },
        },
      }))
    ),
  clearPaintedKeys: () =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, keycaps: { ...prev.keycaps, perKeyColors: {} } }))),
  setRgb: (patch) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, rgb: { ...prev.rgb, ...patch } }))),
  setPerKeyRgbMode: (perKeyMode) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, rgb: { ...prev.rgb, perKeyMode } }))),
  setUnderglowRgbMode: (underglowMode) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, rgb: { ...prev.rgb, underglowMode } }))),
  setDeskmat: (patch) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, deskmat: { ...prev.deskmat, ...patch } }))),
  setDeskmatMaterial: (material, color) =>
    set((s) =>
      mutateConfig(s, (prev) => ({
        ...prev,
        deskmat: { material, color: color ?? prev.deskmat.color },
      }))
    ),

  captureAbSnapshot: (label) => {
    const s = get();
    const sw = getSwitchById(s.config.switch.id);
    const shortPlate: Record<PlateMaterial, string> = {
      aluminum: 'Alu',
      brass: 'Brass',
      polycarbonate: 'PC',
      fr4: 'FR4',
      pom: 'POM',
      'carbon-fiber': 'CF',
    };
    const defaultLabel = label ?? `${sw.shortName} · ${shortPlate[s.config.plate]}`;
    set({
      abSnapshot: {
        label: defaultLabel,
        config: structuredClone(s.config),
      },
      abActiveSlot: 'current',
    });
  },
  clearAbSnapshot: () => set({ abSnapshot: null, abActiveSlot: 'current' }),
  setAbActiveSlot: (abActiveSlot) => {
    if (abActiveSlot === 'snapshot' && !get().abSnapshot) return;
    set({ abActiveSlot });
  },
  toggleAbSlot: () => {
    const s = get();
    if (!s.abSnapshot) return;
    set({ abActiveSlot: s.abActiveSlot === 'current' ? 'snapshot' : 'current' });
  },

  saveCurrentBuild: (name) => {
    const trimmed = name.trim() || get().config.name || 'Custom Build';
    const configCopy = structuredClone({ ...get().config, name: trimmed });
    const entry: SavedBuild = {
      id: `b_${Date.now()}`,
      name: trimmed,
      createdAt: Date.now(),
      config: configCopy,
    };
    const next = [entry, ...get().savedBuilds].slice(0, 25);
    persistSavedBuilds(next);
    set({ savedBuilds: next, config: configCopy });
  },
  loadSavedBuild: (id) => {
    const entry = get().savedBuilds.find((b) => b.id === id);
    if (!entry) return;
    set({ config: structuredClone(entry.config), abActiveSlot: 'current' });
  },
  deleteSavedBuild: (id) => {
    const next = get().savedBuilds.filter((b) => b.id !== id);
    persistSavedBuilds(next);
    set({ savedBuilds: next });
  },
  getShareUrl: () => {
    const hash = encodeBuildToHash(get().getEffectiveConfig());
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, '', hash);
    return url;
  },
}));
