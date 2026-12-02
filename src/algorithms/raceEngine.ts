import { generateGraphBFS, generateGraphDijkstra } from '../algorithms/graphs';
import { parseNumberList } from '../algorithms/linkedLists';
import {
  EdgeDatum,
  EdgeVisualState,
  ExecutionFrame,
  NodeDatum,
  NodeVisualState,
  RaceContender,
  RaceRun,
  RaceScenarioId,
  hexAddr,
} from '../algorithms/types';

function makeSortFrames(
  values: number[],
  algo: 'insertion' | 'bubble' | 'quicksort' | 'mergesort'
): ExecutionFrame[] {
  const arr = [...values];
  const n = arr.length;
  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;
  const maxVal = Math.max(1, ...arr);

  const snap = (
    explanation: string,
    states: Record<number, NodeVisualState>,
    depth = 0,
    heapAllocs = 1
  ) => {
    const useLarge = n > 64;
    const spacing = Math.min(1.15, 7.2 / Math.max(1, n));
    const nodes: NodeDatum[] = useLarge
      ? []
      : arr.map((v, i) => ({
          id: `s_${i}`,
          label: String(v),
          value: v,
          address: hexAddr(i, 0x7ffe3000),
          position: [(i - (n - 1) / 2) * spacing, (v / maxVal) * 2.2 - 1.2, 0],
          state: states[i] ?? 'idle',
          index: i,
        }));

    frames.push({
      stepIndex: frames.length,
      lineHighlight: 1,
      explanation,
      nodes,
      edges: [],
      pointers: {},
      variables: [],
      callStack: Array.from({ length: Math.max(1, depth) }, (_, d) => ({
        id: `d-${d}`,
        fn: algo,
        args: `depth=${d}`,
        depth: d,
        state: 'active' as const,
      })),
      comparisons,
      swaps,
      heapAllocations: heapAllocs,
      largeArrayBars: useLarge
        ? arr.map((v, i) => ({ value: v, state: states[i] ?? 'idle' }))
        : undefined,
    });
  };

  if (algo === 'insertion') {
    snap('Start Insertion Sort O(N²).', {});
    for (let i = 1; i < n; i++) {
      const key = arr[i];
      let j = i - 1;
      comparisons++;
      snap(`Pick key = ${key} at index ${i}.`, { [i]: 'pointer' });
      while (j >= 0 && arr[j] > key) {
        comparisons++;
        arr[j + 1] = arr[j];
        swaps++;
        snap(`Shift ${arr[j]} right to index ${j + 1}.`, { [j]: 'swap', [j + 1]: 'comparing' });
        j--;
      }
      arr[j + 1] = key;
      swaps++;
      const sorted: Record<number, NodeVisualState> = {};
      for (let k = 0; k <= i; k++) sorted[k] = 'visited';
      snap(`Place ${key} at index ${j + 1}.`, sorted);
    }
  } else if (algo === 'bubble') {
    snap('Start Bubble Sort O(N²).', {});
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - i - 1; j++) {
        comparisons++;
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          swaps++;
          snap(`Swap ${arr[j + 1]} and ${arr[j]}.`, { [j]: 'swap', [j + 1]: 'swap' });
        } else {
          snap(`Compare indices ${j} and ${j + 1}.`, { [j]: 'comparing', [j + 1]: 'comparing' });
        }
      }
    }
  } else if (algo === 'quicksort') {
    snap('Start QuickSort O(N log N).', {});
    const qsort = (l: number, r: number, depth: number) => {
      if (l >= r) return;
      const mid = Math.floor((l + r) / 2);
      [arr[mid], arr[r]] = [arr[r], arr[mid]];
      const pivot = arr[r];
      let i = l;
      snap(`Partition [${l}..${r}] around pivot ${pivot}.`, { [r]: 'pointer' }, depth);
      for (let j = l; j < r; j++) {
        comparisons++;
        if (arr[j] < pivot) {
          [arr[i], arr[j]] = [arr[j], arr[i]];
          swaps++;
          snap(`Swap ${arr[j]} <-> ${arr[i]} (< pivot ${pivot}).`, { [i]: 'swap', [j]: 'swap', [r]: 'pointer' }, depth);
          i++;
        } else {
          snap(`Compare ${arr[j]} >= pivot ${pivot}.`, { [j]: 'comparing', [r]: 'pointer' }, depth);
        }
      }
      [arr[i], arr[r]] = [arr[r], arr[i]];
      swaps++;
      snap(`Place pivot ${pivot} at index ${i}.`, { [i]: 'visited' }, depth);
      qsort(l, i - 1, depth + 1);
      qsort(i + 1, r, depth + 1);
    };
    qsort(0, n - 1, 1);
  } else {
    snap('Start Merge Sort O(N log N).', {});
    let allocs = 1;
    const msort = (l: number, r: number, depth: number) => {
      if (l >= r) return;
      const mid = Math.floor((l + r) / 2);
      msort(l, mid, depth + 1);
      msort(mid + 1, r, depth + 1);
      const left = arr.slice(l, mid + 1);
      const right = arr.slice(mid + 1, r + 1);
      allocs += 2;
      let i = 0,
        j = 0,
        k = l;
      while (i < left.length && j < right.length) {
        comparisons++;
        arr[k++] = left[i] <= right[j] ? left[i++] : right[j++];
        swaps++;
        snap(`Merge into index ${k - 1}.`, { [k - 1]: 'comparing' }, depth, allocs);
      }
      while (i < left.length) {
        arr[k++] = left[i++];
        swaps++;
      }
      while (j < right.length) {
        arr[k++] = right[j++];
        swaps++;
      }
      const done: Record<number, NodeVisualState> = {};
      for (let m = l; m <= r; m++) done[m] = 'visited';
      snap(`Merged [${l}..${r}].`, done, depth, allocs);
    };
    msort(0, n - 1, 1);
  }

  const finalStates: Record<number, NodeVisualState> = {};
  for (let i = 0; i < n; i++) finalStates[i] = 'visited';
  snap(`${algo} complete!`, finalStates, 1);
  return frames;
}

