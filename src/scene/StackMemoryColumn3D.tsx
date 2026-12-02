import { CubicBezierLine, RoundedBox } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Line2 } from 'three-stdlib';
import { ExecutionFrame, StackPointerLink } from '../algorithms/types';
import { Label3D } from './Label3D';

const _startV = new THREE.Vector3();
const _endV = new THREE.Vector3();
const _midAV = new THREE.Vector3();
const _midBV = new THREE.Vector3();
const _curve = new THREE.CubicBezierCurve3();
const _pulseColor = new THREE.Color();

interface BeamProps {
  link: StackPointerLink;
  startPos: [number, number, number];
  targetPos: [number, number, number];
  isNull: boolean;
  theme: 'light' | 'dark';
}

function StackToHeapBeam({ link, startPos, targetPos, isNull, theme }: BeamProps) {
  const lineRef = useRef<Line2>(null);
  const animEnd = useRef(new THREE.Vector3(...targetPos));
  const segments = 20;
  const flatBuffer = useMemo(() => new Float32Array((segments + 1) * 3), []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    animEnd.current.x = THREE.MathUtils.damp(animEnd.current.x, targetPos[0], 10, delta);
    animEnd.current.y = THREE.MathUtils.damp(animEnd.current.y, targetPos[1], 10, delta);
    animEnd.current.z = THREE.MathUtils.damp(animEnd.current.z, targetPos[2], 10, delta);

    const line = lineRef.current;
    if (!line || !line.geometry) return;

    _startV.set(startPos[0], startPos[1], startPos[2]);
    _endV.copy(animEnd.current);
    const dx = _endV.x - _startV.x;
    _midAV.set(_startV.x + dx * 0.42, _startV.y + 0.65, _startV.z + 0.6);
    _midBV.set(_endV.x - dx * 0.35, _endV.y + 0.85, _endV.z + 0.45);

    _curve.v0.copy(_startV);
    _curve.v1.copy(_midAV);
    _curve.v2.copy(_midBV);
    _curve.v3.copy(_endV);

    for (let i = 0; i <= segments; i++) {
      const pt = _curve.getPoint(i / segments);
      flatBuffer[i * 3] = pt.x;
      flatBuffer[i * 3 + 1] = pt.y;
      flatBuffer[i * 3 + 2] = pt.z;
    }
    line.geometry.setPositions(flatBuffer);
  });

  const color = isNull
    ? theme === 'dark'
      ? '#475569'
      : '#94A3B8'
    : link.varName === 'curr' || link.varName === 'node'
      ? '#2563EB'
      : link.varName === 'prev'
        ? '#10B981'
        : '#F59E0B';

  return (
    <CubicBezierLine
      ref={lineRef}
      start={startPos}
      end={targetPos}
      midA={[startPos[0] + 1.8, startPos[1] + 0.65, startPos[2] + 0.6]}
      midB={[targetPos[0] - 1.5, targetPos[1] + 0.85, targetPos[2] + 0.45]}
      color={color}
      lineWidth={isNull ? 1.4 : 2.3}
      dashed={isNull}
      dashScale={isNull ? 4 : 1}
      transparent
      opacity={isNull ? 0.55 : 0.9}
    />
  );
}

interface StackMemoryColumn3DProps {
  frame: ExecutionFrame;
  theme: 'light' | 'dark';
  heapOffsetX?: number;
  onFocusPosition: (pos: [number, number, number]) => void;
}

