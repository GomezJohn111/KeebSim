export type LayoutId = '60' | '65' | '75' | 'tkl' | '96' | '100';

export type CaseMaterial = 'aluminum' | 'polycarbonate' | 'acrylic' | 'wood' | 'abs';
export type CaseFinish = 'anodized' | 'matte' | 'glossy' | 'brushed' | 'frosted';
export type MountStyle = 'gasket' | 'top' | 'tray';

export type PlateMaterial =
  | 'aluminum'
  | 'brass'
  | 'polycarbonate'
  | 'fr4'
  | 'pom'
  | 'carbon-fiber';

export type CaseFoamType = 'none' | 'poron' | 'eva' | 'silicone';
export type TapeModLayers = 0 | 1 | 2 | 3;

export type SwitchType = 'Linear' | 'Tactile' | 'Clicky' | 'Silent';

export type SwitchId =
  | 'alpaca'
  | 'milky-yellow'
  | 'black-ink'
  | 'mx-black'
  | 'nk-cream'
  | 'oil-king'
  | 'boba-u4t'
  | 'holy-panda'
  | 'mx-brown'
  | 'box-navy'
  | 'mx-blue'
  | 'silent-red';

export type StabilizerMod = 'stock' | 'lubed' | 'holee';

export type KeycapProfile = 'cherry' | 'oem' | 'sa' | 'xda';
export type KeycapMaterial = 'pbt' | 'abs';
export type LegendStyle = 'standard' | 'minimal' | 'blank';
export type OsLegendMode = 'mac' | 'win';
export type ArtisanId = 'none' | 'resin-koi' | 'brass-paw' | 'titanium-geo' | 'obsidian-peak';

export type DeskmatMaterial = 'none' | 'wood-desk' | 'cloth' | 'felt' | 'glass';

export type RgbMode = 'off' | 'static' | 'breathing' | 'rainbow' | 'reactive';

export type CameraPreset = 'studio' | 'top' | 'side' | 'closeup' | 'bottom';

export type AutoPlayPattern = 'cadence' | 'fast' | 'stabs' | 'slow';

export type KeyZone = 'alpha' | 'modifier' | 'accent' | 'space';

export type CustomizerTab =
  | 'layout'
  | 'case'
  | 'plate'
  | 'mods'
  | 'switches'
  | 'stabilizers'
  | 'keycaps'
  | 'rgb-desk';

export interface KeyDef {
  code: string;
  label: string;
  subLabel?: string;
  x: number; // left edge in U units
  y: number; // top edge in U units
  width: number; // U units
  height: number; // U units
  row: number; // 0 = F-row/number top, 4 = bottom row
  zone: KeyZone;
  hasStabilizer?: boolean;
  stabOrientation?: 'horizontal' | 'vertical';
}

export interface LayoutGeometry {
  id: LayoutId;
  keys: KeyDef[];
  totalWidth: number;
  totalDepth: number;
  knobPos?: { x: number; y: number }; // center in centered scene coords
}

export interface KeyboardConfig {
  name: string;
  layout: LayoutId;
  hasKnob: boolean;
  case: {
    material: CaseMaterial;
    finish: CaseFinish;
    color: string;
    mount: MountStyle;
  };
  plate: PlateMaterial;
  mods: {
    caseFoam: CaseFoamType;
    plateFoam: boolean;
    peSwitchPad: boolean;
    tapeModLayers: TapeModLayers;
    forceBreak: boolean;
  };
  switch: {
    id: SwitchId;
    lubed: boolean;
    filmed: boolean;
  };
  stabilizers: StabilizerMod;
  keycaps: {
    profile: KeycapProfile;
    material: KeycapMaterial;
    colorwayId: string;
    colors: {
      alpha: string;
      modifier: string;
      accent: string;
      space: string;
      legend: string;
    };
    legendStyle: LegendStyle;
    osLegends: OsLegendMode;
    artisan: ArtisanId;
    perKeyColors: Record<string, string>;
  };
  rgb: {
    perKeyMode: RgbMode;
    perKeyColor: string;
    perKeyBrightness: number; // 0..1
    underglowMode: RgbMode;
    underglowColor: string;
    underglowBrightness: number; // 0..1
  };
  deskmat: {
    material: DeskmatMaterial;
    color: string;
  };
}

export interface SwitchSpec {
  id: SwitchId;
  name: string;
  shortName: string;
  type: SwitchType;
  actuationG: number;
  bottomOutG: number;
  soundProfile: string;
  description: string;
  housingTopColor: string;
  housingBottomColor: string;
  housingOpacity: number;
  stemColor: string;
  baseSamplePack: string;
  dsp: {
    pitch: number;
    lowDb: number;
    midDb: number;
    highDb: number;
    clickBar: number;
    tactileBump: number;
    dampening: number;
  };
}

export interface SavedBuild {
  id: string;
  name: string;
  createdAt: number;
  config: KeyboardConfig;
}

export interface AcousticProfile {
  pitchMult: number;
  lowGainDb: number;
  lowFreq: number;
  midGainDb: number;
  midFreq: number;
  midQ: number;
  highGainDb: number;
  highFreq: number;
  lowpassHz: number;
  pingGain: number;
  pingFreq: number;
  pePopGain: number;
  stabRattleGain: number;
  clickBarGain: number;
  tactileGain: number;
  cavityWet: number;
  cavityDecayMs: number;
  overallGain: number;
  scores: {
    thock: number;
    clack: number;
    creamy: number;
    poppy: number;
    quiet: number;
  };
  descriptor: string;
  estimatedPeakHz: number;
  estimatedWeightG: number;
  insights: string[];
}
