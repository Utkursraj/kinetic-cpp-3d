import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { ExecutionFrame, NodeVisualState } from '../algorithms/types';
import { InstancedGridBars3D } from './InstancedGridBars3D';
import { Label3D } from './Label3D';
import { NodeMesh } from './NodeMesh';
import { PointerArrow3D } from './PointerArrow3D';
import { STATE_PALETTE } from './palette';

interface DPBarProps {
  x: number;
  z: number;
  value: number;
  maxVal: number;
  state: NodeVisualState;
  theme: 'light' | 'dark';
}

const _barColor = new THREE.Color();

function DPBar({ x, z, value, maxVal, state, theme }: DPBarProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  const normalized = maxVal > 0 ? value / maxVal : 0;
  const targetHeight = Math.max(0.18, normalized * 3.2 + 0.18);
  const palette = STATE_PALETTE[state];

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (meshRef.current) {
      const nextH = THREE.MathUtils.damp(meshRef.current.scale.y, targetHeight, 10, delta);
      meshRef.current.scale.y = nextH;
      meshRef.current.position.y = -1.8 + nextH * 0.5;
    }
    if (matRef.current) {
      const targetHex =
        state === 'idle' ? (theme === 'dark' ? '#242B38' : '#CBD5E1') : palette.color;
      _barColor.set(targetHex);
      matRef.current.color.lerp(_barColor, 1 - Math.exp(-10 * delta));
    }
  });

  const pillBg =
    state === 'pointer'
      ? '#2563EB'
      : state === 'comparing'
        ? '#F59E0B'
        : theme === 'dark'
          ? 'rgba(24,27,33,0.9)'
          : 'rgba(255,255,255,0.9)';
  const pillText =
    state === 'pointer' || state === 'comparing'
      ? '#FFFFFF'
      : theme === 'dark'
        ? '#E2E8F0'
        : '#0F172A';

  return (
    <group position={[x, 0, z]}>
      <mesh ref={meshRef} position={[0, -1.8 + targetHeight * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 1, 0.82]} />
        <meshStandardMaterial ref={matRef} roughness={0.3} metalness={0.22} />
      </mesh>
      <Label3D
        position={[0, -1.8 + targetHeight + 0.34, 0]}
        variant="pill"
        text={String(value)}
        textColor={pillText}
        bgColor={pillBg}
        borderColor={theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)'}
        scaleFactor={0.78}
      />
    </group>
  );
}

interface Props {
  frame: ExecutionFrame;
  theme: 'light' | 'dark';
}

