import {
  CallStackFrame,
  EdgeDatum,
  EdgeVisualState,
  ExecutionFrame,
  GeneratedRun,
  ImplementationMode,
  NodeDatum,
  NodeVisualState,
  hexAddr,
} from './types';

interface GraphSpec {
  nodeCount: number;
  positions: [number, number, number][];
  edges: [number, number, number][]; // u, v, weight
}

const DEFAULT_GRAPH: GraphSpec = {
  nodeCount: 7,
  positions: [
    [-3.6, 1.4, 0.2],   // 0
    [-1.4, 2.3, -1.1],  // 1
    [-1.2, -0.4, 1.4],  // 2
    [1.1, 1.8, 0.6],    // 3
    [1.4, -0.9, -1.2],  // 4
    [3.5, 1.1, -0.4],   // 5
    [3.2, -1.4, 1.1],   // 6
  ],
  edges: [
    [0, 1, 4],
    [0, 2, 2],
    [1, 2, 1],
    [1, 3, 5],
    [2, 3, 8],
    [2, 4, 10],
    [3, 4, 2],
    [3, 5, 6],
    [4, 5, 3],
    [4, 6, 4],
    [5, 6, 1],
  ],
};

function parseGraphInput(rawInput: string): GraphSpec {
  // Accept optional "u-v:w, u-v:w" or fallback to crisp 7-node 3D graph
  const parts = rawInput.split(',').map((s) => s.trim()).filter(Boolean);
  const parsedEdges: [number, number, number][] = [];
  let maxNode = 0;

  for (const part of parts) {
    const m = part.match(/^(\d+)\s*[-:]\s*(\d+)(?:\s*[:=]\s*(\d+))?$/);
    if (m) {
      const u = Number(m[1]);
      const v = Number(m[2]);
      const w = m[3] ? Number(m[3]) : 1;
      if (u !== v && u < 10 && v < 10) {
        parsedEdges.push([u, v, w]);
        maxNode = Math.max(maxNode, u, v);
      }
    }
  }

  if (parsedEdges.length < 3 || maxNode < 2) return DEFAULT_GRAPH;

  const nodeCount = maxNode + 1;
  const positions: [number, number, number][] = [];
  for (let i = 0; i < nodeCount; i++) {
    const angle = (i / nodeCount) * Math.PI * 2;
    const radius = 3.2;
    const y = Math.sin(i * 1.7) * 1.4;
    positions.push([Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
  }
  return { nodeCount, positions, edges: parsedEdges };
}

function buildAdj(spec: GraphSpec) {
  const adj: { to: number; w: number; edgeId: string }[][] = Array.from(
    { length: spec.nodeCount },
    () => []
  );
  spec.edges.forEach(([u, v, w], idx) => {
    const edgeId = `e_${idx}_${u}_${v}`;
    adj[u].push({ to: v, w, edgeId });
    adj[v].push({ to: u, w, edgeId });
  });
  return adj;
}

const BFS_CPP = `void bfs(int start, const vector<vector<int>>& adj) {
    vector<bool> vis(adj.size(), false);
    queue<int> q;
    vis[start] = true;
    q.push(start);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            if (!vis[v]) {
                vis[v] = true;
                q.push(v);
            }
        }
    }
}`;

export function generateGraphBFS(rawInput: string): GeneratedRun {
  const spec = parseGraphInput(rawInput);
  const adj = buildAdj(spec);
  const vis = Array(spec.nodeCount).fill(false);
  const dist = Array(spec.nodeCount).fill(-1);
  const queue: number[] = [];
  const frames: ExecutionFrame[] = [];
  const edgeStates: Record<string, EdgeVisualState> = {};
  let comparisons = 0;
  let swaps = 0;

  const snap = (line: number, explanation: string, current: number | null, checking: number | null = null) => {
    const nodes: NodeDatum[] = Array.from({ length: spec.nodeCount }, (_, i) => {
      let state: NodeVisualState = vis[i] ? 'visited' : 'idle';
      if (i === checking) state = 'comparing';
      if (i === current) state = 'pointer';
      return {
        id: `g_${i}`,
        label: String(i),
        value: i,
        subLabel: dist[i] >= 0 ? `d=${dist[i]}` : 'unvisited',
        address: hexAddr(i, 0x7ffec100),
        position: spec.positions[i],
        state,
        distance: dist[i] >= 0 ? dist[i] : '∞',
        neighbors: adj[i].map((nb) => ({ id: `g_${nb.to}`, label: String(nb.to), weight: nb.w })),
      };
    });

    const edges: EdgeDatum[] = spec.edges.map(([u, v, w], idx) => {
      const eid = `e_${idx}_${u}_${v}`;
      return {
        id: eid,
        source: `g_${u}`,
        target: `g_${v}`,
        weight: w,
        label: String(w),
        state: edgeStates[eid] ?? 'idle',
      };
    });

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges,
      pointers: { u: current !== null ? `g_${current}` : null, v: checking !== null ? `g_${checking}` : null },
      variables: [
        { name: 'u', type: 'int', value: current !== null ? String(current) : '-' },
        { name: 'v', type: 'int', value: checking !== null ? String(checking) : '-' },
        { name: 'q.size()', type: 'size_t', value: String(queue.length) },
      ],
      callStack: [{ id: 'f0', fn: 'bfs', args: 'start=0', depth: 0, state: 'active' }],
      comparisons,
      swaps,
      queueOrStackView: { label: 'std::queue<int> q', items: queue.map(String) },
    });
  };

  vis[0] = true;
  dist[0] = 0;
  queue.push(0);
  swaps++;
  snap(5, 'Mark vertex 0 visited and push onto std::queue q.', 0);

  while (queue.length > 0) {
    const u = queue.shift()!;
    swaps++;
    snap(8, `Pop front vertex u = ${u} from queue (level ${dist[u]}).`, u);

    for (const { to: v, edgeId } of adj[u]) {
      comparisons++;
      edgeStates[edgeId] = edgeStates[edgeId] === 'visited' ? 'visited' : 'comparing';
      snap(10, `Inspect neighbor v = ${v} from u = ${u}: check !vis[${v}].`, u, v);
      if (!vis[v]) {
        vis[v] = true;
        dist[v] = dist[u] + 1;
        queue.push(v);
        swaps++;
        edgeStates[edgeId] = 'visited';
        snap(12, `Discover vertex ${v} at distance ${dist[v]}; enqueue ${v}.`, u, v);
      } else if (edgeStates[edgeId] === 'comparing') {
        edgeStates[edgeId] = 'idle';
      }
    }
  }

  snap(15, 'Queue empty — BFS traversal complete across all reachable vertices.', null);
  return { cppCode: BFS_CPP, frames };
}

