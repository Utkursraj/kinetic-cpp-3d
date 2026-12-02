import { generateDPKnapsack, generateMergeSortTree, generateRecursionFibonacci } from './dpRecursion';
import { generateGraphBFS, generateGraphDFS, generateGraphDijkstra, generateGraphKruskal } from './graphs';
import { generateDoublyLinked, generateSinglyReverse } from './linkedLists';
import { generateCircularQueue, generateStackTower } from './stacksQueues';
import { generateAVLRotations, generateBSTOps, generateMaxHeap } from './treesHeaps';
import {
  AlgorithmDefinition,
  AlgorithmId,
  CurriculumModule,
  GeneratedRun,
  ImplementationMode,
} from './types';

export const CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: 'linked-lists',
    number: '01',
    title: 'Pointers & Linked Lists',
    subtitle: 'Heap nodes & pointer rewiring',
    algorithms: ['singly-reverse', 'doubly-linked'],
  },
  {
    id: 'stacks-queues',
    number: '02',
    title: 'Stacks & Queues',
    subtitle: 'LIFO towers & circular ring buffers',
    algorithms: ['stack-tower', 'circular-queue'],
  },
  {
    id: 'trees-heaps',
    number: '03',
    title: 'Trees & Heaps',
    subtitle: 'BST, AVL rotations & heapify',
    algorithms: ['bst-ops', 'avl-rotations', 'max-heap'],
  },
  {
    id: 'graphs',
    number: '04',
    title: 'Graphs & Pathfinding',
    subtitle: 'Traversals, shortest path & MST',
    algorithms: ['graph-bfs', 'graph-dfs', 'graph-dijkstra', 'graph-kruskal'],
  },
  {
    id: 'dp-recursion',
    number: '05',
    title: 'Dynamic Programming & Recursion',
    subtitle: 'Volumetric DP tables & call stacks',
    algorithms: ['dp-knapsack', 'recursion-fibonacci', 'recursion-mergesort'],
  },
];

