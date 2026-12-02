import { ExecutionFrame } from '../algorithms/types';
import { NodeMesh } from './NodeMesh';
import { PointerArrow3D } from './PointerArrow3D';

interface Props {
  frame: ExecutionFrame;
  theme: 'light' | 'dark';
}

export function Graph3D({ frame, theme }: Props) {
  const nodeMap = new Map(frame.nodes.map((n) => [n.id, n]));
  const tagsByNode = new Map<string, string[]>();
  Object.entries(frame.pointers).forEach(([ptrName, targetId]) => {
    if (!targetId) return;
    const list = tagsByNode.get(targetId) ?? [];
    list.push(ptrName);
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
    </group>
  );
}