const DFS_ITERATIVE_CPP = `void dfsIterative(int start, const vector<vector<int>>& adj) {
    vector<bool> vis(adj.size(), false);
    stack<int> st;
    st.push(start);
    while (!st.empty()) {
        int u = st.top(); st.pop();
        if (vis[u]) continue;
        vis[u] = true;
        for (int v : adj[u]) {
            if (!vis[v]) st.push(v);
        }
    }
}`;

const DFS_RECURSIVE_CPP = `void dfsRec(int u, vector<bool>& vis, const vector<vector<int>>& adj) {
    vis[u] = true;
    for (int v : adj[u]) {
        if (!vis[v]) {
            dfsRec(v, vis, adj);
        }
    }
}`;

export function generateGraphDFS(rawInput: string, mode: ImplementationMode): GeneratedRun {
  const spec = parseGraphInput(rawInput);
  const adj = buildAdj(spec);
  const vis = Array(spec.nodeCount).fill(false);
  const frames: ExecutionFrame[] = [];
  const edgeStates: Record<string, EdgeVisualState> = {};
  let comparisons = 0;
  let swaps = 0;

  const snap = (
    line: number,
    explanation: string,
    current: number | null,
    checking: number | null,
    stackItems: string[],
    callStack: CallStackFrame[]
  ) => {
    const nodes: NodeDatum[] = Array.from({ length: spec.nodeCount }, (_, i) => {
      let state: NodeVisualState = vis[i] ? 'visited' : 'idle';
      if (i === checking) state = 'comparing';
      if (i === current) state = 'pointer';
      return {
        id: `g_${i}`,
        label: String(i),
        value: i,
        subLabel: vis[i] ? 'visited' : 'unvisited',
        address: hexAddr(i, 0x7ffec100),
        position: spec.positions[i],
        state,
        neighbors: adj[i].map((nb) => ({ id: `g_${nb.to}`, label: String(nb.to), weight: nb.w })),
      };
    });

    const edges: EdgeDatum[] = spec.edges.map(([u, v, w], idx) => {
      const eid = `e_${idx}_${u}_${v}`;
      return {
        id: eid,
        source: `g_${u}`,
        target: `g_${v}`,
        weight: w,
        label: String(w),
        state: edgeStates[eid] ?? 'idle',
      };
    });

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges,
      pointers: { u: current !== null ? `g_${current}` : null, v: checking !== null ? `g_${checking}` : null },
      variables: [
        { name: 'u', type: 'int', value: current !== null ? String(current) : '-' },
        { name: 'v', type: 'int', value: checking !== null ? String(checking) : '-' },
      ],
      callStack,
      comparisons,
      swaps,
      queueOrStackView: mode === 'iterative' ? { label: 'std::stack<int> st', items: stackItems } : undefined,
    });
  };

  if (mode === 'iterative') {
    const st: number[] = [0];
    swaps++;
    snap(4, 'Push start vertex 0 onto explicit std::stack<int> st.', 0, null, st.map(String), [
      { id: 'f0', fn: 'dfsIterative', args: 'start=0', depth: 0, state: 'active' },
    ]);

    while (st.length > 0) {
      const u = st.pop()!;
      swaps++;
      comparisons++;
      if (vis[u]) {
        snap(7, `Popped u = ${u} already visited; skip.`, u, null, st.map(String), [
          { id: 'f0', fn: 'dfsIterative', args: `u=${u}`, depth: 0, state: 'active' },
        ]);
        continue;
      }
      vis[u] = true;
      snap(8, `Pop u = ${u} and mark vis[${u}] = true.`, u, null, st.map(String), [
        { id: 'f0', fn: 'dfsIterative', args: `u=${u}`, depth: 0, state: 'active' },
      ]);

      for (const { to: v, edgeId } of adj[u]) {
        comparisons++;
        if (!vis[v]) {
          st.push(v);
          swaps++;
          edgeStates[edgeId] = 'active';
          snap(10, `Neighbor ${v} unvisited; push ${v} onto stack.`, u, v, st.map(String), [
            { id: 'f0', fn: 'dfsIterative', args: `u=${u}`, depth: 0, state: 'active' },
          ]);
        }
      }
    }
    snap(12, 'Stack empty — iterative DFS complete.', null, null, [], [
      { id: 'f0', fn: 'dfsIterative', args: 'done', depth: 0, state: 'returned', returnVal: 'void' },
    ]);
    return { cppCode: DFS_ITERATIVE_CPP, frames };
  }

  // Recursive DFS
  const callStack: CallStackFrame[] = [];
  const dfsRec = (u: number, depth: number) => {
    if (callStack.length > 0) callStack[callStack.length - 1].state = 'waiting';
    callStack.push({ id: `dfs-${u}`, fn: 'dfsRec', args: `u=${u}`, depth, state: 'active' });

    vis[u] = true;
    swaps++;
    snap(2, `Enter dfsRec(${u}): mark vis[${u}] = true.`, u, null, [], callStack.map((c) => ({ ...c })));

    for (const { to: v, edgeId } of adj[u]) {
      comparisons++;
      if (!vis[v]) {
        edgeStates[edgeId] = 'visited';
        snap(5, `Edge ${u}->${v}: vertex ${v} unvisited, recurse dfsRec(${v}).`, u, v, [], callStack.map((c) => ({ ...c })));
        dfsRec(v, depth + 1);
      }
    }

    callStack[callStack.length - 1].state = 'returned';
    callStack[callStack.length - 1].returnVal = 'void';
    snap(7, `Backtrack from dfsRec(${u}).`, u, null, [], callStack.map((c) => ({ ...c })));
    callStack.pop();
    if (callStack.length > 0) callStack[callStack.length - 1].state = 'active';
  };

  dfsRec(0, 0);
  return { cppCode: DFS_RECURSIVE_CPP, frames };
}

