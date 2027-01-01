import {
  ArtisanId,
  CaseFinish,
  CaseFoamType,
  CaseMaterial,
  DeskmatMaterial,
  KeycapMaterial,
  KeycapProfile,
  LegendStyle,
  MountStyle,
  PlateMaterial,
  StabilizerMod,
  SwitchId,
  SwitchSpec,
} from '../types/keyboard';

export const SWITCHES: SwitchSpec[] = [
  {
    id: 'alpaca',
    name: 'Alpaca Linear',
    shortName: 'Alpaca',
    type: 'Linear',
    actuationG: 48,
    bottomOutG: 62,
    soundProfile: 'Smooth Thock',
    description: 'Factory-favored JWK linear with a crisp, silky bottom-out.',
    housingTopColor: '#A96B7D',
    housingBottomColor: '#7F4D5D',
    housingOpacity: 0.94,
    stemColor: '#E8CDD4',
    baseSamplePack: 'eg-oreo',
    dsp: { pitch: 0.99, lowDb: 2.5, midDb: 1.5, highDb: -0.5, clickBar: 0, tactileBump: 0, dampening: 0 },
  },
  {
    id: 'milky-yellow',
    name: 'Gateron Milky Yellow Pro',
    shortName: 'Milky Yellow',
    type: 'Linear',
    actuationG: 50,
    bottomOutG: 62,
    soundProfile: 'Warm Creamy',
    description: 'Iconic smooth linear with milky nylon diffusion and soft bass.',
    housingTopColor: '#F1EFE7',
    housingBottomColor: '#25272C',
    housingOpacity: 0.86,
    stemColor: '#E6B84C',
    baseSamplePack: 'eg-oreo',
    dsp: { pitch: 0.95, lowDb: 3.1, midDb: 1.8, highDb: -1.6, clickBar: 0, tactileBump: 0, dampening: 0.06 },
  },
  {
    id: 'black-ink',
    name: 'Gateron Black Ink V2',
    shortName: 'Black Ink V2',
    type: 'Linear',
    actuationG: 60,
    bottomOutG: 70,
    soundProfile: 'Deep Clack',
    description: 'Smoky translucent housing known for deep, muted richness.',
    housingTopColor: '#2B2E34',
    housingBottomColor: '#1E2025',
    housingOpacity: 0.78,
    stemColor: '#17191D',
    baseSamplePack: 'cherrymx-black-pbt',
    dsp: { pitch: 0.91, lowDb: 4.0, midDb: 0.5, highDb: -2.0, clickBar: 0, tactileBump: 0, dampening: 0.1 },
  },
  {
    id: 'mx-black',
    name: 'Cherry MX Black Hyperglide',
    shortName: 'MX Black',
    type: 'Linear',
    actuationG: 60,
    bottomOutG: 80,
    soundProfile: 'Classic Clack',
    description: 'Heavy nylon linear treasured for crisp, authoritative top-mount clack.',
    housingTopColor: '#26282E',
    housingBottomColor: '#1D1F24',
    housingOpacity: 1,
    stemColor: '#141518',
    baseSamplePack: 'cherrymx-black-pbt',
    dsp: { pitch: 1.01, lowDb: 1.6, midDb: 2.2, highDb: 1.8, clickBar: 0, tactileBump: 0, dampening: 0 },
  },
  {
    id: 'nk-cream',
    name: 'NovelKeys Cream',
    shortName: 'NK Cream',
    type: 'Linear',
    actuationG: 55,
    bottomOutG: 70,
    soundProfile: 'Marbly Pop',
    description: 'Full POM housing with an unmistakable sharp, long-pole clack.',
    housingTopColor: '#E9DFCE',
    housingBottomColor: '#DDD1BD',
    housingOpacity: 1,
    stemColor: '#F3ECE0',
    baseSamplePack: 'cherrymx-red-abs',
    dsp: { pitch: 1.07, lowDb: -1.0, midDb: 3.5, highDb: 2.5, clickBar: 0, tactileBump: 0, dampening: 0 },
  },
  {
    id: 'oil-king',
    name: 'Gateron Oil King',
    shortName: 'Oil King',
    type: 'Linear',
    actuationG: 55,
    bottomOutG: 80,
    soundProfile: 'Creamy Bass',
    description: 'Ultra-smooth factory-lubed dark linear with creamy low resonance.',
    housingTopColor: '#23242A',
    housingBottomColor: '#18191E',
    housingOpacity: 1,
    stemColor: '#2B2D35',
    baseSamplePack: 'topre-purple-hybrid-pbt',
    dsp: { pitch: 0.87, lowDb: 5.0, midDb: 1.0, highDb: -3.2, clickBar: 0, tactileBump: 0, dampening: 0.15 },
  },
  {
    id: 'boba-u4t',
    name: 'Gazzew Boba U4T',
    shortName: 'Boba U4T',
    type: 'Tactile',
    actuationG: 62,
    bottomOutG: 68,
    soundProfile: 'Thocky Tactile',
    description: 'Big rounded D-bump tactile with a bold, warm “thock” signature.',
    housingTopColor: '#EFE6D8',
    housingBottomColor: '#E5DAC8',
    housingOpacity: 1,
    stemColor: '#F7F3EA',
    baseSamplePack: 'eg-crystal-purple',
    dsp: { pitch: 0.9, lowDb: 4.5, midDb: 2.2, highDb: -1.5, clickBar: 0, tactileBump: 0.55, dampening: 0.05 },
  },
  {
    id: 'holy-panda',
    name: 'Holy Panda',
    shortName: 'Holy Panda',
    type: 'Tactile',
    actuationG: 60,
    bottomOutG: 67,
    soundProfile: 'Snappy Pop',
    description: 'Iconic long-pole tactile with a bright, percussive wooden snap.',
    housingTopColor: '#DDD2C5',
    housingBottomColor: '#CFC2B2',
    housingOpacity: 1,
    stemColor: '#F38B5E',
    baseSamplePack: 'cherrymx-brown-pbt',
    dsp: { pitch: 1.05, lowDb: 1.0, midDb: 4.0, highDb: 2.2, clickBar: 0, tactileBump: 0.65, dampening: 0 },
  },
  {
    id: 'mx-brown',
    name: 'Cherry MX Brown',
    shortName: 'MX Brown',
    type: 'Tactile',
    actuationG: 45,
    bottomOutG: 55,
    soundProfile: 'Light Tactile',
    description: 'Classic subtle tactile bump balanced for gaming and daily typing.',
    housingTopColor: '#3A3E45',
    housingBottomColor: '#26292E',
    housingOpacity: 0.92,
    stemColor: '#8B5A3C',
    baseSamplePack: 'cherrymx-brown-pbt',
    dsp: { pitch: 1.02, lowDb: 0, midDb: 1.2, highDb: 0.5, clickBar: 0, tactileBump: 0.25, dampening: 0 },
  },
  {
    id: 'box-navy',
    name: 'Kailh Box Navy',
    shortName: 'Box Navy',
    type: 'Clicky',
    actuationG: 60,
    bottomOutG: 90,
    soundProfile: 'Thick Click Bar',
    description: 'Heavy spring & thick click bar producing unmistakable sharp snaps.',
    housingTopColor: '#DCE8F0',
    housingBottomColor: '#C5D8E5',
    housingOpacity: 0.72,
    stemColor: '#2B5B84',
    baseSamplePack: 'cherrymx-blue-pbt',
    dsp: { pitch: 1.08, lowDb: -1.5, midDb: 2.5, highDb: 4.8, clickBar: 0.85, tactileBump: 0.5, dampening: 0 },
  },
  {
    id: 'mx-blue',
    name: 'Cherry MX Blue',
    shortName: 'MX Blue',
    type: 'Clicky',
    actuationG: 50,
    bottomOutG: 60,
    soundProfile: 'Crisp Click',
    description: 'Bright click-jacket feedback reminiscent of vintage terminals.',
    housingTopColor: '#363A42',
    housingBottomColor: '#23262B',
    housingOpacity: 0.92,
    stemColor: '#3897D3',
    baseSamplePack: 'cherrymx-blue-pbt',
    dsp: { pitch: 1.12, lowDb: -2.0, midDb: 1.8, highDb: 4.2, clickBar: 0.62, tactileBump: 0.3, dampening: 0 },
  },
  {
    id: 'silent-red',
    name: 'Cherry Silent Red',
    shortName: 'Silent Red',
    type: 'Silent',
    actuationG: 45,
    bottomOutG: 58,
    soundProfile: 'Whisper Damp',
    description: 'Integrated rubber dampeners built for late-night & office quiet.',
    housingTopColor: '#484D56',
    housingBottomColor: '#2E3239',
    housingOpacity: 0.82,
    stemColor: '#C94B57',
    baseSamplePack: 'topre-purple-hybrid-pbt',
    dsp: { pitch: 0.85, lowDb: -2.0, midDb: -2.5, highDb: -6.5, clickBar: 0, tactileBump: 0, dampening: 0.72 },
  },
];

