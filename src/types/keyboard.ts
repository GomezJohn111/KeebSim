export type FormFactor = 'standard' | 'low-profile';

export type LayoutId =
  | '40'
  | '60'
  | '65'
  | '75'
  | 'tkl'
  | '96'
  | '100'
  | 'ortho'
  | 'macropad'
  | 'alice'
  | 'split-65'
  | 'split-ergo';

export type LayoutCategory = 'Standard' | 'Compact' | 'Ergonomic' | 'Split';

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

export type SwitchSoundTag = 'Thock' | 'Clack' | 'Creamy' | 'Poppy' | 'Clicky' | 'Silent';

export type SwitchId =
  // Linears (12)
  | 'alpaca'
  | 'milky-yellow'
  | 'oil-king'
  | 'black-ink'
  | 'mx-black'
  | 'mx-red'
  | 'nk-cream'
  | 'hmx-cloud'
  | 'hmx-xinhai'
  | 'vertex-v1'
  | 'ktt-kang-white'
  | 'akko-cream-yellow'
  // Tactiles (8)
  | 'boba-u4t'
  | 'holy-panda'
  | 'mx-brown'
  | 'baby-kangaroo'
  | 'akko-lavender'
  | 'durock-t1'
  | 'zealios-v2'
  | 'boba-u4-silent'
  // Clickies (4)
  | 'box-navy'
  | 'box-jade'
  | 'box-white'
  | 'mx-blue'
  // Silents (4)
  | 'silent-red'
  | 'bobagum-pink'
  | 'silent-black-ink'
  | 'lichicx-raw-silent'
  // Low-Profile (6)
  | 'lofree-ghost'
  | 'gateron-lp-red'
  | 'choc-sunset'
  | 'gateron-lp-wisteria'
  | 'choc-robin'
  | 'choc-twilight'
  | 'mx-silver'
  | 'box-red'
  | 'tangerine'
  | 'aqua-king'
  | 'mx-clear'
  | 'box-royal'
  | 'glorious-panda'
  | 'kailh-copper'
  | 'mx-green'
  | 'choc-red'
  | 'choc-brown'
  | 'choc-white'
  | 'gateron-yellow'
  | 'box-black'
  | 'gold-pink'
  | 'gateron-brown'
  | 'box-brown'
  | 'gateron-blue'
  | 'mx-silent-black'
  | 'choc-pink'
  | 'choc-navy'
  | 'choc-jade'
  | 'gateron-lp-blue'
  | 'gateron-lp-brown'
  | 'gateron-red'
  | 'gateron-black'
  | 'gateron-white'
  | 'gateron-silver'
  | 'akko-jelly-pink'
  | 'akko-matcha-green'
  | 'akko-silver'
  | 'akko-speed-silver'
  | 'silk-yellow'
  | 'silk-red'
  | 'tealios-v2'
  | 'boba-lt'
  | 'kailh-speed-silver'
  | 'ttc-flame-red'
  | 'akko-jelly-blue'
  | 'akko-jelly-purple'
  | 'halo-true'
  | 'kailh-pro-purple'
  | 'kailh-speed-bronze'
  | 'kailh-speed-gold'
  | 'mx-white'
  | 'box-silent-pink'
  | 'box-silent-brown'
  | 'sakurios'
  | 'ttc-bluish-white'
  | 'choc2-red'
  | 'choc2-brown'
  | 'choc2-blue'
  | 'mx-lp-red'
  | 'mx-lp-speed'
  | 'akko-creamy-blue-u1'
  | 'akko-piano-u1'
  | 'akko-crystal-silver-u1'
  | 'akko-creamy-purple-u1'
  | 'akko-creamy-yellow-u1'
  | 'akko-v5-creamy-blue-pro'
  | 'akko-v5-creamy-yellow-pro'
  | 'akko-astrolink'
  | 'akko-astroaim'
  | 'akko-flash'
  | 'akko-rosewood'
  | 'akko-botany'
  | 'akko-bittersweet'
  | 'akko-cilantro'
  | 'akko-stellar-rose'
  | 'akko-mirror'
  | 'akko-starlit'
  | 'akko-green-fog'
  | 'akko-dracula'
  | 'akko-creamy-cyan'
  | 'akko-fairy'
  | 'akko-penguin'
  | 'akko-v3-creamy-purple-pro'
  | 'akko-v3-matcha-green-pro'
  | 'akko-v3-crystal-pro'
  | 'akko-v3-silver-pro'
  | 'akko-v3-piano-pro'
  | 'akko-v3-creamy-black-pro'
  | 'akko-v3-creamy-blue-pro'
  | 'akko-v3-creamy-yellow'
  | 'akko-v3-creamy-blue'
  | 'akko-haze-pink'
  | 'akko-wine-white'
  | 'akko-wine-red'
  | 'akko-piano'
  | 'akko-crystal-wine-red'
  | 'akko-snow-blue-gray'
  | 'akko-air'
  | 'akko-crystal-silver'
  | 'akko-crystal-blue'
  | 'akko-crystal'
  | 'akko-pom-brown'
  | 'akko-pom-pink'
  | 'akko-pom-silver'
  | 'akko-jelly-black'
  | 'akko-jelly-white'
  | 'akko-sakura'
  | 'akko-starfish'
  | 'akko-sponge'
  | 'akko-lavender-cs'
  | 'akko-vintage-white'
  | 'akko-radiant-red'
  | 'akko-ocean-blue'
  | 'akko-rose-red'
  | 'akko-ttc-princess'
  | 'akko-ttc-demon'
  | 'ttc-gold-red'
  | 'ttc-gold-brown'
  | 'ttc-gold-blue'
  | 'gateron-orange'
  | 'gateron-pink'
  | 'gateron-smoothie'
  | 'gateron-cj'
  | 'gateron-north-pole'
  | 'gateron-quinn'
  | 'hmx-macchiato'
  | 'hmx-hyacinth'
  | 'leobog-graywood'
  | 'sp-star-meteor-white'
  | 'ktt-strawberry'
  | 'outemu-silent-peach'
  | 'haimu-heartbeat'
  | 'wuque-morandi'
  | 'box-pink';

