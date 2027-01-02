import {
  CASE_COLOR_SWATCHES,
  CASE_FINISHES,
  CASE_FOAMS,
  CASE_MATERIALS,
  DESKMAT_COLORS,
  DESKMAT_MATERIALS,
  MOUNT_STYLES,
  PLATES,
  RGB_SWATCHES,
  STABILIZER_OPTIONS,
} from '../../data/catalog';
import { LAYOUT_OPTIONS } from '../../data/layouts';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { RgbMode, TapeModLayers } from '../../types/keyboard';
import { CaseArt, DeskmatArt, FoamArt, LayoutArt, PlateArt, StabArt } from '../art/PartArt';
import { playTap } from '../soundControls';
import { Section, Segmented, Slider, Swatches, Tile, TileGrid, Toggle } from '../ui';
import { FormFactorSection } from './SwitchesPanel';

const find = <T extends { id: string }>(list: T[], id: string) => list.find((o) => o.id === id) ?? list[0];

const LAYOUT_GROUPS = [
  { title: 'Standard', match: ['Standard'] },
  { title: 'Compact', match: ['Compact'] },
  { title: 'Ergonomic and split', match: ['Ergonomic', 'Split'] },
];

export function LayoutPanel() {
  const layout = useKeyboardStore((s) => s.config.layout);
  const hasKnob = useKeyboardStore((s) => s.config.hasKnob);
  const setLayout = useKeyboardStore((s) => s.setLayout);
  const setHasKnob = useKeyboardStore((s) => s.setHasKnob);
  return (
    <>
      {LAYOUT_GROUPS.map((g) => (
        <Section key={g.title} title={g.title}>
          <TileGrid cols={2}>
            {LAYOUT_OPTIONS.filter((o) => g.match.includes(o.category)).map((o) => (
              <Tile key={o.id} label={o.name} detail={o.keyCount} selected={o.id === layout} onClick={() => setLayout(o.id)}>
                <span className="w-full px-1.5">
                  <LayoutArt layout={o.id} size="100%" />
                </span>
              </Tile>
            ))}
          </TileGrid>
          {g.title === 'Standard' && layout === '75' && (
            <Toggle label="Volume knob" detail="Scroll to turn, click to mute" checked={hasKnob} onChange={setHasKnob} />
          )}
        </Section>
      ))}
      <FormFactorSection />
    </>
  );
}

export function CasePanel() {
  const { material, color, finish, mount } = useKeyboardStore((s) => s.config.case);
  const { setCase, setCaseMaterial, setCaseFinish, setMountStyle } = useKeyboardStore.getState();
  return (
    <>
      <Section title="Material" note={find(CASE_MATERIALS, material).soundNote}>
        <TileGrid>
          {CASE_MATERIALS.map((m) => (
            <Tile key={m.id} label={m.name} selected={m.id === material} onClick={() => setCaseMaterial(m.id)}>
              <CaseArt material={m.id} color={color} size={88} />
            </Tile>
          ))}
        </TileGrid>
      </Section>
      {material !== 'wood' && (
        <>
          <Section title="Color">
            <Swatches label="Case color" colors={CASE_COLOR_SWATCHES.map((s) => s.color)} value={color} onChange={(c) => setCase({ color: c })} />
          </Section>
          <Section title="Finish">
            <Segmented label="Case finish" options={CASE_FINISHES.map((f) => ({ id: f.id, label: f.name }))} value={finish} onChange={setCaseFinish} />
          </Section>
        </>
      )}
      <Section title="Mount" note={find(MOUNT_STYLES, mount).soundNote}>
        <Segmented label="Mount" options={MOUNT_STYLES.map((m) => ({ id: m.id, label: m.name.replace(' Mount', '') }))} value={mount} onChange={setMountStyle} />
      </Section>
    </>
  );
}

const TAPE: Array<{ id: TapeModLayers; label: string }> = [
  { id: 0, label: 'None' },
  { id: 1, label: '1 layer' },
  { id: 2, label: '2 layers' },
  { id: 3, label: '3 layers' },
];

