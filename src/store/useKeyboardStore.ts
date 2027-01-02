import { create } from 'zustand';
import { getSwitchById, KEYCAP_COLORWAYS, KEYCAP_PROFILES, PLATES } from '../data/catalog';
import { BUILD_PRESETS, DEFAULT_CONFIG } from '../data/presets';
import {
  ArtisanId,
  AutoPlayPattern,
  CameraPreset,
  CaseFinish,
  CaseFoamType,
  CaseMaterial,
  CustomizerTab,
  DeskmatMaterial,
  FormFactor,
  KeyboardConfig,
  KeycapMaterial,
  KeycapProfile,
  LayoutId,
  LegendStyle,
  MountStyle,
  OsLegendMode,
  PlateMaterial,
  RgbMode,
  SavedBuild,
  StabilizerMod,
  SwitchId,
  TapeModLayers,
} from '../types/keyboard';
import { decodeBuildFromHash, encodeBuildToHash } from '../utils/share';

const STORAGE_KEY = 'keebsim_saved_builds_v1';
const MAX_HISTORY = 40;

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

/** The introduction greets a visit. A shared build link goes straight to the board. */
const greet = typeof window !== 'undefined' && !window.location.hash.startsWith('#build=');

export interface KeyboardStore {
  introOpen: boolean;
  /** Where the introduction starts: at its first screen, or back at the keyboard it ends on. */
  introFrom: 'top' | 'end';
  /** How much of the keyboard behind the introduction shows. */
  introView: 'covered' | 'peek' | 'board';
  openIntro: (from?: 'top' | 'end') => void;
  closeIntro: () => void;
  /** True until a new visitor first reaches the builder. */
  firstVisit: boolean;
  /** A new visitor's introduction ends on a 60% board, and that is the one they start building. */
  showStarterBoard: () => void;
  config: KeyboardConfig;
  past: KeyboardConfig[];
  future: KeyboardConfig[];

  uiMode: 'build' | 'soundtest';
  activeTab: CustomizerTab;
  theme: 'light' | 'dark';
  exploded: boolean;
  xray: boolean;
  hideKeycaps: boolean;
  volume: number;
  muted: boolean;
  paintMode: boolean;
  paintTool: 'brush' | 'eraser';
  paintColor: string;
  cameraPreset: CameraPreset;
  cameraResetTick: number;
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  /** The sound test's passage and scores, put away so the board has the screen. */
  typingHidden: boolean;
  setTypingHidden: (hidden: boolean) => void;
  autoPlayPattern: AutoPlayPattern;

  // Modals
  saveModalOpen: boolean;
  creditsModalOpen: boolean;
  shortcutsModalOpen: boolean;

  // A/B Compare
  abSnapshot: { label: string; config: KeyboardConfig } | null;
  abActiveSlot: 'current' | 'snapshot';

  // Auto-play
  isAutoPlaying: boolean;

  // Saved builds
  savedBuilds: SavedBuild[];