export const CASE_MATERIALS: Array<{
  id: CaseMaterial;
  name: string;
  tagline: string;
  soundNote: string;
  metalness: number;
  roughness: number;
  opacity: number;
}> = [
  { id: 'aluminum', name: 'Aluminum 6063', tagline: 'CNC Machined', soundNote: 'Clean, resonant & crisp', metalness: 0.82, roughness: 0.28, opacity: 1 },
  { id: 'polycarbonate', name: 'Polycarbonate', tagline: 'Frosted Clear', soundNote: 'Deep, muted & warm', metalness: 0.05, roughness: 0.32, opacity: 0.72 },
  { id: 'acrylic', name: 'Stacked Acrylic', tagline: 'Diffused Glow', soundNote: 'Hollow & poppy', metalness: 0.02, roughness: 0.2, opacity: 0.7 },
  { id: 'wood', name: 'Walnut Wood', tagline: 'Hand-Finished', soundNote: 'Organic & rich thock', metalness: 0.0, roughness: 0.72, opacity: 1 },
  { id: 'abs', name: 'ABS Plastic', tagline: 'Lightweight Shell', soundNote: 'Balanced mid-range', metalness: 0.02, roughness: 0.48, opacity: 1 },
];

export const CASE_FINISHES: Array<{ id: CaseFinish; name: string }> = [
  { id: 'anodized', name: 'Anodized' },
  { id: 'matte', name: 'Matte' },
  { id: 'frosted', name: 'Frosted' },
  { id: 'brushed', name: 'Brushed' },
  { id: 'glossy', name: 'Glossy' },
];