function makeAStarFrames(rawInput: string): ExecutionFrame[] {
  // Reuse graph geometry from BFS/Dijkstra with Euclidean heuristic toward node 6
  const baseRun = generateGraphDijkstra(rawInput);
  const lastFrame = baseRun.frames[baseRun.frames.length - 1];
  const nodeCount = lastFrame.nodes.length;
  const goal = nodeCount - 1;
  const positions = lastFrame.nodes.map((n) => n.position);

  const distHeuristic = (u: number) => {
    const p1 = positions[u];
    const p2 = positions[goal];
    return Math.round(
      Math.hypot(p1[0] - p2[0], p1[1] - p2[1], p1[2] - p2[2]) * 1.2
    );
  };

  const adj: { to: number; w: number; edgeId: string }[][] = Array.from(
    { length: nodeCount },
    () => []
  );
  lastFrame.edges.forEach((e) => {
    const u = Number(e.source.replace('g_', ''));
    const v = Number(e.target.replace('g_', ''));
    adj[u].push({ to: v, w: e.weight ?? 1, edgeId: e.id });
    adj[v].push({ to: u, w: e.weight ?? 1, edgeId: e.id });
  });

  const INF = 999999;
  const gScore = Array(nodeCount).fill(INF);
  const fScore = Array(nodeCount).fill(INF);
  const closed = Array(nodeCount).fill(false);
  const cameEdge: (string | null)[] = Array(nodeCount).fill(null);
  const open: { f: number; u: number }[] = [];
  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  const snap = (explanation: string, u: number | null, v: number | null, activeEdge?: string) => {
    const nodes: NodeDatum[] = positions.map((pos, i) => {
      let state: NodeVisualState = closed[i] ? 'visited' : 'idle';
      if (i === v) state = 'comparing';
      if (i === u) state = 'pointer';
      return {
        id: `g_${i}`,
        label: String(i),
        value: i,
        subLabel: gScore[i] < INF ? `g=${gScore[i]} h=${distHeuristic(i)}` : '∞',
        address: hexAddr(i, 0x7ffec100),
        position: pos,
        state,
      };
    });

    const edges: EdgeDatum[] = lastFrame.edges.map((e) => {
      let state: EdgeVisualState = 'idle';
      if (cameEdge.includes(e.id)) state = 'visited';
      if (e.id === activeEdge) state = 'active';
      return { ...e, state };
    });

    frames.push({
      stepIndex: frames.length,
      lineHighlight: 1,
      explanation,
      nodes,
      edges,
      pointers: {},
      variables: [],
      callStack: [{ id: 'a0', fn: 'aStarSearch', args: `goal=${goal}`, depth: 0, state: 'active' }],
      comparisons,
      swaps,
      heapAllocations: open.length + nodeCount,
    });
  };

  gScore[0] = 0;
  fScore[0] = distHeuristic(0);
  open.push({ f: fScore[0], u: 0 });
  swaps++;
  snap(`A* start at 0 with f(0) = h(0) = ${fScore[0]}.`, 0, null);

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const { u } = open.shift()!;
    swaps++;
    if (closed[u]) continue;
    closed[u] = true;
    snap(`Expand lowest f-score node ${u} (f=${fScore[u]}).`, u, null);

    if (u === goal) {
      snap(`Goal node ${goal} reached in ${frames.length} steps!`, goal, null);
      break;
    }

    for (const { to: v, w, edgeId } of adj[u]) {
      comparisons++;
      const tentative = gScore[u] + w;
      if (tentative < gScore[v]) {
        gScore[v] = tentative;
        fScore[v] = tentative + distHeuristic(v);
        cameEdge[v] = edgeId;
        open.push({ f: fScore[v], u: v });
        swaps++;
        snap(`Relax (${u}->${v}): g=${tentative}, f=${fScore[v]}.`, u, v, edgeId);
      }
    }
  }

  return frames;
}

