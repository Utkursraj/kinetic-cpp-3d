import { AlgorithmId, ExecutionFrame } from '../algorithms/types';
import { Label3D } from './Label3D';
import { NodeMesh } from './NodeMesh';

interface Props {
  algorithmId: AlgorithmId;
  frame: ExecutionFrame;
  theme: 'light' | 'dark';
}

export function StackQueue3D({ algorithmId, frame, theme }: Props) {
  const tagsByNode = new Map<string, string[]>();
  Object.entries(frame.pointers).forEach(([ptrName, targetId]) => {
    if (!targetId) return;
    const list = tagsByNode.get(targetId) ?? [];
    list.push(ptrName.toUpperCase());
    tagsByNode.set(targetId, list);
  });

  if (algorithmId === 'stack-tower') {
    const railColor = theme === 'dark' ? '#2A3140' : '#CBD5E1';
    return (
      <group>
        <mesh position={[0, -2.5, 0]} receiveShadow>
          <boxGeometry args={[3.2, 0.2, 1.8]} />
          <meshStandardMaterial color={railColor} roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[-1.12, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 6.8, 12]} />
          <meshStandardMaterial color={railColor} roughness={0.25} metalness={0.8} />
        </mesh>
        <mesh position={[1.12, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 6.8, 12]} />
          <meshStandardMaterial color={railColor} roughness={0.25} metalness={0.8} />
        </mesh>

        {frame.nodes.map((node) => (
          <NodeMesh
            key={node.id}
            node={node}
            variant="slab"
            pointerTags={tagsByNode.get(node.id) ?? []}
            theme={theme}
          />
        ))}
      </group>
    );
  }

  const ringMeta = frame.ringMeta;
  const ringColor = theme === 'dark' ? '#232A36' : '#E2E8F0';
  return (
    <group>
      <mesh position={[0, -0.58, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[3.2, 0.14, 16, 64]} />
        <meshStandardMaterial color={ringColor} roughness={0.3} metalness={0.75} />
      </mesh>
      <mesh position={[0, -0.68, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.5, 3.9, 64]} />
        <meshStandardMaterial
          color={theme === 'dark' ? '#161A22' : '#EEF2F6'}
          roughness={0.7}
          metalness={0.1}
        />
      </mesh>

      {ringMeta && (
        <Label3D
          position={[0, 0.35, 0]}
          variant="pill"
          text={`size ${ringMeta.size} / ${ringMeta.capacity}`}
          subText={`front=${ringMeta.front} · rear=${ringMeta.rear}`}
          textColor={theme === 'dark' ? '#E2E8F0' : '#0F172A'}
          subColor={theme === 'dark' ? '#94A3B8' : '#475569'}
          bgColor={theme === 'dark' ? 'rgba(24,27,33,0.94)' : 'rgba(255,255,255,0.95)'}
          borderColor={theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)'}
          scaleFactor={1.0}
        />
      )}

      {frame.nodes.map((node) => (
        <NodeMesh
          key={node.id}
          node={node}
          variant="block"
          pointerTags={tagsByNode.get(node.id) ?? []}
          theme={theme}
        />
      ))}
    </group>
  );
}