export const MOUNT_STYLES: Array<{
  id: MountStyle;
  name: string;
  soundNote: string;
}> = [
  { id: 'gasket', name: 'Gasket Mount', soundNote: 'Isolated, soft & creamy' },
  { id: 'top', name: 'Top Mount', soundNote: 'Firm, crisp & classic clack' },
  { id: 'tray', name: 'Tray Mount', soundNote: 'Stiff, louder case ping' },
];

export const CASE_COLOR_SWATCHES: Array<{ name: string; color: string }> = [
  { name: 'E-White', color: '#ECECE7' },
  { name: 'Silver', color: '#C8CDD3' },
  { name: 'Space Gray', color: '#4B5059' },
  { name: 'Midnight', color: '#1D1F25' },
  { name: 'Cream', color: '#E4DAC6' },
  { name: 'Sage', color: '#879886' },
  { name: 'Navy', color: '#273852' },
  { name: 'Burgundy', color: '#642C36' },
  { name: 'Walnut', color: '#6D4C37' },
  { name: 'Frost Clear', color: '#DCE4EC' },
];

export const PLATES: Array<{
  id: PlateMaterial;
  name: string;
  shortName: string;
  stiffness: string;
  soundNote: string;
  color: string;
  metalness: number;
  roughness: number;
  opacity: number;
}> = [
  { id: 'aluminum', name: 'Aluminum', shortName: 'Alu', stiffness: 'Medium-Stiff', soundNote: 'Neutral crisp clack', color: '#C9CFD6', metalness: 0.85, roughness: 0.28, opacity: 1 },
  { id: 'brass', name: 'Sandblasted Brass', shortName: 'Brass', stiffness: 'Very Stiff', soundNote: 'Bright, sharp & dense', color: '#C6A358', metalness: 0.9, roughness: 0.24, opacity: 1 },
  { id: 'polycarbonate', name: 'Polycarbonate', shortName: 'PC', stiffness: 'Soft Flex', soundNote: 'Deep muted thock', color: '#D7E2EC', metalness: 0.05, roughness: 0.34, opacity: 0.72 },
  { id: 'fr4', name: 'FR4 (Fiberglass)', shortName: 'FR4', stiffness: 'Balanced', soundNote: 'Warm & slightly poppy', color: '#21262B', metalness: 0.15, roughness: 0.52, opacity: 1 },
  { id: 'pom', name: 'POM (Delrin)', shortName: 'POM', stiffness: 'Bouncy Soft', soundNote: 'Creamy, round & deep', color: '#2C2F36', metalness: 0.02, roughness: 0.44, opacity: 1 },
  { id: 'carbon-fiber', name: 'Carbon Fiber', shortName: 'CF', stiffness: 'Stiff & Light', soundNote: 'Snappy high-mid bite', color: '#2B2E33', metalness: 0.32, roughness: 0.38, opacity: 1 },
];