export function generateRaceRun(
  scenarioId: RaceScenarioId,
  rawInput: string,
  sortPair: { slow: 'insertion' | 'bubble'; fast: 'quicksort' | 'mergesort' } = {
    slow: 'insertion',
    fast: 'quicksort',
  }
): RaceRun {
  if (scenarioId === 'sorting') {
    const values = parseNumberList(rawInput, [42, 18, 73, 9, 55, 29, 88, 14, 61, 34], 4, 100);
    const slowFrames = makeSortFrames(values, sortPair.slow);
    const fastFrames = makeSortFrames(values, sortPair.fast);
    const contenders: RaceContender[] = [
      {
        id: sortPair.slow,
        title: sortPair.slow === 'insertion' ? 'Insertion Sort' : 'Bubble Sort',
        complexity: 'O(N²)',
        accentColor: '#F59E0B',
        frames: slowFrames,
      },
      {
        id: sortPair.fast,
        title: sortPair.fast === 'quicksort' ? 'QuickSort' : 'Merge Sort',
        complexity: 'O(N log N)',
        accentColor: '#2563EB',
        frames: fastFrames,
      },
    ];
    return {
      scenarioId,
      title: 'Sorting Complexity Race',
      subtitle: `${values.length} elements · Quadratic vs. Linearithmic`,
      contenders,
      maxSteps: Math.max(...contenders.map((c) => c.frames.length)),
    };
  }

  if (scenarioId === 'graph-pathfinding') {
    const bfsFrames = generateGraphBFS(rawInput).frames.map((f) => ({
      ...f,
      heapAllocations: f.nodes.length + (f.queueOrStackView?.items.length ?? 0),
    }));
    const dijkstraFrames = generateGraphDijkstra(rawInput).frames.map((f) => ({
      ...f,
      heapAllocations: f.nodes.length + (f.queueOrStackView?.items.length ?? 0),
    }));
    const astarFrames = makeAStarFrames(rawInput);

    const contenders: RaceContender[] = [
      {
        id: 'bfs',
        title: 'BFS Wave',
        complexity: 'O(V + E)',
        accentColor: '#0EA5E9',
        frames: bfsFrames,
      },
      {
        id: 'dijkstra',
        title: 'Dijkstra',
        complexity: 'O((V+E) log V)',
        accentColor: '#2563EB',
        frames: dijkstraFrames,
      },
      {
        id: 'astar',
        title: 'A* Heuristic',
        complexity: 'O(E) Guided',
        accentColor: '#10B981',
        frames: astarFrames,
      },
    ];
    return {
      scenarioId,
      title: 'Graph Pathfinding Race',
      subtitle: 'Unweighted Wave vs. Priority Queue vs. Heuristic Beam',
      contenders,
      maxSteps: Math.max(...contenders.map((c) => c.frames.length)),
    };
  }

  // Recursion vs DP Race
  const nums = parseNumberList(rawInput, [4], 1, 1);
  const n = Math.max(3, Math.min(5, nums[0]));
  const recRun = generateExecutionRunLocalFib(n, 'recursive');
  const dpRun = generateExecutionRunLocalFib(n, 'iterative');

  const contenders: RaceContender[] = [
    {
      id: 'fib-rec',
      title: 'Naive Recursion',
      complexity: 'O(2^N)',
      accentColor: '#EF4444',
      frames: recRun,
    },
    {
      id: 'fib-dp',
      title: 'Tabulated 3D DP',
      complexity: 'O(N)',
      accentColor: '#10B981',
      frames: dpRun,
    },
  ];

  return {
    scenarioId,
    title: 'Recursion vs. Dynamic Programming Race',
    subtitle: `fib(${n}) · Exponential Call Tree vs. Linear DP Table`,
    contenders,
    maxSteps: Math.max(...contenders.map((c) => c.frames.length)),
  };
}

import { generateRecursionFibonacci } from '../algorithms/dpRecursion';
function generateExecutionRunLocalFib(n: number, mode: 'recursive' | 'iterative'): ExecutionFrame[] {
  return generateRecursionFibonacci(String(n), mode).frames.map((f) => ({
    ...f,
    heapAllocations: f.nodes.length,
  }));
}
