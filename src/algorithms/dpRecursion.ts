import { parseNumberList } from './linkedLists';
import {
  CallStackFrame,
  DPDependencyBeam,
  EdgeDatum,
  ExecutionFrame,
  GeneratedRun,
  ImplementationMode,
  NodeDatum,
  NodeVisualState,
  hexAddr,
} from './types';

const KNAPSACK_CPP = `int knapsack(int W, const vector<int>& wt, const vector<int>& val) {
    int n = wt.size();
    vector<vector<int>> dp(n + 1, vector<int>(W + 1, 0));
    for (int i = 1; i <= n; i++) {
        for (int w = 1; w <= W; w++) {
            dp[i][w] = dp[i - 1][w];
            if (wt[i - 1] <= w) {
                dp[i][w] = max(dp[i][w], val[i - 1] + dp[i - 1][w - wt[i - 1]]);
            }
        }
    }
    return dp[n][W];
}`;

export function generateDPKnapsack(rawInput: string): GeneratedRun {
  // Input format: "W=5 | wt:1,2,3 | val:6,10,12" or simple numbers fallback
  const W = 5;
  const nums = parseNumberList(rawInput, [1, 2, 3, 6, 10, 12], 4, 8);
  const half = Math.floor(nums.length / 2);
  const wt = nums.slice(0, Math.min(3, half)).map((x) => Math.max(1, Math.min(W, Math.abs(x))));
  const val = nums.slice(half, half + wt.length).map((x) => Math.max(2, Math.abs(x)));
  const n = wt.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0));
  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  const snap = (
    line: number,
    explanation: string,
    activeCell: [number, number] | null,
    deps: DPDependencyBeam[],
    vars: { name: string; type: string; value: string }[]
  ) => {
    const cells: { row: number; col: number; value: number; state: NodeVisualState }[] = [];
    for (let r = 0; r <= n; r++) {
      for (let c = 0; c <= W; c++) {
        let state: NodeVisualState = dp[r][c] > 0 ? 'visited' : 'idle';
        if (activeCell && activeCell[0] === r && activeCell[1] === c) state = 'pointer';
        else if (deps.some((d) => d.from[0] === r && d.from[1] === c)) state = 'comparing';
        cells.push({ row: r, col: c, value: dp[r][c], state });
      }
    }

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes: [],
      edges: [],
      pointers: {},
      variables: vars,
      callStack: [{ id: 'f0', fn: 'knapsack', args: `W=${W}, n=${n}`, depth: 0, state: 'active' }],
      dpGrid: {
        rows: n + 1,
        cols: W + 1,
        rowLabels: ['i=0 (∅)', ...wt.map((w, idx) => `i=${idx + 1} (w:${w},v:${val[idx]})`)],
        colLabels: Array.from({ length: W + 1 }, (_, c) => `w=${c}`),
        cells,
        dependencies: deps,
      },
      comparisons,
      swaps,
    });
  };

  snap(3, `Allocate (${n + 1}) x (${W + 1}) zero-initialized 3D DP table.`, null, [], [
    { name: 'n', type: 'int', value: String(n) },
    { name: 'W', type: 'int', value: String(W) },
  ]);

  for (let i = 1; i <= n; i++) {
    for (let w = 1; w <= W; w++) {
      const itemWt = wt[i - 1];
      const itemVal = val[i - 1];

      dp[i][w] = dp[i - 1][w];
      swaps++;
      const deps: DPDependencyBeam[] = [{ from: [i - 1, w], to: [i, w], label: 'skip' }];
      snap(
        6,
        `dp[${i}][${w}] = dp[${i - 1}][${w}] (${dp[i - 1][w]}) — baseline excluding item ${i}.`,
        [i, w],
        deps,
        [
          { name: 'i', type: 'int', value: `${i} (wt=${itemWt}, val=${itemVal})` },
          { name: 'w', type: 'int', value: String(w) },
          { name: `dp[${i}][${w}]`, type: 'int', value: String(dp[i][w]) },
        ]
      );

      comparisons++;
      if (itemWt <= w) {
        const takeVal = itemVal + dp[i - 1][w - itemWt];
        const takeDeps: DPDependencyBeam[] = [
          { from: [i - 1, w], to: [i, w] },
          { from: [i - 1, w - itemWt], to: [i, w], label: `+${itemVal}` },
        ];
        if (takeVal > dp[i][w]) {
          dp[i][w] = takeVal;
          swaps++;
        }
        snap(
          8,
          `Item ${i} fits (wt ${itemWt} <= ${w}): max(skip=${dp[i - 1][w]}, take=${itemVal}+dp[${i - 1}][${w - itemWt}]=${takeVal}) = ${dp[i][w]}.`,
          [i, w],
          takeDeps,
          [
            { name: 'i', type: 'int', value: String(i) },
            { name: 'w', type: 'int', value: String(w) },
            { name: 'take', type: 'int', value: String(takeVal) },
            { name: `dp[${i}][${w}]`, type: 'int', value: String(dp[i][w]) },
          ]
        );
      }
    }
  }

  snap(12, `Optimal knapsack value = dp[${n}][${W}] = ${dp[n][W]}.`, [n, W], [], [
    { name: 'answer', type: 'int', value: String(dp[n][W]) },
  ]);

  return { cppCode: KNAPSACK_CPP, frames };
}