export const ALGORITHMS: Record<AlgorithmId, AlgorithmDefinition> = {
  'singly-reverse': {
    id: 'singly-reverse',
    moduleId: 'linked-lists',
    title: 'Singly Linked List Reversal',
    shortTitle: 'Singly Reversal',
    subtitle: 'In-place pointer reversal with prev/curr/nextTemp',
    supportsModes: ['iterative', 'recursive'],
    defaultInput: '14, 27, 42, 65, 88',
    inputLabel: 'Node Values (comma-separated)',
    inputHint: 'Enter 2 to 8 integers (e.g. 14, 27, 42, 65, 88)',
    complexity: {
      timeBest: 'O(n)',
      timeAverage: 'O(n)',
      timeWorst: 'O(n)',
      space: 'O(1) iterative · O(n) recursive stack',
      notes: 'Each node pointer is visited and rewired exactly once without allocating auxiliary nodes.',
    },
  },
  'doubly-linked': {
    id: 'doubly-linked',
    moduleId: 'linked-lists',
    title: 'Doubly Linked List Splice',
    shortTitle: 'Doubly Linked',
    subtitle: 'Bidirectional prev/next heap pointer manipulation',
    supportsModes: ['iterative'],
    defaultInput: '10, 25, 40, 55',
    inputLabel: 'Initial List Values',
    inputHint: 'Enter 3 to 7 integers; inserts 33 after index 1',
    complexity: {
      timeBest: 'O(1)',
      timeAverage: 'O(1) given node pointer',
      timeWorst: 'O(n) to locate target',
      space: 'O(1)',
      notes: 'Splicing a new DNode updates four pointers in constant time once target is known.',
    },
  },
  'stack-tower': {
    id: 'stack-tower',
    moduleId: 'stacks-queues',
    title: '3D Stack Tower (LIFO)',
    shortTitle: 'Stack Tower',
    subtitle: 'Vector-backed push/pop operations in vertical stack',
    supportsModes: ['iterative'],
    defaultInput: '12, 34, 56, 78',
    inputLabel: 'Push Sequence',
    inputHint: 'Enter 2 to 7 integers to push then pop top 2',
    complexity: {
      timeBest: 'O(1)',
      timeAverage: 'O(1) amortized',
      timeWorst: 'O(n) on vector reallocation',
      space: 'O(n)',
      notes: 'std::stack defaults to std::deque or std::vector for cache-friendly O(1) push_back/pop_back.',
    },
  },
  'circular-queue': {
    id: 'circular-queue',
    moduleId: 'stacks-queues',
    title: 'Circular Ring-Buffer Queue',
    shortTitle: 'Circular Queue',
    subtitle: 'Modulo wrap-around with front and rear indices',
    supportsModes: ['iterative'],
    defaultInput: '15, 28, 41, 63, 79, 92',
    inputLabel: 'Enqueue Sequence (cap = 6)',
    inputHint: 'Up to 6 integers; demonstrates dequeue & modulo wrap-around',
    complexity: {
      timeBest: 'O(1)',
      timeAverage: 'O(1)',
      timeWorst: 'O(1)',
      space: 'O(k) fixed ring capacity',
      notes: 'Uses (index + 1) % cap arithmetic to eliminate O(n) array shifts on dequeue.',
    },
  },
  'bst-ops': {
    id: 'bst-ops',
    moduleId: 'trees-heaps',
    title: 'Binary Search Tree Insert',
    shortTitle: 'BST Insert',
    subtitle: 'Ordered binary search & leaf attachment',
    supportsModes: ['iterative', 'recursive'],
    defaultInput: '50, 30, 70, 20, 40, 60, 80',
    inputLabel: 'Insertion Keys',
    inputHint: 'Try sorted input (10, 20, 30, 40, 50) for worst-case skew',
    complexity: {
      timeBest: 'O(log n)',
      timeAverage: 'O(log n)',
      timeWorst: 'O(n) skewed chain',
      space: 'O(1) iterative · O(h) recursive',
      notes: 'Unbalanced BST degrades to a linked list on sorted keys; motivates AVL self-balancing.',
    },
  },
  'avl-rotations': {
    id: 'avl-rotations',
    moduleId: 'trees-heaps',
    title: 'AVL Self-Balancing Rotations',
    shortTitle: 'AVL Rotations',
    subtitle: 'LL, RR, LR, RL rotations preserving |bf| <= 1',
    supportsModes: ['recursive'],
    defaultInput: '30, 20, 10, 40, 50, 25, 22',
    inputLabel: 'Insertion Sequence',
    inputHint: 'Default triggers LL, RR, and LR double rotations',
    complexity: {
      timeBest: 'O(log n)',
      timeAverage: 'O(log n)',
      timeWorst: 'O(log n)',
      space: 'O(log n)',
      notes: 'Strict height-balance invariant |h(L) - h(R)| <= 1 guarantees logarithmic height.',
    },
  },
  'max-heap': {
    id: 'max-heap',
    moduleId: 'trees-heaps',
    title: 'Max-Heap Build & Heapify',
    shortTitle: 'Max-Heap',
    subtitle: 'Bottom-up Floyd heapifyDown with array sync',
    supportsModes: ['recursive'],
    defaultInput: '18, 42, 23, 85, 64, 91, 37',
    inputLabel: 'Initial Array Elements',
    inputHint: 'Enter 3 to 9 integers for bottom-up max-heap construction',
    complexity: {
      timeBest: 'O(n)',
      timeAverage: 'O(n)',
      timeWorst: 'O(n) buildMaxHeap · O(log n) pop',
      space: 'O(log n) recursive stack',
      notes: 'Building a heap bottom-up from n/2 - 1 down to 0 runs in linear O(n) time.',
    },
  },
  'graph-bfs': {
    id: 'graph-bfs',
    moduleId: 'graphs',
    title: 'Breadth-First Search (BFS)',
    shortTitle: 'Graph BFS',
    subtitle: 'Level-order traversal wave via std::queue',
    supportsModes: ['iterative'],
    defaultInput: '0-1:4, 0-2:2, 1-2:1, 1-3:5, 2-3:8, 3-4:2, 4-5:3, 5-6:1',
    inputLabel: 'Graph Edge List (u-v:w)',
    inputHint: 'Comma-separated edges like 0-1:4, 0-2:2',
    complexity: {
      timeBest: 'O(V + E)',
      timeAverage: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
      notes: 'Finds unweighted shortest paths in O(V + E) using an adjacency list and FIFO queue.',
    },
  },
  'graph-dfs': {
    id: 'graph-dfs',
    moduleId: 'graphs',
    title: 'Depth-First Search (DFS)',
    shortTitle: 'Graph DFS',
    subtitle: 'Deep recursive & stack-based graph exploration',
    supportsModes: ['recursive', 'iterative'],
    defaultInput: '0-1:4, 0-2:2, 1-2:1, 1-3:5, 2-3:8, 3-4:2, 4-5:3, 5-6:1',
    inputLabel: 'Graph Edge List (u-v:w)',
    inputHint: 'Comma-separated edges like 0-1:4, 1-3:5',
    complexity: {
      timeBest: 'O(V + E)',
      timeAverage: 'O(V + E)',
      timeWorst: 'O(V + E)',
      space: 'O(V)',
      notes: 'Switch between recursive call-stack DFS and iterative std::stack DFS.',
    },
  },
  'graph-dijkstra': {
    id: 'graph-dijkstra',
    moduleId: 'graphs',
    title: "Dijkstra's Shortest Path",
    shortTitle: 'Dijkstra',
    subtitle: 'Min-heap priority_queue relaxation from source 0',
    supportsModes: ['iterative'],
    defaultInput: '0-1:4, 0-2:2, 1-2:1, 1-3:5, 2-3:8, 3-4:2, 3-5:6, 4-5:3, 4-6:4, 5-6:1',
    inputLabel: 'Weighted Edges (u-v:w)',
    inputHint: 'Non-negative edge weights u-v:weight',
    complexity: {
      timeBest: 'O((V + E) log V)',
      timeAverage: 'O((V + E) log V)',
      timeWorst: 'O((V + E) log V)',
      space: 'O(V + E)',
      notes: 'Uses std::priority_queue with greater<> to greedily settle the closest frontier node.',
    },
  },
  'graph-kruskal': {
    id: 'graph-kruskal',
    moduleId: 'graphs',
    title: "Kruskal's Minimum Spanning Tree",
    shortTitle: "Kruskal's MST",
    subtitle: 'Sorted edge selection with Disjoint Set Union',
    supportsModes: ['iterative'],
    defaultInput: '0-1:4, 0-2:2, 1-2:1, 1-3:5, 2-3:8, 3-4:2, 3-5:6, 4-5:3, 4-6:4, 5-6:1',
    inputLabel: 'Weighted Edges (u-v:w)',
    inputHint: 'Green edges join MST; red dashed edges form cycles and are rejected',
    complexity: {
      timeBest: 'O(E log E)',
      timeAverage: 'O(E log E)',
      timeWorst: 'O(E log E)',
      space: 'O(V + E)',
      notes: 'Disjoint Set Union with path compression keeps cycle checks near O(1) amortized.',
    },
  },
  'dp-knapsack': {
    id: 'dp-knapsack',
    moduleId: 'dp-recursion',
    title: '0/1 Knapsack 3D DP Table',
    shortTitle: '0/1 Knapsack',
    subtitle: 'Volumetric value bars with dependency beams',
    supportsModes: ['iterative'],
    defaultInput: '1, 2, 3, 6, 10, 12',
    inputLabel: 'Weights then Values (3 weights, 3 values)',
    inputHint: 'Format: w1, w2, w3, v1, v2, v3 (capacity W=5)',
    complexity: {
      timeBest: 'O(n · W)',
      timeAverage: 'O(n · W)',
      timeWorst: 'O(n · W)',
      space: 'O(n · W)',
      notes: 'Each cell dp[i][w] depends only on row i-1 at columns w and w - wt[i-1].',
    },
  },
  'recursion-fibonacci': {
    id: 'recursion-fibonacci',
    moduleId: 'dp-recursion',
    title: 'Fibonacci Tree & Call Stack',
    shortTitle: 'Fibonacci',
    subtitle: 'Overlapping recursive subtrees vs O(n) DP',
    supportsModes: ['recursive', 'iterative'],
    defaultInput: '4',
    inputLabel: 'Input n (2 to 5)',
    inputHint: 'Compare exponential O(2^n) recursion tree vs linear iterative DP',
    complexity: {
      timeBest: 'O(n) DP',
      timeAverage: 'O(2^n) recursive · O(n) DP',
      timeWorst: 'O(2^n) recursive',
      space: 'O(n)',
      notes: 'Watch the 3D tree and call-stack tower reveal redundant subcalls in naive recursion.',
    },
  },
  'recursion-mergesort': {
    id: 'recursion-mergesort',
    moduleId: 'dp-recursion',
    title: 'Merge Sort Recursion Tree',
    shortTitle: 'Merge Sort',
    subtitle: 'Divide-and-conquer split & linear merge phases',
    supportsModes: ['recursive'],
    defaultInput: '38, 27, 43, 3, 9, 82, 10',
    inputLabel: 'Unsorted Array',
    inputHint: 'Enter 4 to 8 integers to visualize recursive splits & merges',
    complexity: {
      timeBest: 'O(n log n)',
      timeAverage: 'O(n log n)',
      timeWorst: 'O(n log n)',
      space: 'O(n)',
      notes: 'Guaranteed O(n log n) worst-case performance with stable merging across log n levels.',
    },
  },
};

