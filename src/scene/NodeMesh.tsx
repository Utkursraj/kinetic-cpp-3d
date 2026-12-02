import { RoundedBox } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { NodeDatum } from '../algorithms/types';
import { useStudioStore } from '../store/useStudioStore';
import { Label3D } from './Label3D';
import { STATE_PALETTE } from './palette';

// Pre-allocated vectors for zero-GC useFrame damping
const _targetPos = new THREE.Vector3();
const _targetColor = new THREE.Color();
const _targetEmissive = new THREE.Color();

interface NodeMeshProps {
  node: NodeDatum;
  variant?: 'block' | 'sphere' | 'slab';
  pointerTags?: string[];
  theme: 'light' | 'dark';
}

export function NodeMesh({ node, variant = 'block', pointerTags = [], theme }: NodeMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ringMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const [hovered, setHovered] = useState(false);

  const selectedItem = useStudioStore((s) => s.selectedItem);
  const selectNode = useStudioStore((s) => s.selectNode);
  const isSelected = selectedItem?.kind === 'node' && selectedItem.data.id === node.id;

  const palette = STATE_PALETTE[node.state];
  const baseScale = isSelected ? 1.12 : hovered ? 1.06 : 1.0;

  const chassisColor = useMemo(
    () => (theme === 'dark' ? '#1E2430' : '#FFFFFF'),
    [theme]
  );
  const trimColor = useMemo(
    () => (theme === 'dark' ? '#334155' : '#E2E8F0'),
    [theme]
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const grp = groupRef.current;
    if (!grp) return;

    _targetPos.set(node.position[0], node.position[1], node.position[2]);
    grp.position.x = THREE.MathUtils.damp(grp.position.x, _targetPos.x, 9, delta);
    grp.position.y = THREE.MathUtils.damp(grp.position.y, _targetPos.y, 9, delta);
    grp.position.z = THREE.MathUtils.damp(grp.position.z, _targetPos.z, 9, delta);

    const s = THREE.MathUtils.damp(grp.scale.x, baseScale, 12, delta);
    grp.scale.setScalar(s);

    if (bodyMatRef.current) {
      const targetHex = node.leaked
        ? '#EF4444'
        : node.state === 'idle'
          ? chassisColor
          : palette.color;
      _targetColor.set(targetHex);
      bodyMatRef.current.color.lerp(_targetColor, 1 - Math.exp(-10 * delta));
      _targetEmissive.set(
        node.leaked ? '#991B1B' : node.state === 'idle' ? '#000000' : palette.emissive
      );
      bodyMatRef.current.emissive.lerp(_targetEmissive, 1 - Math.exp(-10 * delta));
      bodyMatRef.current.emissiveIntensity = node.leaked
        ? 0.25
        : node.state === 'idle'
          ? 0
          : node.state === 'pointer'
            ? 0.22
            : 0.14;
      bodyMatRef.current.opacity = node.leaked ? 0.48 : 1;
      bodyMatRef.current.transparent = !!node.leaked;
    }

    if (ringMatRef.current) {
      _targetColor.set(node.leaked ? '#EF4444' : isSelected ? '#2563EB' : palette.color);
      ringMatRef.current.color.lerp(_targetColor, 1 - Math.exp(-12 * delta));
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    selectNode(node);
  };

  const labelTextColor =
    node.state === 'idle' && !node.leaked
      ? theme === 'dark'
        ? '#F8FAFC'
        : '#0F172A'
      : '#FFFFFF';
  const subBg = node.leaked
    ? 'rgba(220,38,38,0.92)'
    : theme === 'dark'
      ? 'rgba(17,19,23,0.9)'
      : 'rgba(255,255,255,0.92)';
  const subText = node.leaked ? '#FFFFFF' : theme === 'dark' ? '#CBD5E1' : '#475569';
  const subBorder = node.leaked
    ? 'rgba(254,202,202,0.5)'
    : theme === 'dark'
      ? 'rgba(255,255,255,0.12)'
      : 'rgba(15,23,42,0.1)';

  const computedBadge = node.leaked
    ? `LEAKED (${node.address})`
    : pointerTags.length > 0
      ? pointerTags.join(' · ')
      : undefined;

  return (
    <group
      ref={groupRef}
      position={node.position}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {variant === 'sphere' ? (
        <>
          <mesh castShadow receiveShadow>
            <icosahedronGeometry args={[0.62, 3]} />
            <meshStandardMaterial
              ref={bodyMatRef}
              color={node.state === 'idle' ? chassisColor : palette.color}
              roughness={0.32}
              metalness={0.18}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.66, 0.055, 12, 36]} />
            <meshStandardMaterial
              ref={ringMatRef}
              color={isSelected ? '#2563EB' : palette.color}
              roughness={0.22}
              metalness={0.82}
            />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.18, 0.24, 0.08, 20]} />
            <meshStandardMaterial color={trimColor} roughness={0.25} metalness={0.75} />
          </mesh>
        </>
      ) : variant === 'slab' ? (
        <>
          <RoundedBox args={[1.65, 0.78, 0.95]} radius={0.12} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial
              ref={bodyMatRef}
              color={node.state === 'idle' ? chassisColor : palette.color}
              roughness={0.34}
              metalness={0.14}
            />
          </RoundedBox>
          <RoundedBox args={[1.76, 0.12, 1.05]} radius={0.04} smoothness={2} position={[0, -0.39, 0]} receiveShadow>
            <meshStandardMaterial color={trimColor} roughness={0.24} metalness={0.82} />
          </RoundedBox>
          <mesh position={[0, 0.41, 0]}>
            <boxGeometry args={[1.38, 0.06, 0.72]} />
            <meshStandardMaterial
              ref={ringMatRef}
              color={isSelected ? '#2563EB' : palette.color}
              roughness={0.22}
              metalness={0.75}
            />
          </mesh>
        </>
      ) : (
        <>
          <RoundedBox args={[1.42, 1.06, 0.86]} radius={0.14} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial
              ref={bodyMatRef}
              color={node.state === 'idle' ? chassisColor : palette.color}
              roughness={0.36}
              metalness={0.12}
            />
          </RoundedBox>
          <RoundedBox args={[1.52, 0.18, 0.94]} radius={0.05} smoothness={2} position={[0, -0.46, 0]} receiveShadow>
            <meshStandardMaterial color={trimColor} roughness={0.22} metalness={0.84} />
          </RoundedBox>
          <mesh position={[0, 0.54, 0]}>
            <boxGeometry args={[1.1, 0.07, 0.56]} />
            <meshStandardMaterial
              ref={ringMatRef}
              color={isSelected ? '#2563EB' : palette.color}
              roughness={0.24}
              metalness={0.78}
            />
          </mesh>
          <mesh position={[-0.73, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.11, 0.11, 0.08, 16]} />
            <meshStandardMaterial color={trimColor} roughness={0.2} metalness={0.85} />
          </mesh>
          <mesh position={[0.73, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.11, 0.11, 0.08, 16]} />
            <meshStandardMaterial color={trimColor} roughness={0.2} metalness={0.85} />
          </mesh>
        </>
      )}

      {isSelected && (
        <mesh position={[0, -0.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.88, 1.02, 32]} />
          <meshBasicMaterial color="#2563EB" side={THREE.DoubleSide} />
        </mesh>
      )}

      <Label3D
        text={node.label}
        subText={node.subLabel}
        badgeText={computedBadge}
        badgeBgColor={node.leaked ? '#DC2626' : '#2563EB'}
        position={[0, 0.05, variant === 'sphere' ? 0.72 : 0.52]}
        variant="node"
        textColor={labelTextColor}
        subColor={subText}
        bgColor={subBg}
        borderColor={subBorder}
      />
    </group>
  );
}
