import { ExecutionFrame, RaceRun } from '../algorithms/types';
import { DPGrid3D } from './DPGrid3D';
import { Graph3D } from './Graph3D';
import { InstancedGridBars3D } from './InstancedGridBars3D';
import { Label3D } from './Label3D';
import { NodeMesh } from './NodeMesh';

interface RaceScene3DProps {
  raceRun: RaceRun;
  raceStep: number;
  theme: 'light' | 'dark';
  onFocusLane: (pos: [number, number, number]) => void;
}

function renderContenderStructure(
  scenarioId: RaceRun['scenarioId'],
  frame: ExecutionFrame,
  theme: 'light' | 'dark'
) {
  if (scenarioId === 'sorting') {
    if (frame.largeArrayBars && frame.largeArrayBars.length > 0) {
      return <InstancedGridBars3D bars={frame.largeArrayBars} maxWidth={6.8} theme={theme} />;
    }
    return (
      <group>
        {frame.nodes.map((n) => (
          <NodeMesh key={n.id} node={n} variant="slab" theme={theme} />
        ))}
      </group>
    );
  }

  if (scenarioId === 'graph-pathfinding') {
    return (
      <group scale={[0.76, 0.76, 0.76]}>
        <Graph3D frame={frame} theme={theme} />
      </group>
    );
  }

  // Recursion vs DP
  return (
    <group scale={[0.85, 0.85, 0.85]}>
      <DPGrid3D frame={frame} theme={theme} />
    </group>
  );
}

export function RaceScene3D({ raceRun, raceStep, theme, onFocusLane }: RaceScene3DProps) {
  const count = raceRun.contenders.length;
  const laneSpacing = count === 3 ? 7.6 : 9.4;

  return (
    <group>
      {raceRun.contenders.map((contender, idx) => {
        const laneX = (idx - (count - 1) / 2) * laneSpacing;
        const clampedStep = Math.min(raceStep, Math.max(0, contender.frames.length - 1));
        const frame = contender.frames[clampedStep] ?? contender.frames[0];
        const finished = raceStep >= contender.frames.length - 1;

        return (
          <group key={contender.id} position={[laneX, 0, 0]}>
            {/* Architectural Stage Pedestal */}
            <mesh
              position={[0, -3.32, 0]}
              receiveShadow
              onClick={(e) => {
                e.stopPropagation();
                onFocusLane([laneX, 0, 0]);
              }}
            >
              <boxGeometry args={[count === 3 ? 6.6 : 8.2, 0.16, 5.2]} />
              <meshStandardMaterial
                color={theme === 'dark' ? '#1A1F29' : '#E2E8F0'}
                roughness={0.5}
                metalness={0.3}
              />
            </mesh>

            {/* Lane Header Label */}
            <Label3D
              position={[0, 3.6, 0]}
              variant="pill"
              text={`${contender.title} · ${contender.complexity}`}
              subText={
                finished
                  ? `Finished (${contender.frames.length} steps)`
                  : `Step ${clampedStep + 1}/${contender.frames.length}`
              }
              textColor="#FFFFFF"
              subColor="#E2E8F0"
              bgColor={finished ? '#10B981' : contender.accentColor}
              borderColor="rgba(255,255,255,0.22)"
              scaleFactor={0.95}
            />

            {frame && renderContenderStructure(raceRun.scenarioId, frame, theme)}
          </group>
        );
      })}
    </group>
  );
}