export const CASE_FOAMS: Array<{
  id: CaseFoamType;
  name: string;
  shortName: string;
  soundNote: string;
  color: string;
}> = [
  { id: 'none', name: 'No Foam', shortName: 'None', soundNote: 'Open resonance', color: '#CBD2DA' },
  { id: 'poron', name: 'Poron Foam', shortName: 'Poron', soundNote: 'Soft, warm thock', color: '#26292E' },
  { id: 'eva', name: 'EVA Foam', shortName: 'EVA', soundNote: 'Firm & balanced', color: '#393E47' },
  { id: 'silicone', name: 'Silicone Pour', shortName: 'Silicone', soundNote: 'Ultra-dense damp', color: '#7D8590' },
];

export const STABILIZER_OPTIONS: Array<{
  id: StabilizerMod;
  name: string;
  soundNote: string;
  description: string;
}> = [
  {
    id: 'stock',
    name: 'Stock Dry',
    soundNote: 'Audible wire rattle',
    description: 'Factory unlubed stabilizers with noticeable tick on Spacebar & Enter.',
  },
  {
    id: 'lubed',
    name: 'Lubed & Tuned',
    soundNote: 'Clean & balanced',
    description: 'Krytox 205g0 on housings & XHT-BDZ on balanced wires.',
  },
  {
    id: 'holee',
    name: 'Holee / Band-Aid',
    soundNote: 'Zero tick, thocky',
    description: 'Stem-insert tape cushion completely silences wire-to-plastic chatter.',
  },
];

export const KEYCAP_PROFILES: Array<{
  id: KeycapProfile;
  name: string;
  heightNote: string;
  soundNote: string;
}> = [
  { id: 'cherry', name: 'Cherry', heightNote: 'Low sculpted', soundNote: 'Balanced clack' },
  { id: 'oem', name: 'OEM', heightNote: 'Mid sculpted', soundNote: 'Slightly hollow' },
  { id: 'sa', name: 'SA', heightNote: 'High spherical', soundNote: 'Deep resonant thock' },
  { id: 'xda', name: 'XDA', heightNote: 'Uniform flat', soundNote: 'Muted crisp tone' },
];

export const KEYCAP_MATERIALS: Array<{
  id: KeycapMaterial;
  name: string;
  soundNote: string;
}> = [
  { id: 'pbt', name: 'PBT Double-Shot', soundNote: 'Deeper matte texture' },
  { id: 'abs', name: 'ABS Double-Shot', soundNote: 'Brighter crisp clack' },
];

export const LEGEND_STYLES: Array<{ id: LegendStyle; name: string }> = [
  { id: 'standard', name: 'Standard' },
  { id: 'minimal', name: 'Minimal' },
  { id: 'blank', name: 'Blank' },
];

export interface ColorwayPreset {
  id: string;
  name: string;
  colors: {
    alpha: string;
    modifier: string;
    accent: string;
    space: string;
    legend: string;
  };
}