const FIB_REC_CPP = `int fib(int n) {
    if (n <= 1) return n;
    int left = fib(n - 1);
    int right = fib(n - 2);
    return left + right;
}`;

const FIB_ITER_CPP = `int fibDP(int n) {
    if (n <= 1) return n;
    vector<int> dp(n + 1, 0);
    dp[1] = 1;
    for (int i = 2; i <= n; i++) {
        dp[i] = dp[i - 1] + dp[i - 2];
    }
    return dp[n];
}`;

export function generateRecursionFibonacci(rawInput: string, mode: ImplementationMode): GeneratedRun {
  const nums = parseNumberList(rawInput, [4], 1, 1);
  const n = Math.max(2, Math.min(5, nums[0]));
  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  if (mode === 'iterative') {
    const dp = Array(n + 1).fill(0);
    dp[1] = 1;
    const snapDP = (line: number, explanation: string, activeIdx: number | null) => {
      const nodes: NodeDatum[] = dp.map((v, i) => ({
        id: `fibdp_${i}`,
        label: String(v),
        value: v,
        subLabel: `dp[${i}]`,
        address: hexAddr(i, 0x7ffed000),
        position: [(i - n / 2) * 2.1, v * 0.35, 0],
        state: i === activeIdx ? 'pointer' : i < (activeIdx ?? n + 1) ? 'visited' : 'idle',
        index: i,
      }));
      frames.push({
        stepIndex: frames.length,
        lineHighlight: line,
        explanation,
        nodes,
        edges: [],
        pointers: activeIdx !== null ? { i: `fibdp_${activeIdx}` } : {},
        variables: [
          { name: 'n', type: 'int', value: String(n) },
          { name: 'i', type: 'int', value: activeIdx !== null ? String(activeIdx) : '-' },
        ],
        callStack: [{ id: 'f0', fn: 'fibDP', args: `n=${n}`, depth: 0, state: 'active' }],
        comparisons,
        swaps,
        arrayStrip: dp.map((v, i) => ({
          index: i,
          value: v,
          state: i === activeIdx ? 'pointer' : 'visited',
        })),
      });
    };

    snapDP(4, 'Initialize base table dp[0] = 0, dp[1] = 1.', 1);
    for (let i = 2; i <= n; i++) {
      comparisons++;
      dp[i] = dp[i - 1] + dp[i - 2];
      swaps++;
      snapDP(6, `Bottom-up transition: dp[${i}] = dp[${i - 1}] (${dp[i - 1]}) + dp[${i - 2}] (${dp[i - 2]}) = ${dp[i]}.`, i);
    }
    snapDP(8, `Return fibDP(${n}) = ${dp[n]} in O(n) time.`, n);
    return { cppCode: FIB_ITER_CPP, frames };
  }

  // Recursive Fibonacci Tree + Call Stack Tower
  interface FibNode {
    id: string;
    n: number;
    val: number | null;
    depth: number;
    x: number;
    y: number;
    parentId: string | null;
    state: NodeVisualState;
  }

  const treeNodes: FibNode[] = [];
  const treeEdges: EdgeDatum[] = [];
  const callStack: CallStackFrame[] = [];
  let counter = 0;

  const snapTree = (line: number, explanation: string) => {
    const nodes: NodeDatum[] = treeNodes.map((tn) => ({
      id: tn.id,
      label: tn.val !== null ? `f(${tn.n})=${tn.val}` : `fib(${tn.n})`,
      value: tn.val ?? `fib(${tn.n})`,
      subLabel: `depth ${tn.depth}`,
      address: hexAddr(Number(tn.id.split('_')[1]), 0x7ffed200),
      position: [tn.x, tn.y, 0],
      state: tn.state,
    }));

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges: treeEdges.map((e) => ({ ...e })),
      pointers: {},
      variables: [
        { name: 'depth', type: 'int', value: String(callStack.length) },
        { name: 'calls', type: 'int', value: String(treeNodes.length) },
      ],
      callStack: callStack.map((c) => ({ ...c })),
      comparisons,
      swaps,
    });
  };

  function solve(val: number, depth: number, x: number, spread: number, parentId: string | null): number {
    const id = `fib_${counter++}`;
    const node: FibNode = {
      id,
      n: val,
      val: null,
      depth,
      x,
      y: 2.8 - depth * 1.45,
      parentId,
      state: 'pointer',
    };
    treeNodes.push(node);
    if (parentId) {
      treeEdges.push({
        id: `${parentId}->${id}`,
        source: parentId,
        target: id,
        directed: true,
        state: 'active',
      });
    }

    if (callStack.length > 0) callStack[callStack.length - 1].state = 'waiting';
    callStack.push({ id, fn: 'fib', args: `n=${val}`, depth, state: 'active' });

    comparisons++;
    snapTree(2, `Push stack frame fib(${val}); check base case n <= 1.`);

    if (val <= 1) {
      node.val = val;
      node.state = 'visited';
      callStack[callStack.length - 1].state = 'returned';
      callStack[callStack.length - 1].returnVal = String(val);
      snapTree(2, `Base case: fib(${val}) returns ${val}.`);
      callStack.pop();
      if (callStack.length > 0) callStack[callStack.length - 1].state = 'active';
      return val;
    }

    node.state = 'comparing';
    snapTree(3, `fib(${val}) invokes left subproblem fib(${val - 1}).`);
    const left = solve(val - 1, depth + 1, x - spread, spread * 0.54, id);

    node.state = 'comparing';
    snapTree(4, `fib(${val}) received left=${left}; now invoke fib(${val - 2}).`);
    const right = solve(val - 2, depth + 1, x + spread, spread * 0.54, id);

    node.val = left + right;
    node.state = 'visited';
    swaps++;
    callStack[callStack.length - 1].state = 'returned';
    callStack[callStack.length - 1].returnVal = String(node.val);
    snapTree(5, `fib(${val}) returns left (${left}) + right (${right}) = ${node.val}.`);
    callStack.pop();
    if (callStack.length > 0) callStack[callStack.length - 1].state = 'active';
    return node.val;
  }

  solve(n, 0, 0, 3.0, null);
  return { cppCode: FIB_REC_CPP, frames };
}