export function DPGrid3D({ frame, theme }: Props) {
  if (frame.largeArrayBars && frame.largeArrayBars.length > 64) {
    return <InstancedGridBars3D bars={frame.largeArrayBars} theme={theme} />;
  }

  if (frame.dpGrid && frame.dpGrid.cells.length > 64) {
    return (
      <InstancedGridBars3D
        bars={frame.dpGrid.cells.map((c) => ({ value: c.value, state: c.state }))}
        theme={theme}
      />
    );
  }

  if (frame.dpGrid) {
    const grid = frame.dpGrid;
    const maxVal = Math.max(1, ...grid.cells.map((c) => c.value));
    const spacing = 1.28;
    const cellPos = (r: number, c: number): [number, number, number] => [
      (c - (grid.cols - 1) / 2) * spacing,
      -1.8 +
        Math.max(
          0.18,
          ((grid.cells.find((x) => x.row === r && x.col === c)?.value ?? 0) / maxVal) * 3.2 + 0.18
        ),
      (r - (grid.rows - 1) / 2) * spacing,
    ];

    const axisBg = theme === 'dark' ? 'rgba(24,27,33,0.92)' : 'rgba(255,255,255,0.92)';
    const axisText = theme === 'dark' ? '#CBD5E1' : '#334155';
    const axisBorder = theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';

    return (
      <group>
        <mesh position={[0, -1.86, 0]} receiveShadow>
          <boxGeometry args={[grid.cols * spacing + 1.1, 0.12, grid.rows * spacing + 1.1]} />
          <meshStandardMaterial
            color={theme === 'dark' ? '#1A1F29' : '#E2E8F0'}
            roughness={0.5}
            metalness={0.3}
          />
        </mesh>

        {grid.rowLabels.map((lbl, r) => (
          <Label3D
            key={`rl-${r}`}
            position={[-(grid.cols / 2) * spacing - 1.1, -1.58, (r - (grid.rows - 1) / 2) * spacing]}
            variant="pill"
            text={lbl}
            textColor={axisText}
            bgColor={axisBg}
            borderColor={axisBorder}
            scaleFactor={0.75}
          />
        ))}

        {grid.colLabels.map((lbl, c) => (
          <Label3D
            key={`cl-${c}`}
            position={[(c - (grid.cols - 1) / 2) * spacing, -1.58, (grid.rows / 2) * spacing + 0.72]}
            variant="pill"
            text={lbl}
            textColor={axisText}
            bgColor={axisBg}
            borderColor={axisBorder}
            scaleFactor={0.75}
          />
        ))}

        {grid.cells.map((cell) => (
          <DPBar
            key={`dp-${cell.row}-${cell.col}`}
            x={(cell.col - (grid.cols - 1) / 2) * spacing}
            z={(cell.row - (grid.rows - 1) / 2) * spacing}
            value={cell.value}
            maxVal={maxVal}
            state={cell.state}
            theme={theme}
          />
        ))}

        {grid.dependencies.map((dep, idx) => {
          const fromPos = cellPos(dep.from[0], dep.from[1]);
          const toPos = cellPos(dep.to[0], dep.to[1]);
          return (
            <PointerArrow3D
              key={`dep-${idx}`}
              edge={{
                id: `dep-${idx}`,
                source: `s`,
                target: `t`,
                directed: true,
                label: dep.label,
                state: 'active',
              }}
              sourcePos={[fromPos[0], fromPos[1] + 0.15, fromPos[2]]}
              targetPos={[toPos[0], toPos[1] + 0.15, toPos[2]]}
              sourceLabel="parent"
              targetLabel="target"
              nodeRadius={0.18}
              theme={theme}
            />
          );
        })}
      </group>
    );
  }

  const nodeMap = new Map(frame.nodes.map((n) => [n.id, n]));
  const showTower = frame.callStack.length > 0 && frame.edges.length > 0;

  return (
    <group>
      <group position={[showTower ? -1.1 : 0, 0, 0]}>
        {frame.nodes.map((node) => (
          <NodeMesh key={node.id} node={node} variant="block" theme={theme} />
        ))}
        {frame.edges.map((edge) => {
          const src = nodeMap.get(edge.source);
          const dst = nodeMap.get(edge.target);
          if (!src || !dst) return null;
          return (
            <PointerArrow3D
              key={edge.id}
              edge={edge}
              sourcePos={src.position}
              targetPos={dst.position}
              sourceLabel={src.label}
              targetLabel={dst.label}
              nodeRadius={0.62}
              theme={theme}
            />
          );
        })}
      </group>

      {showTower && (
        <group position={[4.6, -1.8, 0]}>
          <Label3D
            position={[0, -0.65, 0]}
            variant="pill"
            text="3D Call Stack"
            textColor={theme === 'dark' ? '#CBD5E1' : '#334155'}
            bgColor={theme === 'dark' ? 'rgba(24,27,33,0.92)' : 'rgba(255,255,255,0.92)'}
            borderColor={theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)'}
            scaleFactor={0.78}
          />
          {frame.callStack.map((sf, idx) => {
            const color =
              sf.state === 'active'
                ? '#2563EB'
                : sf.state === 'returned'
                  ? '#10B981'
                  : '#F59E0B';
            return (
              <group key={sf.id} position={[0, idx * 0.72, 0]}>
                <RoundedBox args={[2.1, 0.54, 0.9]} radius={0.08} smoothness={2} castShadow>
                  <meshStandardMaterial color={color} roughness={0.32} metalness={0.2} />
                </RoundedBox>
                <Label3D
                  position={[0, 0, 0.52]}
                  variant="pill"
                  text={`${sf.fn}(${sf.args})${sf.returnVal ? ` -> ${sf.returnVal}` : ''}`}
                  textColor="#FFFFFF"
                  bgColor="rgba(15,23,42,0.28)"
                  borderColor="rgba(255,255,255,0.2)"
                  scaleFactor={0.72}
                />
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}
