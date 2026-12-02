import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { EdgeDatum } from '../algorithms/types';
import { useStudioStore } from '../store/useStudioStore';
import { Label3D } from './Label3D';
import { EDGE_PALETTE } from './palette';

const _start = new THREE.Vector3();
const _end = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _perp = new THREE.Vector3();

interface PointerArrow3DProps {
  edge: EdgeDatum;
  sourcePos: [number, number, number];
  targetPos: [number, number, number];
  sourceLabel: string;
  targetLabel: string;
  nodeRadius?: number;
  theme: 'light' | 'dark';
}

export function PointerArrow3D({
  edge,
  sourcePos,
  targetPos,
  sourceLabel,
  targetLabel,
  nodeRadius = 0.72,
  theme,
}: PointerArrow3DProps) {
  const shaftRef = useRef<THREE.Mesh>(null);
  const coneRef = useRef<THREE.Mesh>(null);
  const labelAnchorRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const selectEdge = useStudioStore((s) => s.selectEdge);
  const selectedItem = useStudioStore((s) => s.selectedItem);
  const isSelected = selectedItem?.kind === 'edge' && selectedItem.data.id === edge.id;

  const color = isSelected ? '#2563EB' : hovered ? '#F59E0B' : EDGE_PALETTE[edge.state];
  const isActive = edge.state === 'active' || edge.state === 'visited' || isSelected;
  const shaftRadius = isActive ? 0.055 : 0.036;

  const animSrc = useRef(new THREE.Vector3(...sourcePos));
  const animDst = useRef(new THREE.Vector3(...targetPos));

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const k = 10;
    animSrc.current.x = THREE.MathUtils.damp(animSrc.current.x, sourcePos[0], k, delta);
    animSrc.current.y = THREE.MathUtils.damp(animSrc.current.y, sourcePos[1], k, delta);
    animSrc.current.z = THREE.MathUtils.damp(animSrc.current.z, sourcePos[2], k, delta);

    animDst.current.x = THREE.MathUtils.damp(animDst.current.x, targetPos[0], k, delta);
    animDst.current.y = THREE.MathUtils.damp(animDst.current.y, targetPos[1], k, delta);
    animDst.current.z = THREE.MathUtils.damp(animDst.current.z, targetPos[2], k, delta);

    _start.copy(animSrc.current);
    _end.copy(animDst.current);
    _dir.subVectors(_end, _start);
    const totalLen = _dir.length();
    if (totalLen < 0.05) return;
    _dir.normalize();

    const offset = edge.curveOffset ?? 0;
    if (offset !== 0) {
      _perp.set(-_dir.z, 0.25, _dir.x).normalize().multiplyScalar(offset);
      _start.add(_perp);
      _end.add(_perp);
      _start.y += offset * 0.45;
      _end.y += offset * 0.45;
    }

    _start.addScaledVector(_dir, nodeRadius);
    _end.addScaledVector(_dir, -nodeRadius);
    const span = _start.distanceTo(_end);
    if (span < 0.05) return;

    const arrowLen = edge.directed ? 0.26 : 0;
    const shaftLen = Math.max(0.05, span - arrowLen);

    _quat.setFromUnitVectors(_up, _dir);

    if (shaftRef.current) {
      _mid.copy(_start).addScaledVector(_dir, shaftLen * 0.5);
      shaftRef.current.position.copy(_mid);
      shaftRef.current.quaternion.copy(_quat);
      shaftRef.current.scale.set(1, shaftLen, 1);
    }

    if (coneRef.current && edge.directed) {
      coneRef.current.position.copy(_end).addScaledVector(_dir, -arrowLen * 0.5);
      coneRef.current.quaternion.copy(_quat);
    }

    if (labelAnchorRef.current) {
      labelAnchorRef.current.position.copy(_start).lerp(_end, 0.5);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    selectEdge(edge, sourceLabel, targetLabel);
  };

  const pillBg =
    edge.state === 'visited' || edge.state === 'active'
      ? '#2563EB'
      : edge.state === 'rejected'
        ? '#EF4444'
        : theme === 'dark'
          ? 'rgba(24,27,33,0.92)'
          : 'rgba(255,255,255,0.92)';
  const pillText =
    edge.state === 'visited' || edge.state === 'active' || edge.state === 'rejected'
      ? '#FFFFFF'
      : theme === 'dark'
        ? '#E2E8F0'
        : '#334155';

  return (
    <group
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
      <mesh ref={shaftRef} castShadow>
        <cylinderGeometry args={[shaftRadius, shaftRadius, 1, 10]} />
        <meshStandardMaterial
          color={color}
          roughness={0.3}
          metalness={0.45}
          transparent={edge.state === 'rejected'}
          opacity={edge.state === 'rejected' ? 0.45 : 1}
        />
      </mesh>

      {edge.directed && (
        <mesh ref={coneRef} castShadow>
          <coneGeometry args={[0.13, 0.26, 12]} />
          <meshStandardMaterial color={color} roughness={0.25} metalness={0.55} />
        </mesh>
      )}

      {edge.label && (
        <group ref={labelAnchorRef}>
          <Label3D
            text={edge.label}
            variant="pill"
            textColor={pillText}
            bgColor={pillBg}
            borderColor={theme === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)'}
            scaleFactor={0.78}
            renderOrder={14}
          />
        </group>
      )}
    </group>
  );
}