const MERGESORT_CPP = `void mergeSort(vector<int>& a, int l, int r) {
    if (l >= r) return;
    int mid = l + (r - l) / 2;
    mergeSort(a, l, mid);
    mergeSort(a, mid + 1, r);
    merge(a, l, mid, r);
}`;

export function generateMergeSortTree(rawInput: string): GeneratedRun {
  const arr = parseNumberList(rawInput, [38, 27, 43, 3, 9, 82, 10], 4, 8);
  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  interface MSNode {
    id: string;
    slice: number[];
    l: number;
    r: number;
    depth: number;
    x: number;
    y: number;
    state: NodeVisualState;
  }

  const nodesMap = new Map<string, MSNode>();
  const edges: EdgeDatum[] = [];
  const callStack: CallStackFrame[] = [];
  let counter = 0;

  const snap = (line: number, explanation: string) => {
    const nodes: NodeDatum[] = Array.from(nodesMap.values()).map((mn) => ({
      id: mn.id,
      label: `[${mn.slice.join(',')}]`,
      value: mn.slice.join(', '),
      subLabel: `[${mn.l}..${mn.r}]`,
      address: hexAddr(Number(mn.id.split('_')[1]), 0x7ffee000),
      position: [mn.x, mn.y, 0],
      state: mn.state,
    }));

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges: edges.map((e) => ({ ...e })),
      pointers: {},
      variables: [
        { name: 'depth', type: 'int', value: String(callStack.length) },
        { name: 'array', type: 'vector<int>', value: `[${arr.join(', ')}]` },
      ],
      callStack: callStack.map((c) => ({ ...c })),
      comparisons,
      swaps,
      arrayStrip: arr.map((v, idx) => ({ index: idx, value: v, state: 'visited' })),
    });
  };

  function sort(l: number, r: number, depth: number, x: number, spread: number, parentId: string | null) {
    const id = `ms_${counter++}`;
    const node: MSNode = {
      id,
      slice: arr.slice(l, r + 1),
      l,
      r,
      depth,
      x,
      y: 2.6 - depth * 1.55,
      state: 'pointer',
    };
    nodesMap.set(id, node);
    if (parentId) {
      edges.push({ id: `${parentId}->${id}`, source: parentId, target: id, directed: true, state: 'active' });
    }

    if (callStack.length > 0) callStack[callStack.length - 1].state = 'waiting';
    callStack.push({ id, fn: 'mergeSort', args: `l=${l}, r=${r}`, depth, state: 'active' });

    comparisons++;
    if (l >= r) {
      node.state = 'visited';
      callStack[callStack.length - 1].state = 'returned';
      callStack[callStack.length - 1].returnVal = 'void';
      snap(2, `Base case l=${l} >= r=${r}: single element [${arr[l]}] is sorted.`);
      callStack.pop();
      if (callStack.length > 0) callStack[callStack.length - 1].state = 'active';
      return;
    }

    const mid = Math.floor(l + (r - l) / 2);
    node.state = 'comparing';
    snap(3, `Split subarray [${l}..${r}] at mid = ${mid}.`);

    sort(l, mid, depth + 1, x - spread, spread * 0.54, id);
    sort(mid + 1, r, depth + 1, x + spread, spread * 0.54, id);

    // Merge step
    const leftArr = arr.slice(l, mid + 1);
    const rightArr = arr.slice(mid + 1, r + 1);
    let i = 0;
    let j = 0;
    let k = l;
    while (i < leftArr.length && j < rightArr.length) {
      comparisons++;
      if (leftArr[i] <= rightArr[j]) arr[k++] = leftArr[i++];
      else arr[k++] = rightArr[j++];
      swaps++;
    }
    while (i < leftArr.length) arr[k++] = leftArr[i++];
    while (j < rightArr.length) arr[k++] = rightArr[j++];

    node.slice = arr.slice(l, r + 1);
    node.state = 'visited';
    callStack[callStack.length - 1].state = 'returned';
    callStack[callStack.length - 1].returnVal = 'merged';
    snap(6, `merge(a, ${l}, ${mid}, ${r}) -> [${node.slice.join(', ')}].`);

    callStack.pop();
    if (callStack.length > 0) callStack[callStack.length - 1].state = 'active';
  }

  sort(0, arr.length - 1, 0, 0, 3.3, null);
  return { cppCode: MERGESORT_CPP, frames };
}
