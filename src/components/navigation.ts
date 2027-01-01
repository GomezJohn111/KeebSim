import { useKeyboardStore } from '../store/useKeyboardStore';
import { CustomizerTab } from '../types/keyboard';

/** The whole app in one row. "Inside" gathers everything hidden between the case and the switches. */
export const SECTIONS: ReadonlyArray<{ id: string; label: string; tabs: CustomizerTab[] }> = [
  { id: 'layout', label: 'Layout', tabs: ['layout'] },
  { id: 'case', label: 'Case', tabs: ['case'] },
  { id: 'switches', label: 'Switches', tabs: ['switches'] },
  { id: 'keycaps', label: 'Keycaps', tabs: ['keycaps'] },
  { id: 'inside', label: 'Inside', tabs: ['plate', 'mods', 'stabilizers'] },
  { id: 'rgb-desk', label: 'Desk', tabs: ['rgb-desk'] },
];

export const sectionOf = (tab: CustomizerTab) => SECTIONS.find((s) => s.tabs.includes(tab)) ?? SECTIONS[0];

export function openSection(tab: CustomizerTab) {
  const s = useKeyboardStore.getState();
  s.setUiMode('build');
  s.setActiveTab(tab);
  s.setSidebarCollapsed(false);
}
