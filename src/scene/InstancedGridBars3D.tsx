import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { NodeVisualState } from '../algorithms/types';
import { STATE_PALETTE } from './palette';

interface InstancedGridBars3DProps {
  bars: { value: number; state: NodeVisualState }[];
  position?: [number, number, number];
  maxWidth?: number;
  theme: 'light' | 'dark';
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function InstancedGridBars3D({
  bars,
  position = [0, 0, 0],
  maxWidth = 7.4,
  theme,
}: InstancedGridBars3DProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = bars.length;

  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.34,
        metalness: 0.18,
      }),
    []
  );

  const heightsRef = useRef<Float32Array>(new Float32Array(Math.max(1, count)));

  useFrame((_, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh || count === 0) return;

    const delta = Math.min(rawDelta, 0.05);
    if (heightsRef.current.length !== count) {
      heightsRef.current = new Float32Array(count);
    }

    const maxVal = Math.max(1, ...bars.map((b) => b.value));
    const slotW = maxWidth / count;
    const barW = Math.max(0.03, slotW * 0.78);

    for (let i = 0; i < count; i++) {
      const targetH = Math.max(0.15, (bars[i].value / maxVal) * 3.0);
      const curH = THREE.MathUtils.damp(heightsRef.current[i] || targetH, targetH, 12, delta);
      heightsRef.current[i] = curH;

      const x = (i - (count - 1) / 2) * slotW;
      _dummy.position.set(x, -1.8 + curH * 0.5, 0);
      _dummy.scale.set(barW, curH, Math.min(0.55, barW * 1.4));
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      const st = bars[i].state;
      const hex = st === 'idle' ? (theme === 'dark' ? '#334155' : '#CBD5E1') : STATE_PALETTE[st].color;
      _color.set(hex);
      mesh.setColorAt(i, _color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <group position={position}>
      <instancedMesh
        ref={meshRef}
        args={[geometry, material, count]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />
    </group>
  );
}