export function generatePresetInput(algorithmId: AlgorithmId, kind: 'random' | 'worst'): string {
  const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

  switch (algorithmId) {
    case 'singly-reverse':
    case 'doubly-linked':
    case 'stack-tower':
    case 'circular-queue': {
      const len = algorithmId === 'circular-queue' ? 6 : 5;
      if (kind === 'worst') return Array.from({ length: len }, (_, i) => (len - i) * 15).join(', ');
      return Array.from({ length: len }, () => randInt(10, 95)).join(', ');
    }
    case 'bst-ops':
      if (kind === 'worst') return '10, 20, 30, 40, 50, 60'; // Degenerate skewed BST!
      return [50, ...Array.from({ length: 6 }, () => randInt(12, 88))].join(', ');
    case 'avl-rotations':
      if (kind === 'worst') return '10, 20, 30, 40, 50, 60, 70'; // Sequential RR cascade
      return Array.from({ length: 7 }, () => randInt(10, 90)).join(', ');
    case 'max-heap':
      if (kind === 'worst') return '10, 20, 30, 40, 50, 60, 70'; // Strictly ascending triggers max swaps
      return Array.from({ length: 7 }, () => randInt(12, 99)).join(', ');
    case 'graph-bfs':
    case 'graph-dfs':
    case 'graph-dijkstra':
    case 'graph-kruskal':
      if (kind === 'worst') {
        return '0-1:9, 0-2:8, 1-2:7, 1-3:6, 2-3:5, 2-4:4, 3-4:3, 3-5:2, 4-5:1, 4-6:6, 5-6:2';
      }
      return [
        `0-1:${randInt(1, 9)}`,
        `0-2:${randInt(1, 9)}`,
        `1-2:${randInt(1, 9)}`,
        `1-3:${randInt(1, 9)}`,
        `2-4:${randInt(1, 9)}`,
        `3-4:${randInt(1, 9)}`,
        `3-5:${randInt(1, 9)}`,
        `4-6:${randInt(1, 9)}`,
        `5-6:${randInt(1, 9)}`,
      ].join(', ');
    case 'dp-knapsack':
      if (kind === 'worst') return '1, 1, 2, 10, 14, 20';
      return `${randInt(1, 2)}, ${randInt(2, 3)}, ${randInt(3, 4)}, ${randInt(4, 9)}, ${randInt(8, 15)}, ${randInt(12, 22)}`;
    case 'recursion-fibonacci':
      return kind === 'worst' ? '5' : String(randInt(3, 4));
    case 'recursion-mergesort':
      if (kind === 'worst') return '82, 65, 51, 43, 38, 27, 10, 3';
      return Array.from({ length: 7 }, () => randInt(5, 95)).join(', ');
  }
}

export function generateExecutionRun(
  algorithmId: AlgorithmId,
  rawInput: string,
  mode: ImplementationMode
): GeneratedRun {
  switch (algorithmId) {
    case 'singly-reverse':
      return generateSinglyReverse(rawInput, mode);
    case 'doubly-linked':
      return generateDoublyLinked(rawInput);
    case 'stack-tower':
      return generateStackTower(rawInput);
    case 'circular-queue':
      return generateCircularQueue(rawInput);
    case 'bst-ops':
      return generateBSTOps(rawInput, mode);
    case 'avl-rotations':
      return generateAVLRotations(rawInput);
    case 'max-heap':
      return generateMaxHeap(rawInput);
    case 'graph-bfs':
      return generateGraphBFS(rawInput);
    case 'graph-dfs':
      return generateGraphDFS(rawInput, mode);
    case 'graph-dijkstra':
      return generateGraphDijkstra(rawInput);
    case 'graph-kruskal':
      return generateGraphKruskal(rawInput);
    case 'dp-knapsack':
      return generateDPKnapsack(rawInput);
    case 'recursion-fibonacci':
      return generateRecursionFibonacci(rawInput, mode);
    case 'recursion-mergesort':
      return generateMergeSortTree(rawInput);
  }
}
