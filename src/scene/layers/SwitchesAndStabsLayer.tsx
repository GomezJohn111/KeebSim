import { useLayoutEffect, useMemo, useRef } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSwitchById } from '../../data/catalog';
import { getKeyWorldTransform } from '../../data/layouts';
import { KeyboardConfig, LayoutGeometry } from '../../types/keyboard';
import { keyStateBus } from '../../utils/keyStateBus';
import {
  getStemGeometry,
  getStemShape,
  getSwitchBottomHousingGeometry,
  getSwitchTopHousingGeometry,
  UNIT,
} from '../geometries';

interface SwitchesAndStabsLayerProps {
  layout: LayoutGeometry;
  config: KeyboardConfig;
  offset: number;
}

export function SwitchesAndStabsLayer({
  layout,
  config,
  offset,
}: SwitchesAndStabsLayerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bottomRef = useRef<THREE.InstancedMesh>(null);
  const topRef = useRef<THREE.InstancedMesh>(null);
  const stemRef = useRef<THREE.InstancedMesh>(null);
  const filmRef = useRef<THREE.InstancedMesh>(null);
  const ledRef = useRef<THREE.InstancedMesh>(null);

  const sw = getSwitchById(config.switch.id);
  const isLowProfile = config.formFactor === 'low-profile';
  const baseY = isLowProfile ? 0.18 : 0.34;
  const bottomY = isLowProfile ? 0.045 : 0.08;
  const bottomScaleY = isLowProfile ? 0.56 : 1;
  const topY = isLowProfile ? 0.12 : 0.22;
  const topScaleY = isLowProfile ? 0.58 : 1;
  const stemY = isLowProfile ? 0.205 : 0.34;
  const stemScaleY = isLowProfile ? 0.65 : 1;
  const filmY = isLowProfile ? 0.09 : 0.16;
  const ledY = isLowProfile ? 0.116 : 0.214;
  const stabY = isLowProfile ? 0.07 : 0.12;
  const stabScaleY = isLowProfile ? 0.65 : 1;
  const stemTravel = isLowProfile ? -0.075 : -0.11;

  const { keys, sections, totalWidth } = layout;
  const count = keys.length;

  const keyTransforms = useMemo(
    () => keys.map((k) => getKeyWorldTransform(k, sections)),
    [keys, sections]
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const stemOffsets = useRef<Float32Array>(new Float32Array(128));

  const switchTopGeom = useMemo(() => getSwitchTopHousingGeometry(), []);
  const switchBottomGeom = useMemo(() => getSwitchBottomHousingGeometry(), []);
  const stemGeom = useMemo(() => getStemGeometry(getStemShape(sw.id, sw.walled)), [sw.id, sw.walled]);
  const stabStemGeom = useMemo(() => getStemGeometry('mx'), []);
  const stabilizedKeys = useMemo(() => keys.filter((k) => k.hasStabilizer), [keys]);

  useLayoutEffect(() => {
    stemOffsets.current = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const t = keyTransforms[i];
      const wx = t.x * UNIT;
      const wz = t.z * UNIT;

      dummy.position.set(wx, bottomY, wz);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(1, bottomScaleY, 1);
      dummy.updateMatrix();
      bottomRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(wx, topY, wz);
      dummy.scale.set(1, topScaleY, 1);
      dummy.updateMatrix();
      topRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(wx, stemY, wz);
      dummy.scale.set(1, stemScaleY, 1);
      dummy.updateMatrix();
      stemRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(wx, filmY, wz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      filmRef.current?.setMatrixAt(i, dummy.matrix);

      // Offset LED slightly forward in the key's rotated local frame
      const lx = Math.sin(t.rotY) * 0.2;
      const lz = Math.cos(t.rotY) * 0.2;
      dummy.position.set(wx + lx, ledY, wz + lz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ledRef.current?.setMatrixAt(i, dummy.matrix);
    }
    if (bottomRef.current) bottomRef.current.instanceMatrix.needsUpdate = true;
    if (topRef.current) topRef.current.instanceMatrix.needsUpdate = true;
    if (stemRef.current) stemRef.current.instanceMatrix.needsUpdate = true;
    if (filmRef.current) filmRef.current.instanceMatrix.needsUpdate = true;
    if (ledRef.current) ledRef.current.instanceMatrix.needsUpdate = true;
  }, [keyTransforms, count, dummy, bottomY, bottomScaleY, topY, topScaleY, stemY, stemScaleY, filmY, ledY, stemGeom]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      const k = 1 - Math.exp(-9 * dt);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, baseY + offset, k);
    }

    // Live per-key MX cross stem depression (only uploads when moving)
    if (stemRef.current) {
      let dirty = false;
      const arr = stemOffsets.current;
      for (let i = 0; i < count; i++) {
        const key = keys[i];
        const pressed = keyStateBus.pressed.has(key.code);
        const target = pressed ? stemTravel : 0;
        const cur = arr[i];
        if (Math.abs(cur - target) > 0.001) {
          const speed = pressed ? 38 : 24;
          const next = THREE.MathUtils.lerp(cur, target, 1 - Math.exp(-speed * dt));
          arr[i] = Math.abs(next - target) < 0.001 ? target : next;
          const t = keyTransforms[i];
          dummy.position.set(t.x * UNIT, stemY + arr[i], t.z * UNIT);
          dummy.rotation.set(0, t.rotY, 0);
          dummy.scale.set(1, stemScaleY, 1);
          dummy.updateMatrix();
          stemRef.current.setMatrixAt(i, dummy.matrix);
          dirty = true;
        }
      }
      if (dirty) stemRef.current.instanceMatrix.needsUpdate = true;
    }

    // Per-key RGB animation (skips buffer upload when off)
    const time = state.clock.elapsedTime;
    const nowMs = performance.now();
    const { perKeyMode, perKeyColor, perKeyBrightness } = config.rgb;
    const isOff = perKeyMode === 'off' || perKeyBrightness <= 0.01;

    if (ledRef.current && (!isOff || ledRef.current.userData.lastRgbOff !== true)) {
      for (let i = 0; i < count; i++) {
        const key = keys[i];
        const wx = keyTransforms[i].x;
        if (isOff) {
          tmpColor.set('#22262E');
        } else if (perKeyMode === 'rainbow') {
          const hue = ((wx / Math.max(1, totalWidth) + 0.5) * 0.8 + time * 0.18) % 1;
          tmpColor.setHSL((hue + 1) % 1, 0.9, 0.56 * perKeyBrightness + 0.12);
        } else if (perKeyMode === 'breathing') {
          const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * 2.2));
          tmpColor.set(perKeyColor).multiplyScalar(pulse * perKeyBrightness * 1.45);
        } else if (perKeyMode === 'reactive') {
          const last = keyStateBus.lastPressedTime.get(key.code) ?? -99999;
          const age = (nowMs - last) / 1000;
          const glow = age < 0.75 ? Math.max(0, 1 - age / 0.75) : 0.14;
          tmpColor.set(perKeyColor).multiplyScalar(glow * perKeyBrightness * 1.85);
        } else {
          tmpColor.set(perKeyColor).multiplyScalar(perKeyBrightness * 1.4);
        }
        ledRef.current.setColorAt(i, tmpColor);
      }
      if (ledRef.current.instanceColor) ledRef.current.instanceColor.needsUpdate = true;
      ledRef.current.userData.lastRgbOff = isOff;
    }
  });

  const stabHousingColor =
    config.stabilizers === 'holee'
      ? '#26292E'
      : config.stabilizers === 'lubed'
        ? '#39404A'
        : '#B7BDC6';
  const wireColor = config.stabilizers === 'stock' ? '#D6DCE3' : '#B8A068';

  const bottomOpacity = sw.bottomOpacity ?? sw.housingOpacity;

  return (
    <group ref={groupRef} position={[0, baseY, 0]}>
      {/* Bottom housings */}
      <instancedMesh ref={bottomRef} args={[switchBottomGeom, undefined, count]} castShadow receiveShadow>
        <meshStandardMaterial
          color={sw.housingBottomColor}
          roughness={0.42}
          metalness={0.08}
          transparent={bottomOpacity < 1}
          opacity={bottomOpacity}
        />
      </instancedMesh>

      {/* Optional Switch Film seam */}
      <instancedMesh
        ref={filmRef}
        args={[undefined, undefined, count]}
        visible={config.switch.filmed}
      >
        <boxGeometry args={[0.606, 0.016, 0.606]} />
        <meshStandardMaterial color="#E5E9F0" roughness={0.35} transparent opacity={0.85} />
      </instancedMesh>

      {/* Top housings */}
      <instancedMesh ref={topRef} args={[switchTopGeom, undefined, count]} castShadow receiveShadow>
        <meshStandardMaterial
          color={sw.housingTopColor}
          roughness={sw.housingOpacity < 0.85 ? 0.18 : 0.44}
          metalness={0.08}
          transparent={sw.housingOpacity < 1}
          opacity={sw.housingOpacity}
        />
      </instancedMesh>

      {/* Stems. The depth offset stops edge-on slivers showing as specks through thin caps. */}
      <instancedMesh ref={stemRef} key={`stem_${getStemShape(sw.id, sw.walled)}`} args={[stemGeom, undefined, count]} castShadow>
        <meshStandardMaterial color={sw.stemColor} roughness={0.34} metalness={0.06} polygonOffset polygonOffsetFactor={1} />
      </instancedMesh>

      {/* Per-Key RGB Lenses */}
      <instancedMesh ref={ledRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.19, 0.03, 0.07]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Stabilizer Assemblies */}
      {stabilizedKeys.map((k) => {
        const t = getKeyWorldTransform(k, sections);
        const isVert = k.stabOrientation === 'vertical';
        const span = isVert ? (k.height >= 2 ? 0.52 : 0.4) : k.width >= 6 ? 2.15 : 0.54;
        return (
          <group
            key={`stab_${k.code}`}
            position={[t.x * UNIT, stabY, t.z * UNIT]}
            rotation={[0, t.rotY + (isVert ? Math.PI / 2 : 0), 0]}
            scale={[1, stabScaleY, 1]}
          >
            <RoundedBox args={[0.22, 0.22, 0.46]} radius={0.03} smoothness={2} position={[-span, 0.04, 0]} castShadow>
              <meshStandardMaterial color={stabHousingColor} roughness={0.4} />
            </RoundedBox>
            <mesh geometry={stabStemGeom} position={[-span, 0.2, 0]} castShadow>
              <meshStandardMaterial color={stabHousingColor} roughness={0.34} />
            </mesh>
            <RoundedBox args={[0.22, 0.22, 0.46]} radius={0.03} smoothness={2} position={[span, 0.04, 0]} castShadow>
              <meshStandardMaterial color={stabHousingColor} roughness={0.4} />
            </RoundedBox>
            <mesh geometry={stabStemGeom} position={[span, 0.2, 0]} castShadow>
              <meshStandardMaterial color={stabHousingColor} roughness={0.34} />
            </mesh>
            <mesh position={[0, -0.02, 0.21]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.025, 0.025, span * 2.02, 8]} />
              <meshStandardMaterial color={wireColor} metalness={0.92} roughness={0.18} />
            </mesh>
            {config.stabilizers === 'holee' && (
              <>
                <mesh position={[-span, 0.16, 0]}>
                  <boxGeometry args={[0.16, 0.03, 0.16]} />
                  <meshStandardMaterial color="#E09A94" roughness={0.85} />
                </mesh>
                <mesh position={[span, 0.16, 0]}>
                  <boxGeometry args={[0.16, 0.03, 0.16]} />
                  <meshStandardMaterial color="#E09A94" roughness={0.85} />
                </mesh>
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}