export type StabilizerMod = 'stock' | 'lubed' | 'holee';

export type KeycapProfile = 'cherry' | 'oem' | 'osa' | 'asa' | 'mda' | 'sal' | 'mao' | 'sa' | 'mt3' | 'kat' | 'moa' | 'dsa' | 'xda' | 'low-profile' | 'ldsa' | 'mbk';
export type KeycapMaterial = 'pbt' | 'abs' | 'pc' | 'ceramic' | 'pudding' | 'pom' | 'wood' | 'metal' | 'jelly' | 'frosted' | 'marble';
export type LegendStyle = 'standard' | 'centered' | 'front' | 'large' | 'minimal' | 'blank';
export type OsLegendMode = 'mac' | 'win';
export type ArtisanId = 'none' | 'resin-koi' | 'brass-paw' | 'titanium-geo' | 'obsidian-peak' | 'sakura' | 'ringed-planet' | 'jellyfish' | 'mushroom' | 'volcano' | 'moon';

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
  x: number; // left edge in U units (relative to section origin)
  y: number; // top edge in U units (relative to section origin)
  width: number; // U units
  height: number; // U units
  row: number; // 0 = F-row/number top, 4 = bottom row
  zone: KeyZone;
  hasStabilizer?: boolean;
  stabOrientation?: 'horizontal' | 'vertical';
  rotY?: number;
  section?: number;
}

export interface LayoutSection {
  id: string;
  offsetX: number;
  offsetZ: number;
  yaw: number;
  width: number;
  depth: number;
  knobPos?: { x: number; y: number }; // local centered coordinates within section
  /** Case shape, clockwise from above, in local centered coordinates. A rectangle when left out. */
  outline?: Array<[number, number]>;
  /** Centre of the small status screen, on boards that have one. */
  screen?: { x: number; y: number };
  /** How far down the inner edge the cable between the halves plugs in. */
  jackY?: number;
}

export interface LayoutGeometry {
  id: LayoutId;
  category: LayoutCategory;
  isSplit: boolean;
  isAlice?: boolean;
  keys: KeyDef[];
  totalWidth: number;
  totalDepth: number;
  sections: LayoutSection[];
  knobPos?: { x: number; y: number }; // world centered scene coords (convenience)
}

export interface KeyboardConfig {
  name: string;
  formFactor: FormFactor;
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
      /** Colors for the top and bottom rows; the rows between are blended. */
      gradient?: [string, string];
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
  brand: string;
  formFactor: FormFactor;
  type: SwitchType;
  actuationG: number;
  bottomOutG: number;
  preTravelMm: number;
  totalTravelMm: number;
  materials: string;
  soundTag: SwitchSoundTag;
  soundProfile: string;
  description: string;
  housingTopColor: string;
  housingBottomColor: string;
  housingOpacity: number;
  /** Set when the lower half isn't the same plastic as the top. */
  bottomOpacity?: number;
  stemColor: string;
  /** A stem with dustproof walls around the cross. */
  walled?: boolean;
  /** A long stem that lands on the center post first. */
  longPole?: boolean;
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
  /** 0 is a bright clack, 1 a deep thock. */
  warmth: number;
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