  // Actions
  getEffectiveConfig: () => KeyboardConfig;
  undo: () => void;
  redo: () => void;
  resetToDefault: () => void;
  setUiMode: (mode: 'build' | 'soundtest') => void;
  setActiveTab: (tab: CustomizerTab) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setExploded: (val: boolean) => void;
  toggleExploded: () => void;
  setXray: (val: boolean) => void;
  toggleXray: () => void;
  setHideKeycaps: (val: boolean) => void;
  toggleHideKeycaps: () => void;
  setVolume: (v: number) => void;
  toggleMuted: () => void;
  setPaintMode: (val: boolean) => void;
  setPaintTool: (tool: 'brush' | 'eraser') => void;
  setPaintColor: (color: string) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  triggerCameraReset: () => void;
  setSidebarCollapsed: (val: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
  setAutoPlayPattern: (pattern: AutoPlayPattern) => void;
  setSaveModalOpen: (open: boolean) => void;
  setCreditsModalOpen: (open: boolean) => void;
  setShortcutsModalOpen: (open: boolean) => void;
  setIsAutoPlaying: (val: boolean) => void;

  // Config mutators
  loadPreset: (presetId: string) => void;
  setConfig: (config: KeyboardConfig) => void;
  setFormFactor: (formFactor: FormFactor) => void;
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
  setKeycapColor: (zone: Exclude<keyof KeyboardConfig['keycaps']['colors'], 'gradient'>, color: string) => void;
  setLegendStyle: (style: LegendStyle) => void;
  setOsLegends: (os: OsLegendMode) => void;
  setArtisan: (artisan: ArtisanId) => void;
  paintKey: (code: string, color?: string) => void;
  eraseKeyColor: (code: string) => void;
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
  updater: (prev: KeyboardConfig) => KeyboardConfig,
  recordHistory = true
): Partial<KeyboardStore> {
  const next = updater(state.config);
  if (!recordHistory) {
    return { config: next, abActiveSlot: 'current' };
  }
  const past = [...state.past, structuredClone(state.config)].slice(-MAX_HISTORY);
  return {
    config: next,
    past,
    future: [],
    abActiveSlot: 'current',
  };
}

/** Keep the chosen keycap shape when it suits the board's height, otherwise fall back to that height's usual one. */
function fitKeycapProfile(profile: KeycapProfile, formFactor: FormFactor): KeycapProfile {
  const fits = KEYCAP_PROFILES.some((p) => p.id === profile && p.formFactor === formFactor);
  return fits ? profile : formFactor === 'low-profile' ? 'low-profile' : 'cherry';
}

export const useKeyboardStore = create<KeyboardStore>((set, get) => ({
  introOpen: greet,
  introFrom: 'top',
  introView: 'covered',
  openIntro: (from = 'top') =>
    set({ introOpen: true, introFrom: from, introView: from === 'end' ? 'board' : 'covered', exploded: from === 'end', uiMode: 'build', hideKeycaps: false, xray: false, cameraPreset: 'studio', paintMode: false }),
  closeIntro: () => set({ introOpen: false, introView: 'covered', exploded: false, firstVisit: false }),
  firstVisit: greet,
  showStarterBoard: () => {
    const { config } = get();
    if (config.layout === '60') return;
    // Not an edit of the visitor's, so it leaves no undo step
    set({ config: { ...config, name: config.name.replace(/\d+%/, '60%'), layout: '60', hasKnob: false, keycaps: { ...config.keycaps, perKeyColors: {} } } });
  },
  config: getInitialConfig(),
  past: [],
  future: [],
  uiMode: 'build',
  activeTab: 'switches',
  theme: 'light',
  exploded: false,
  xray: false,
  hideKeycaps: false,
  volume: 0.8,
  muted: false,
  paintMode: false,
  paintTool: 'brush',
  paintColor: '#DF6D5B',
  cameraPreset: 'studio',
  cameraResetTick: 0,
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  typingHidden: false,
  setTypingHidden: (typingHidden) => set({ typingHidden }),
  autoPlayPattern: 'cadence',
  saveModalOpen: false,
  creditsModalOpen: false,
  shortcutsModalOpen: false,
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

  undo: () => {
    const s = get();
    if (s.past.length === 0) return;
    const prev = s.past[s.past.length - 1];
    const past = s.past.slice(0, -1);
    const future = [structuredClone(s.config), ...s.future].slice(0, MAX_HISTORY);
    set({ config: prev, past, future, abActiveSlot: 'current' });
  },

  redo: () => {
    const s = get();
    if (s.future.length === 0) return;
    const next = s.future[0];
    const future = s.future.slice(1);
    const past = [...s.past, structuredClone(s.config)].slice(-MAX_HISTORY);
    set({ config: next, past, future, abActiveSlot: 'current' });
  },

  resetToDefault: () =>
    set((s) => mutateConfig(s, () => structuredClone(DEFAULT_CONFIG))),

  setUiMode: (uiMode) =>
    set({
      uiMode,
      paintMode: uiMode === 'soundtest' ? false : get().paintMode,
      hideKeycaps: uiMode === 'soundtest' ? false : get().hideKeycaps,
    }),
  setActiveTab: (activeTab) =>
    set({
      activeTab,
      paintMode: activeTab !== 'keycaps' ? false : get().paintMode,
    }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
  setExploded: (exploded) => set({ exploded }),
  toggleExploded: () => set((s) => ({ exploded: !s.exploded })),
  setXray: (xray) => set({ xray }),
  toggleXray: () => set((s) => ({ xray: !s.xray })),
  setHideKeycaps: (hideKeycaps) => set({ hideKeycaps }),
  toggleHideKeycaps: () => set((s) => ({ hideKeycaps: !s.hideKeycaps })),
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
  toggleMuted: () => set((s) => ({ muted: !s.muted })),
  setPaintMode: (paintMode) => set({ paintMode }),
  setPaintTool: (paintTool) => set({ paintTool }),
  setPaintColor: (paintColor) => set({ paintColor, paintTool: 'brush' }),
  setCameraPreset: (cameraPreset) =>
    set((s) => ({ cameraPreset, cameraResetTick: s.cameraResetTick + 1 })),
  triggerCameraReset: () =>
    set((s) => ({ cameraPreset: 'studio', cameraResetTick: s.cameraResetTick + 1 })),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  toggleSidebarCollapsed: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileDrawerOpen: (mobileDrawerOpen) => set({ mobileDrawerOpen }),
  setAutoPlayPattern: (autoPlayPattern) => set({ autoPlayPattern }),
  setSaveModalOpen: (saveModalOpen) => set({ saveModalOpen }),
  setCreditsModalOpen: (creditsModalOpen) => set({ creditsModalOpen }),
  setShortcutsModalOpen: (shortcutsModalOpen) => set({ shortcutsModalOpen }),
  setIsAutoPlaying: (isAutoPlaying) => set({ isAutoPlaying }),

  loadPreset: (presetId) => {
    const preset = BUILD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    set((s) => ({
      ...mutateConfig(s, () => structuredClone(preset.config)),
      paintMode: false,
    }));
  },
  setConfig: (config) => set((s) => mutateConfig(s, () => structuredClone(config))),
  setFormFactor: (formFactor) =>
    set((s) =>
      mutateConfig(s, (prev) => {
        if (prev.formFactor === formFactor) return prev;
        const curSw = getSwitchById(prev.switch.id);
        const nextSwitchId =
          formFactor === 'low-profile'
            ? curSw.formFactor === 'low-profile'
              ? prev.switch.id
              : 'lofree-ghost'
            : curSw.formFactor === 'standard'
              ? prev.switch.id
              : 'alpaca';
        const nextProfile = fitKeycapProfile(prev.keycaps.profile, formFactor);
        return {
          ...prev,
          formFactor,
          switch: { ...prev.switch, id: nextSwitchId },
          keycaps: { ...prev.keycaps, profile: nextProfile },
        };
      })
    ),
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
    set((s) =>
      mutateConfig(s, (prev) => {
        const sw = getSwitchById(id);
        const nextFormFactor = sw.formFactor;
        const nextProfile = fitKeycapProfile(prev.keycaps.profile, nextFormFactor);
        return {
          ...prev,
          formFactor: nextFormFactor,
          switch: { ...prev.switch, id },
          keycaps: { ...prev.keycaps, profile: nextProfile },
        };
      })
    ),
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
          colors: { ...prev.keycaps.colors, [zone]: color, gradient: zone === 'legend' ? prev.keycaps.colors.gradient : undefined },
        },
      }))
    ),
  setLegendStyle: (legendStyle) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, keycaps: { ...prev.keycaps, legendStyle } }))),
  setOsLegends: (osLegends) =>
    set((s) => mutateConfig(s, (prev) => ({ ...prev, keycaps: { ...prev.keycaps, osLegends } }))),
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
  eraseKeyColor: (code) =>
    set((s) => {
      if (!(code in s.config.keycaps.perKeyColors)) return {};
      return mutateConfig(s, (prev) => {
        const next = { ...prev.keycaps.perKeyColors };
        delete next[code];
        return { ...prev, keycaps: { ...prev.keycaps, perKeyColors: next } };
      });
    }),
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
    const shortPlate = PLATES.find((p) => p.id === s.config.plate)?.shortName ?? s.config.plate;
    const defaultLabel = label ?? `${sw.shortName} · ${shortPlate}`;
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
    set((s) => mutateConfig(s, () => structuredClone(entry.config)));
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