const DIJKSTRA_CPP = `vector<int> dijkstra(int src, const vector<vector<pair<int,int>>>& adj) {
    vector<int> dist(adj.size(), INT_MAX);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}`;

export function generateGraphDijkstra(rawInput: string): GeneratedRun {
  const spec = parseGraphInput(rawInput);
  const adj = buildAdj(spec);
  const INF = 999999;
  const dist = Array(spec.nodeCount).fill(INF);
  const settled = Array(spec.nodeCount).fill(false);
  const parentEdge: (string | null)[] = Array(spec.nodeCount).fill(null);
  const pq: { d: number; u: number }[] = [];
  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  const snap = (line: number, explanation: string, u: number | null, v: number | null, activeEdge?: string) => {
    const nodes: NodeDatum[] = Array.from({ length: spec.nodeCount }, (_, i) => {
      let state: NodeVisualState = settled[i] ? 'visited' : 'idle';
      if (i === v) state = 'comparing';
      if (i === u) state = 'pointer';
      return {
        id: `g_${i}`,
        label: String(i),
        value: i,
        subLabel: dist[i] < INF ? `dist=${dist[i]}` : 'dist=∞',
        address: hexAddr(i, 0x7ffec100),
        position: spec.positions[i],
        state,
        distance: dist[i] < INF ? dist[i] : '∞',
        neighbors: adj[i].map((nb) => ({ id: `g_${nb.to}`, label: String(nb.to), weight: nb.w })),
      };
    });

    const edges: EdgeDatum[] = spec.edges.map(([a, b, w], idx) => {
      const eid = `e_${idx}_${a}_${b}`;
      let state: EdgeVisualState = 'idle';
      if (parentEdge.includes(eid)) state = 'visited';
      if (eid === activeEdge) state = 'active';
      return {
        id: eid,
        source: `g_${a}`,
        target: `g_${b}`,
        weight: w,
        label: String(w),
        state,
      };
    });

    const sortedPQ = [...pq].sort((a, b) => a.d - b.d);
    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges,
      pointers: { u: u !== null ? `g_${u}` : null, v: v !== null ? `g_${v}` : null },
      variables: [
        { name: 'u', type: 'int', value: u !== null ? String(u) : '-' },
        { name: 'dist[u]', type: 'int', value: u !== null && dist[u] < INF ? String(dist[u]) : '∞' },
        { name: 'pq.size()', type: 'size_t', value: String(pq.length) },
      ],
      callStack: [{ id: 'f0', fn: 'dijkstra', args: 'src=0', depth: 0, state: 'active' }],
      comparisons,
      swaps,
      queueOrStackView: {
        label: 'min-heap pq (dist, node)',
        items: sortedPQ.map((item) => `(${item.d}, ${item.u})`),
      },
    });
  };

  dist[0] = 0;
  pq.push({ d: 0, u: 0 });
  swaps++;
  snap(5, 'Initialize dist[0] = 0 and push {0, 0} onto min-priority queue.', 0, null);

  while (pq.length > 0) {
    pq.sort((a, b) => a.d - b.d);
    const { d, u } = pq.shift()!;
    swaps++;
    comparisons++;
    if (d > dist[u]) {
      snap(8, `Popped stale pair (${d}, ${u}) since d > dist[${u}] (${dist[u]}); skip.`, u, null);
      continue;
    }
    settled[u] = true;
    snap(7, `Pop minimum vertex u = ${u} with shortest distance d = ${d}.`, u, null);

    for (const { to: v, w, edgeId } of adj[u]) {
      comparisons++;
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        parentEdge[v] = edgeId;
        pq.push({ d: dist[v], u: v });
        swaps++;
        snap(
          11,
          `Relax edge (${u}, ${v}, w=${w}): dist[${v}] updated to ${dist[v]}; push {${dist[v]}, ${v}}.`,
          u,
          v,
          edgeId
        );
      } else {
        snap(10, `Check edge (${u}, ${v}, w=${w}): ${dist[u]}+${w} >= dist[${v}] (${dist[v] < INF ? dist[v] : '∞'}), no update.`, u, v, edgeId);
      }
    }
  }

  snap(16, 'Priority queue empty — shortest paths from vertex 0 finalized.', null, null);
  return { cppCode: DIJKSTRA_CPP, frames };
}