export const KEYCAP_COLORWAYS: ColorwayPreset[] = [
  {
    id: 'bow',
    name: 'Minimal BoW',
    colors: { alpha: '#F5F5F2', modifier: '#E5E6E3', accent: '#1D1D1F', space: '#F5F5F2', legend: '#1D1D1F' },
  },
  {
    id: 'wob',
    name: 'Classic WoB',
    colors: { alpha: '#22252B', modifier: '#1B1D22', accent: '#E07A5F', space: '#22252B', legend: '#EFEFE9' },
  },
  {
    id: 'matcha',
    name: 'Botanical Matcha',
    colors: { alpha: '#EAE7DD', modifier: '#5C705C', accent: '#3B4B3C', space: '#5C705C', legend: '#232B24' },
  },
  {
    id: '9009',
    name: 'Retro 9009',
    colors: { alpha: '#E4DED1', modifier: '#C2BCB0', accent: '#7D927D', space: '#C6827B', legend: '#33312E' },
  },
  {
    id: 'olivia',
    name: 'Olivia Rose',
    colors: { alpha: '#F2EFEA', modifier: '#2B2C32', accent: '#D89A94', space: '#D89A94', legend: '#292A2F' },
  },
  {
    id: 'nord',
    name: 'Nord Slate',
    colors: { alpha: '#3B4252', modifier: '#2E3440', accent: '#7C9FB0', space: '#3B4252', legend: '#E5E9F0' },
  },
  {
    id: 'bento',
    name: 'Bento Coral',
    colors: { alpha: '#F0ECE3', modifier: '#3C5970', accent: '#DF6D5B', space: '#DF6D5B', legend: '#2A3945' },
  },
  {
    id: 'mizu',
    name: 'Arctic Mizu',
    colors: { alpha: '#EEF4F8', modifier: '#2F455C', accent: '#8CC0DE', space: '#8CC0DE', legend: '#1F3042' },
  },
  {
    id: 'espresso',
    name: 'Warm Espresso',
    colors: { alpha: '#EFE8DC', modifier: '#3B302A', accent: '#B37A55', space: '#3B302A', legend: '#2A221E' },
  },
  {
    id: 'cyber',
    name: 'Vapor Ice',
    colors: { alpha: '#DDE6EE', modifier: '#334155', accent: '#38BDF8', space: '#38BDF8', legend: '#1E293B' },
  },
];

export const ARTISANS: Array<{
  id: ArtisanId;
  name: string;
  materialNote: string;
}> = [
  { id: 'none', name: 'Standard Esc', materialNote: 'Matches set' },
  { id: 'resin-koi', name: 'Resin Koi Dome', materialNote: 'Clear cast resin' },
  { id: 'brass-paw', name: 'Brass Cat Paw', materialNote: 'Machined gold brass' },
  { id: 'titanium-geo', name: 'Titanium Prism', materialNote: 'Faceted alloy' },
  { id: 'obsidian-peak', name: 'Obsidian Peak', materialNote: 'Sculpted matte slate' },
];

export const DESKMAT_MATERIALS: Array<{
  id: DeskmatMaterial;
  name: string;
  soundNote: string;
  defaultColor: string;
  roughness: number;
  metalness: number;
}> = [
  { id: 'none', name: 'Floating Studio', soundNote: 'Pure borderless stage', defaultColor: '#F5F5F7', roughness: 1, metalness: 0 },
  { id: 'cloth', name: 'Woven Cloth', soundNote: 'Clean muted base', defaultColor: '#DCDCE0', roughness: 0.92, metalness: 0 },
  { id: 'felt', name: 'Wool Felt', soundNote: 'Warm soft dampening', defaultColor: '#505359', roughness: 0.98, metalness: 0 },
  { id: 'wood-desk', name: 'Bare Wood Desk', soundNote: 'Livelier table echo', defaultColor: '#B89572', roughness: 0.65, metalness: 0.02 },
  { id: 'glass', name: 'Tempered Glass', soundNote: 'Bright crisp bounce', defaultColor: '#CFE0E8', roughness: 0.14, metalness: 0.1 },
];

export const DESKMAT_COLORS = [
  '#DCDCE0',
  '#E9E5DC',
  '#505359',
  '#23262C',
  '#5E6D61',
  '#3A4A60',
  '#B89572',
  '#8C6850',
];

export const RGB_SWATCHES = [
  '#FFFFFF',
  '#7DD3FC',
  '#0A84FF',
  '#34D399',
  '#FBBF24',
  '#FB7185',
  '#F97316',
  '#BFDBFE',
];

export function getSwitchById(id: SwitchId): SwitchSpec {
  return SWITCHES.find((s) => s.id === id) ?? SWITCHES[0];
}
