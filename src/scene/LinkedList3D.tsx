import { ExecutionFrame } from '../algorithms/types';
import { NodeMesh } from './NodeMesh';
import { PointerArrow3D } from './PointerArrow3D';

interface Props {
  frame: ExecutionFrame;
  theme: 'light' | 'dark';
}

export function LinkedList3D({ frame, theme }: Props) {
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
      {/* Subtle architectural memory rail beneath nodes */}
      <mesh position={[0, -0.78, 0]} receiveShadow>
        <boxGeometry args={[Math.max(8, frame.nodes.length * 2.8), 0.08, 1.35]} />
        <meshStandardMaterial
          color={theme === 'dark' ? '#1A1F29' : '#E2E8F0'}
          roughness={0.55}
          metalness={0.35}
        />
      </mesh>

      {frame.nodes.map((node) => (
        <NodeMesh
          key={node.id}
          node={node}
          variant="block"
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
            nodeRadius={0.78}
            theme={theme}
          />
        );
      })}
    </group>
  );
}