export function InsidePanel() {
  const plate = useKeyboardStore((s) => s.config.plate);
  const mods = useKeyboardStore((s) => s.config.mods);
  const stabilizers = useKeyboardStore((s) => s.config.stabilizers);
  const exploded = useKeyboardStore((s) => s.exploded);
  const { setPlate, setMods, setCaseFoam, setTapeModLayers, setStabilizers, setExploded } = useKeyboardStore.getState();
  const currentPlate = find(PLATES, plate);
  return (
    <>
      <Toggle label="Take the board apart" detail="See every layer in place" checked={exploded} onChange={setExploded} />
      <Section title="Plate" note={`${currentPlate.stiffness}. ${currentPlate.soundNote}`}>
        <TileGrid>
          {PLATES.map((p) => (
            <Tile key={p.id} label={p.name.replace(/ \(.*\)|Sandblasted /, '')} selected={p.id === plate} onClick={() => setPlate(p.id)}>
              <PlateArt material={p.id} color={p.color} opacity={p.opacity} size={80} />
            </Tile>
          ))}
        </TileGrid>
      </Section>
      <Section title="Case foam" note={find(CASE_FOAMS, mods.caseFoam).soundNote}>
        <TileGrid cols={4}>
          {CASE_FOAMS.map((f) => (
            <Tile key={f.id} label={f.shortName} selected={f.id === mods.caseFoam} onClick={() => setCaseFoam(f.id)}>
              <FoamArt kind={f.id} color={f.color} size={60} />
            </Tile>
          ))}
        </TileGrid>
      </Section>
      <Section title="Sound layers">
        <div>
          <Toggle label="Plate foam" detail="Takes the ring off the plate" checked={mods.plateFoam} onChange={(v) => setMods({ plateFoam: v })} />
          <Toggle label="PE switch pad" detail="Adds a marbly pop" checked={mods.peSwitchPad} onChange={(v) => setMods({ peSwitchPad: v })} />
          <Toggle label="Force break pads" detail="Stops metal cases ringing" checked={mods.forceBreak} onChange={(v) => setMods({ forceBreak: v })} />
        </div>
      </Section>
      <Section title="Tape on the circuit board" note="Each layer makes the sound deeper and rounder">
        <Segmented label="Tape layers" options={TAPE} value={mods.tapeModLayers} onChange={setTapeModLayers} />
      </Section>
      <Section
        title="Stabilizers"
        note={`${find(STABILIZER_OPTIONS, stabilizers).description} Only Space, Enter, Shift and Backspace have them, so other keys don't change.`}
        action={
          <button type="button" onClick={() => playTap('space')} className="text-[12px] text-muted underline decoration-line underline-offset-4 hover:text-ink">
            Tap the spacebar
          </button>
        }
      >
        <TileGrid>
          {STABILIZER_OPTIONS.map((o) => (
            <Tile
              key={o.id}
              label={o.name}
              selected={o.id === stabilizers}
              onClick={() => {
                setStabilizers(o.id);
                // Picking one plays the key it can be heard on
                playTap('space');
              }}
            >
              <StabArt mod={o.id} size={80} />
            </Tile>
          ))}
        </TileGrid>
      </Section>
    </>
  );
}

const LIGHT_MODES: Array<{ id: RgbMode; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'static', label: 'Steady' },
  { id: 'breathing', label: 'Breathe' },
  { id: 'rainbow', label: 'Rainbow' },
  { id: 'reactive', label: 'React' },
];

function Light({ title, modes, mode, color, brightness, onMode, onColor, onBrightness }: {
  title: string;
  modes: typeof LIGHT_MODES;
  mode: RgbMode;
  color: string;
  brightness: number;
  onMode: (m: RgbMode) => void;
  onColor: (c: string) => void;
  onBrightness: (b: number) => void;
}) {
  return (
    <Section title={title}>
      <Segmented label={title} options={modes} value={mode} onChange={onMode} />
      {mode !== 'off' && (
        <div className="space-y-3 pt-1">
          {mode !== 'rainbow' && <Swatches label={`${title} color`} colors={RGB_SWATCHES} value={color} onChange={onColor} />}
          <Slider label={`${title} brightness`} min={0.1} step={0.05} value={brightness} onChange={onBrightness} className="w-full" />
        </div>
      )}
    </Section>
  );
}

export function DeskPanel() {
  const deskmat = useKeyboardStore((s) => s.config.deskmat);
  const rgb = useKeyboardStore((s) => s.config.rgb);
  const { setDeskmat, setDeskmatMaterial, setRgb, setPerKeyRgbMode, setUnderglowRgbMode } = useKeyboardStore.getState();
  return (
    <>
      <Section title="Surface" note={find(DESKMAT_MATERIALS, deskmat.material).soundNote}>
        <TileGrid>
          {DESKMAT_MATERIALS.map((d) => (
            <Tile key={d.id} label={d.name} selected={d.id === deskmat.material} onClick={() => setDeskmatMaterial(d.id, d.defaultColor)}>
              <DeskmatArt material={d.id} color={d.id === deskmat.material ? deskmat.color : d.defaultColor} size={84} />
            </Tile>
          ))}
        </TileGrid>
        {deskmat.material !== 'none' && (
          <div className="pt-1">
            <Swatches label="Surface color" colors={DESKMAT_COLORS} value={deskmat.color} onChange={(color) => setDeskmat({ color })} />
          </div>
        )}
      </Section>
      <Light
        title="Light under the keys"
        modes={LIGHT_MODES}
        mode={rgb.perKeyMode}
        color={rgb.perKeyColor}
        brightness={rgb.perKeyBrightness}
        onMode={setPerKeyRgbMode}
        onColor={(perKeyColor) => setRgb({ perKeyColor })}
        onBrightness={(perKeyBrightness) => setRgb({ perKeyBrightness })}
      />
      <Light
        title="Light under the case"
        modes={LIGHT_MODES.filter((m) => m.id !== 'reactive')}
        mode={rgb.underglowMode}
        color={rgb.underglowColor}
        brightness={rgb.underglowBrightness}
        onMode={setUnderglowRgbMode}
        onColor={(underglowColor) => setRgb({ underglowColor })}
        onBrightness={(underglowBrightness) => setRgb({ underglowBrightness })}
      />
    </>
  );
}
