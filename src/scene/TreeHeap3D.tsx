import { RoundedBox } from '@react-three/drei';
import { ExecutionFrame } from '../algorithms/types';
import { Label3D } from './Label3D';
import { NodeMesh } from './NodeMesh';
import { PointerArrow3D } from './PointerArrow3D';
import { STATE_PALETTE } from './palette';

interface Props {
  frame: ExecutionFrame;
  theme: 'light' | 'dark';
}

export function TreeHeap3D({ frame, theme }: Props) {
  const nodeMap = new Map(frame.nodes.map((n) => [n.id, n]));
  const tagsByNode = new Map<string, string[]>();
  Object.entries(frame.pointers).forEach(([ptrName, targetId]) => {
    if (!targetId) return;
    const list = tagsByNode.get(targetId) ?? [];
    list.push(ptrName.toUpperCase());
    tagsByNode.set(targetId, list);
  });

  return (
    <group>
      {frame.nodes.map((node) => (
        <NodeMesh
          key={node.id}
          node={node}
          variant="sphere"
          pointerTags={tagsByNode.get(node.id) ?? []}
          theme={theme}
        />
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
            nodeRadius={0.68}
            theme={theme}
          />
        );
      })}

      {/* Synchronized Heap Array Strip on studio floor */}
      {frame.arrayStrip && frame.arrayStrip.length > 0 && (
        <group position={[0, -2.55, 0.8]}>
          {frame.arrayStrip.map((cell, idx) => {
            const x = (idx - (frame.arrayStrip!.length - 1) / 2) * 1.15;
            const palette = STATE_PALETTE[cell.state];
            const fill =
              cell.state === 'idle'
                ? theme === 'dark'
                  ? '#1E2430'
                  : '#FFFFFF'
                : palette.color;
            const labelColor =
              cell.state === 'idle'
                ? theme === 'dark'
                  ? '#F8FAFC'
                  : '#0F172A'
                : '#FFFFFF';
            return (
              <group key={`arr-${idx}`} position={[x, 0, 0]}>
                <RoundedBox args={[0.96, 0.56, 0.7]} radius={0.08} smoothness={2} castShadow receiveShadow>
                  <meshStandardMaterial color={fill} roughness={0.35} metalness={0.2} />
                </RoundedBox>
                <Label3D
                  position={[0, 0, 0.42]}
                  variant="node"
                  text={String(cell.value)}
                  subText={`[${cell.index}]`}
                  textColor={labelColor}
                  subColor={theme === 'dark' ? '#CBD5E1' : '#475569'}
                  bgColor={theme === 'dark' ? 'rgba(17,19,23,0.9)' : 'rgba(255,255,255,0.9)'}
                  borderColor={theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.1)'}
                  scaleFactor={0.62}
                />
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
}