export function StackMemoryColumn3D({
  frame,
  theme,
  heapOffsetX = 0,
  onFocusPosition,
}: StackMemoryColumn3DProps) {
  const nullMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const stackX = -6.0;
  const nullPos: [number, number, number] = [stackX + 1.8, -2.95, 1.4];

  const nodePosMap = useMemo(() => {
    const map = new Map<string, [number, number, number]>();
    frame.nodes.forEach((n) =>
      map.set(n.id, [n.position[0] + heapOffsetX, n.position[1], n.position[2]])
    );
    return map;
  }, [frame.nodes, heapOffsetX]);

  const pointers = frame.stackPointers ?? [];
  const activeFrames = frame.callStack.slice(-4);

  useFrame(({ clock }) => {
    if (!nullMatRef.current) return;
    if (frame.nullDerefPulse) {
      const pulse = 0.5 + 0.5 * Math.sin(clock.getElapsedTime() * 10);
      _pulseColor.set('#EF4444');
      nullMatRef.current.color.copy(_pulseColor);
      nullMatRef.current.emissive.set('#DC2626');
      nullMatRef.current.emissiveIntensity = 0.35 + pulse * 0.65;
    } else {
      nullMatRef.current.color.set(theme === 'dark' ? '#1E2430' : '#E2E8F0');
      nullMatRef.current.emissive.set('#000000');
      nullMatRef.current.emissiveIntensity = 0;
    }
  });

  const handleFocusStack = (e: ThreeEvent<MouseEvent>, pos: [number, number, number]) => {
    e.stopPropagation();
    onFocusPosition(pos);
  };

  return (
    <group>
      {/* Call-Stack Base Pedestal */}
      <group position={[stackX, 0, 0]}>
        <mesh position={[0, -3.32, 0]} receiveShadow>
          <boxGeometry args={[2.5, 0.18, 1.5]} />
          <meshStandardMaterial
            color={theme === 'dark' ? '#1B2029' : '#CBD5E1'}
            roughness={0.45}
            metalness={0.4}
          />
        </mesh>

        <Label3D
          position={[0, 3.35, 0]}
          variant="pill"
          text="STACK MEMORY"
          subText={`${frame.callStack.length} frame(s)`}
          textColor={theme === 'dark' ? '#E2E8F0' : '#0F172A'}
          subColor={theme === 'dark' ? '#94A3B8' : '#475569'}
          bgColor={theme === 'dark' ? 'rgba(24,27,33,0.92)' : 'rgba(255,255,255,0.92)'}
          borderColor={theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)'}
          scaleFactor={0.82}
        />

        {/* Stack Frame Chassis Blocks */}
        {activeFrames.map((cf, idx) => {
          const y = -2.4 + idx * 0.92;
          const color =
            cf.state === 'active'
              ? '#2563EB'
              : cf.state === 'returned'
                ? '#10B981'
                : '#F59E0B';
          return (
            <group
              key={cf.id}
              position={[0, y, 0]}
              onClick={(e) => handleFocusStack(e, [stackX, y, 0])}
            >
              <RoundedBox args={[2.1, 0.68, 1.05]} radius={0.09} smoothness={2} castShadow receiveShadow>
                <meshStandardMaterial color={color} roughness={0.35} metalness={0.22} />
              </RoundedBox>
              <Label3D
                position={[0, 0, 0.58]}
                variant="pill"
                text={`${cf.fn}()`}
                subText={cf.args}
                textColor="#FFFFFF"
                subColor="#E2E8F0"
                bgColor="rgba(15,23,42,0.32)"
                borderColor="rgba(255,255,255,0.22)"
                scaleFactor={0.68}
              />
            </group>
          );
        })}

        {/* Local Stack Pointer Slots */}
        {pointers.slice(0, 5).map((ptr, idx) => {
          const y = 2.25 - idx * 0.82;
          const isNull = !ptr.targetNodeId || !nodePosMap.has(ptr.targetNodeId);
          return (
            <group
              key={ptr.id}
              position={[0, y, 0.25]}
              onClick={(e) =>
                handleFocusStack(
                  e,
                  !isNull && ptr.targetNodeId
                    ? nodePosMap.get(ptr.targetNodeId)!
                    : [stackX, y, 0]
                )
              }
            >
              <RoundedBox args={[1.95, 0.56, 0.72]} radius={0.08} smoothness={2} castShadow>
                <meshStandardMaterial
                  color={theme === 'dark' ? '#1E2430' : '#FFFFFF'}
                  roughness={0.32}
                  metalness={0.2}
                />
              </RoundedBox>
              <Label3D
                position={[0, 0, 0.42]}
                variant="pill"
                text={`${ptr.varType} ${ptr.varName}`}
                subText={ptr.targetAddress ?? 'nullptr'}
                textColor={theme === 'dark' ? '#F8FAFC' : '#0F172A'}
                subColor={isNull ? '#94A3B8' : '#2563EB'}
                bgColor={theme === 'dark' ? 'rgba(17,19,23,0.92)' : 'rgba(255,255,255,0.94)'}
                borderColor={isNull ? 'rgba(148,163,184,0.3)' : 'rgba(37,99,235,0.4)'}
                scaleFactor={0.68}
              />
            </group>
          );
        })}
      </group>

      {/* nullptr Ground Terminal */}
      <group position={nullPos}>
        <RoundedBox args={[1.65, 0.24, 1.0]} radius={0.05} smoothness={2} receiveShadow>
          <meshStandardMaterial ref={nullMatRef} roughness={0.4} metalness={0.25} />
        </RoundedBox>
        <Label3D
          position={[0, 0.32, 0]}
          variant="pill"
          text={frame.nullDerefPulse ? 'NULL DEREF!' : 'nullptr (0x0)'}
          textColor={frame.nullDerefPulse ? '#FFFFFF' : theme === 'dark' ? '#CBD5E1' : '#475569'}
          bgColor={
            frame.nullDerefPulse
              ? '#EF4444'
              : theme === 'dark'
                ? 'rgba(24,27,33,0.9)'
                : 'rgba(255,255,255,0.9)'
          }
          borderColor={frame.nullDerefPulse ? '#DC2626' : 'rgba(148,163,184,0.25)'}
          scaleFactor={0.74}
        />
      </group>

      {/* Smooth CubicBezierLine Stack-to-Heap Connectors */}
      {pointers.slice(0, 5).map((ptr, idx) => {
        const y = 2.25 - idx * 0.82;
        const startPos: [number, number, number] = [stackX + 1.0, y, 0.25];
        const targetPos =
          ptr.targetNodeId && nodePosMap.has(ptr.targetNodeId)
            ? nodePosMap.get(ptr.targetNodeId)!
            : nullPos;
        const isNull = !ptr.targetNodeId || !nodePosMap.has(ptr.targetNodeId);

        return (
          <StackToHeapBeam
            key={`beam-${ptr.id}`}
            link={ptr}
            startPos={startPos}
            targetPos={targetPos}
            isNull={isNull}
            theme={theme}
          />
        );
      })}
    </group>
  );
}
