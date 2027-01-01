import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSwitchById } from '../../data/catalog';
import { KeyboardConfig, KeyDef } from '../../types/keyboard';
import { keyStateBus } from '../../utils/keyStateBus';
import { getMxCrossStemGeometry, getSwitchTopHousingGeometry, UNIT } from '../geometries';

interface SwitchesAndStabsLayerProps {
  keys: KeyDef[];
  totalWidth: number;
  totalDepth: number;
  config: KeyboardConfig;
  offset: number;
}

export function SwitchesAndStabsLayer({
  keys,
  totalWidth,
  totalDepth,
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
  const count = keys.length;
  const cx = totalWidth / 2;
  const cz = totalDepth / 2;

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);
  const stemOffsets = useRef<Float32Array>(new Float32Array(128));

  const switchTopGeom = useMemo(() => getSwitchTopHousingGeometry(), []);
  const crossStemGeom = useMemo(() => getMxCrossStemGeometry(), []);
  const stabilizedKeys = useMemo(() => keys.filter((k) => k.hasStabilizer), [keys]);

  useLayoutEffect(() => {
    stemOffsets.current = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const k = keys[i];
      const x = (k.x + k.width / 2 - cx) * UNIT;
      const z = (k.y + k.height / 2 - cz) * UNIT;

      dummy.position.set(x, 0.08, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bottomRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.24, z);
      dummy.updateMatrix();
      topRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.36, z);
      dummy.updateMatrix();
      stemRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.16, z);
      dummy.updateMatrix();
      filmRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.32, z + 0.18);
      dummy.updateMatrix();
      ledRef.current?.setMatrixAt(i, dummy.matrix);
    }
    if (bottomRef.current) bottomRef.current.instanceMatrix.needsUpdate = true;
    if (topRef.current) topRef.current.instanceMatrix.needsUpdate = true;
    if (stemRef.current) stemRef.current.instanceMatrix.needsUpdate = true;
    if (filmRef.current) filmRef.current.instanceMatrix.needsUpdate = true;
    if (ledRef.current) ledRef.current.instanceMatrix.needsUpdate = true;
  }, [keys, count, cx, cz, dummy]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      const k = 1 - Math.exp(-9 * dt);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.38 + offset, k);
    }

    // Live per-key MX cross stem depression (only uploads when moving)
    if (stemRef.current) {
      let dirty = false;
      const arr = stemOffsets.current;
      for (let i = 0; i < count; i++) {
        const key = keys[i];
        const pressed = keyStateBus.pressed.has(key.code);
        const target = pressed ? -0.11 : 0;
        const cur = arr[i];
        if (Math.abs(cur - target) > 0.001) {
          const speed = pressed ? 38 : 24;
          const next = THREE.MathUtils.lerp(cur, target, 1 - Math.exp(-speed * dt));
          arr[i] = Math.abs(next - target) < 0.001 ? target : next;
          const x = (key.x + key.width / 2 - cx) * UNIT;
          const z = (key.y + key.height / 2 - cz) * UNIT;
          dummy.position.set(x, 0.36 + arr[i], z);
          dummy.updateMatrix();
          stemRef.current.setMatrixAt(i, dummy.matrix);
          dirty = true;
        }
      }
      if (dirty) stemRef.current.instanceMatrix.needsUpdate = true;
    }

    // Per-key RGB animation (skips buffer upload when off)
    const t = state.clock.elapsedTime;
    const nowMs = performance.now();
    const { perKeyMode, perKeyColor, perKeyBrightness } = config.rgb;
    const isOff = perKeyMode === 'off' || perKeyBrightness <= 0.01;

    if (ledRef.current && (!isOff || ledRef.current.userData.lastRgbOff !== true)) {
      for (let i = 0; i < count; i++) {
        const key = keys[i];
        if (isOff) {
          tmpColor.set('#22262E');
        } else if (perKeyMode === 'rainbow') {
          const hue = ((key.x / Math.max(1, totalWidth)) * 0.8 + t * 0.18) % 1;
          tmpColor.setHSL(hue, 0.9, 0.56 * perKeyBrightness + 0.12);
        } else if (perKeyMode === 'breathing') {
          const pulse = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.2));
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

  return (
    <group ref={groupRef} position={[0, 0.38, 0]}>
      {/* Bottom Housings */}
      <instancedMesh ref={bottomRef} args={[undefined, undefined, count]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.18, 0.56]} />
        <meshStandardMaterial
          color={sw.housingBottomColor}
          roughness={0.42}
          metalness={0.08}
          transparent={sw.housingOpacity < 1}
          opacity={sw.housingOpacity}
        />
      </instancedMesh>

      {/* Optional Switch Film seam */}
      <instancedMesh
        ref={filmRef}
        args={[undefined, undefined, count]}
        visible={config.switch.filmed}
      >
        <boxGeometry args={[0.59, 0.025, 0.59]} />
        <meshStandardMaterial color="#E5E9F0" roughness={0.35} transparent opacity={0.85} />
      </instancedMesh>

      {/* Tapered Top Housings */}
      <instancedMesh ref={topRef} args={[switchTopGeom, undefined, count]} castShadow receiveShadow>
        <meshStandardMaterial
          color={sw.housingTopColor}
          roughness={sw.housingOpacity < 0.85 ? 0.18 : 0.44}
          metalness={0.08}
          transparent={sw.housingOpacity < 1}
          opacity={sw.housingOpacity}
        />
      </instancedMesh>

      {/* Genuine Extruded "+" MX Cross Stems */}
      <instancedMesh ref={stemRef} args={[crossStemGeom, undefined, count]} castShadow>
        <meshStandardMaterial color={sw.stemColor} roughness={0.34} metalness={0.06} />
      </instancedMesh>

      {/* Per-Key RGB Lenses */}
      <instancedMesh ref={ledRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.3, 0.04, 0.12]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Stabilizer Assemblies */}
      {stabilizedKeys.map((k) => {
        const kx = (k.x + k.width / 2 - cx) * UNIT;
        const kz = (k.y + k.height / 2 - cz) * UNIT;
        const isVert = k.stabOrientation === 'vertical';
        const span = isVert ? (k.height >= 2 ? 0.52 : 0.4) : k.width >= 6 ? 2.15 : 0.54;
        return (
          <group
            key={`stab_${k.code}`}
            position={[kx, 0.14, kz]}
            rotation={[0, isVert ? Math.PI / 2 : 0, 0]}
          >
            <mesh position={[-span, 0.04, 0]} castShadow>
              <boxGeometry args={[0.22, 0.22, 0.46]} />
              <meshStandardMaterial color={stabHousingColor} roughness={0.4} />
            </mesh>
            <mesh position={[span, 0.04, 0]} castShadow>
              <boxGeometry args={[0.22, 0.22, 0.46]} />
              <meshStandardMaterial color={stabHousingColor} roughness={0.4} />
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
