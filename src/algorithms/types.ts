export type ModuleId =
  | 'linked-lists'
  | 'stacks-queues'
  | 'trees-heaps'
  | 'graphs'
  | 'dp-recursion';

export type AlgorithmId =
  | 'singly-reverse'
  | 'doubly-linked'
  | 'stack-tower'
  | 'circular-queue'
  | 'bst-ops'
  | 'avl-rotations'
  | 'max-heap'
  | 'graph-bfs'
  | 'graph-dfs'
  | 'graph-dijkstra'
  | 'graph-kruskal'
  | 'dp-knapsack'
  | 'recursion-fibonacci'
  | 'recursion-mergesort';

export type ImplementationMode = 'iterative' | 'recursive';

export type NodeVisualState = 'idle' | 'comparing' | 'pointer' | 'visited' | 'swap';

export type EdgeVisualState = 'idle' | 'comparing' | 'active' | 'visited' | 'rejected';

export type CameraPreset = 'isometric' | 'top-down' | 'pointer-level' | 'reset';

export type RaceScenarioId = 'sorting' | 'graph-pathfinding' | 'recursion-vs-dp';

export interface NodeDatum {
  id: string;
  label: string;
  value: number | string;
  subLabel?: string;
  address: string;
  position: [number, number, number];
  state: NodeVisualState;
  index?: number;
  height?: number;
  balanceFactor?: number;
  distance?: number | string;
  leaked?: boolean;
  pointers?: { label: string; targetAddress: string | null }[];
  neighbors?: { id: string; label: string; weight?: number }[];
  meta?: Record<string, string | number>;
}

export interface EdgeDatum {
  id: string;
  source: string;
  target: string;
  directed?: boolean;
  bidirectional?: boolean;
  label?: string;
  weight?: number;
  state: EdgeVisualState;
  curveOffset?: number;
}

export interface VariableWatch {
  name: string;
  type: string;
  value: string;
  changed?: boolean;
}

export interface CallStackFrame {
  id: string;
  fn: string;
  args: string;
  depth: number;
  state: 'active' | 'waiting' | 'returned';
  returnVal?: string;
}

export interface StackPointerLink {
  id: string;
  frameId: string;
  frameName: string;
  varName: string;
  varType: string;
  targetNodeId: string | null;
  targetAddress: string | null;
}

export interface DPDependencyBeam {
  from: [number, number];
  to: [number, number];
  label?: string;
}

export interface DPGridState {
  rows: number;
  cols: number;
  rowLabels: string[];
  colLabels: string[];
  cells: {
    row: number;
    col: number;
    value: number;
    state: NodeVisualState;
  }[];
  dependencies: DPDependencyBeam[];
}

export interface TraceDiagnostic {
  kind: 'memory-leak' | 'null-deref' | 'infinite-loop' | 'syntax';
  line: number;
  message: string;
  leakedNodeIds?: string[];
}

export interface ExecutionFrame {
  stepIndex: number;
  lineHighlight: number;
  explanation: string;
  nodes: NodeDatum[];
  edges: EdgeDatum[];
  pointers: Record<string, string | null>;
  variables: VariableWatch[];
  callStack: CallStackFrame[];
  stackPointers?: StackPointerLink[];
  dpGrid?: DPGridState;
  comparisons: number;
  swaps: number;
  heapAllocations?: number;
  nullDerefPulse?: boolean;
  error?: TraceDiagnostic;
  queueOrStackView?: { label: string; items: string[] };
  arrayStrip?: { index: number; value: number | string; state: NodeVisualState }[];
  largeArrayBars?: { value: number; state: NodeVisualState }[];
  ringMeta?: { capacity: number; front: number; rear: number; size: number };
}

export interface ComplexityMeta {
  timeBest: string;
  timeAverage: string;
  timeWorst: string;
  space: string;
  notes: string;
}

export interface AlgorithmDefinition {
  id: AlgorithmId;
  moduleId: ModuleId;
  title: string;
  shortTitle: string;
  subtitle: string;
  supportsModes: ImplementationMode[];
  defaultInput: string;
  inputLabel: string;
  inputHint: string;
  complexity: ComplexityMeta;
}

export interface CurriculumModule {
  id: ModuleId;
  number: string;
  title: string;
  subtitle: string;
  algorithms: AlgorithmId[];
}

export interface GeneratedRun {
  cppCode: string;
  frames: ExecutionFrame[];
  diagnostic?: TraceDiagnostic;
}

export interface RaceContender {
  id: string;
  title: string;
  complexity: string;
  accentColor: string;
  frames: ExecutionFrame[];
}

export interface RaceRun {
  scenarioId: RaceScenarioId;
  title: string;
  subtitle: string;
  contenders: RaceContender[];
  maxSteps: number;
}

export function hexAddr(index: number, base = 0x7ffe1a40): string {
  return '0x' + (base + index * 0x20).toString(16);
}