const KRUSKAL_CPP = `int kruskalMST(int n, vector<Edge>& edges) {
    sort(edges.begin(), edges.end()); // by weight
    DSU dsu(n);
    int mstWeight = 0;
    for (const auto& e : edges) {
        if (dsu.find(e.u) != dsu.find(e.v)) {
            dsu.unite(e.u, e.v);
            mstWeight += e.w;
        }
    }
    return mstWeight;
}`;

export function generateGraphKruskal(rawInput: string): GeneratedRun {
  const spec = parseGraphInput(rawInput);
  const parent = Array.from({ length: spec.nodeCount }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) x = parent[x];
    return x;
  };

  const sortedEdges = spec.edges
    .map(([u, v, w], idx) => ({ u, v, w, id: `e_${idx}_${u}_${v}` }))
    .sort((a, b) => a.w - b.w);

  const edgeStates: Record<string, EdgeVisualState> = {};
  const inMST = new Set<number>();
  const frames: ExecutionFrame[] = [];
  let mstWeight = 0;
  let comparisons = 0;
  let swaps = 0;

  const snap = (line: number, explanation: string, u: number | null, v: number | null) => {
    const nodes: NodeDatum[] = Array.from({ length: spec.nodeCount }, (_, i) => {
      let state: NodeVisualState = inMST.has(i) ? 'visited' : 'idle';
      if (i === u || i === v) state = 'pointer';
      return {
        id: `g_${i}`,
        label: String(i),
        value: i,
        subLabel: `root=${find(i)}`,
        address: hexAddr(i, 0x7ffec100),
        position: spec.positions[i],
        state,
      };
    });

    const edges: EdgeDatum[] = spec.edges.map(([a, b, w], idx) => {
      const eid = `e_${idx}_${a}_${b}`;
      return {
        id: eid,
        source: `g_${a}`,
        target: `g_${b}`,
        weight: w,
        label: String(w),
        state: edgeStates[eid] ?? 'idle',
      };
    });

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges,
      pointers: { u: u !== null ? `g_${u}` : null, v: v !== null ? `g_${v}` : null },
      variables: [
        { name: 'mstWeight', type: 'int', value: String(mstWeight) },
        { name: 'e.(u,v,w)', type: 'Edge', value: u !== null && v !== null ? `(${u},${v})` : '-' },
      ],
      callStack: [{ id: 'f0', fn: 'kruskalMST', args: `n=${spec.nodeCount}`, depth: 0, state: 'active' }],
      comparisons,
      swaps,
    });
  };

  snap(2, `Sort all ${sortedEdges.length} edges by ascending weight and initialize DSU.`, null, null);

  for (const e of sortedEdges) {
    const ru = find(e.u);
    const rv = find(e.v);
    comparisons++;
    edgeStates[e.id] = 'comparing';
    snap(6, `Inspect lightest remaining edge (${e.u}, ${e.v}) w=${e.w}: find(${e.u})=${ru}, find(${e.v})=${rv}.`, e.u, e.v);

    if (ru !== rv) {
      parent[ru] = rv;
      mstWeight += e.w;
      swaps++;
      inMST.add(e.u);
      inMST.add(e.v);
      edgeStates[e.id] = 'visited';
      snap(7, `Disjoint sets! unite(${e.u}, ${e.v}) and add weight ${e.w} (mstWeight = ${mstWeight}).`, e.u, e.v);
    } else {
      edgeStates[e.id] = 'rejected';
      snap(6, `Cycle detected (both in set ${ru}); reject edge (${e.u}, ${e.v}).`, e.u, e.v);
    }
  }

  snap(11, `Kruskal's MST complete with total weight = ${mstWeight}.`, null, null);
  return { cppCode: KRUSKAL_CPP, frames };
}
