import { parseNumberList } from './linkedLists';
import {
  CallStackFrame,
  EdgeDatum,
  ExecutionFrame,
  GeneratedRun,
  ImplementationMode,
  NodeDatum,
  NodeVisualState,
  hexAddr,
} from './types';

interface TreeNodeInternal {
  id: string;
  val: number;
  addr: string;
  left: TreeNodeInternal | null;
  right: TreeNodeInternal | null;
  height: number;
}

function layoutBinaryTree(
  root: TreeNodeInternal | null,
  states: Record<string, NodeVisualState>,
  edgeStates: Record<string, 'idle' | 'comparing' | 'active' | 'visited'>,
  showBalance = false
): { nodes: NodeDatum[]; edges: EdgeDatum[] } {
  const nodes: NodeDatum[] = [];
  const edges: EdgeDatum[] = [];
  if (!root) return { nodes, edges };

  const getHeight = (n: TreeNodeInternal | null): number => (n ? n.height : 0);

  const traverse = (
    node: TreeNodeInternal,
    x: number,
    y: number,
    spread: number
  ) => {
    const bf = getHeight(node.left) - getHeight(node.right);
    nodes.push({
      id: node.id,
      label: String(node.val),
      value: node.val,
      subLabel: showBalance ? `h:${node.height} bf:${bf >= 0 ? '+' : ''}${bf}` : node.addr,
      address: node.addr,
      position: [x, y, 0],
      state: states[node.id] ?? 'idle',
      height: node.height,
      balanceFactor: bf,
      pointers: [
        { label: 'left', targetAddress: node.left?.addr ?? null },
        { label: 'right', targetAddress: node.right?.addr ?? null },
      ],
    });

    const nextSpread = Math.max(spread * 0.54, 1.15);
    if (node.left) {
      const eid = `${node.id}->${node.left.id}`;
      edges.push({
        id: eid,
        source: node.id,
        target: node.left.id,
        directed: true,
        label: 'L',
        state: edgeStates[eid] ?? 'idle',
      });
      traverse(node.left, x - spread, y - 1.85, nextSpread);
    }
    if (node.right) {
      const eid = `${node.id}->${node.right.id}`;
      edges.push({
        id: eid,
        source: node.id,
        target: node.right.id,
        directed: true,
        label: 'R',
        state: edgeStates[eid] ?? 'idle',
      });
      traverse(node.right, x + spread, y - 1.85, nextSpread);
    }
  };

  traverse(root, 0, 2.5, 3.2);
  return { nodes, edges };
}

const BST_ITERATIVE_CPP = `TreeNode* insertBST(TreeNode* root, int key) {
    TreeNode* node = new TreeNode(key);
    if (!root) return node;
    TreeNode* curr = root;
    TreeNode* parent = nullptr;
    while (curr != nullptr) {
        parent = curr;
        if (key < curr->val) curr = curr->left;
        else curr = curr->right;
    }
    if (key < parent->val) parent->left = node;
    else parent->right = node;
    return root;
}`;

const BST_RECURSIVE_CPP = `TreeNode* insertBSTRec(TreeNode* root, int key) {
    if (root == nullptr) {
        return new TreeNode(key);
    }
    if (key < root->val) {
        root->left = insertBSTRec(root->left, key);
    } else if (key > root->val) {
        root->right = insertBSTRec(root->right, key);
    }
    return root;
}`;

export function generateBSTOps(rawInput: string, mode: ImplementationMode): GeneratedRun {
  const values = parseNumberList(rawInput, [50, 30, 70, 20, 40, 60, 80], 3, 9);
  const frames: ExecutionFrame[] = [];
  let root: TreeNodeInternal | null = null;
  let comparisons = 0;
  let swaps = 0;
  let idCounter = 0;

  const updateHeights = (n: TreeNodeInternal | null): number => {
    if (!n) return 0;
    n.height = 1 + Math.max(updateHeights(n.left), updateHeights(n.right));
    return n.height;
  };

  const snap = (
    line: number,
    explanation: string,
    states: Record<string, NodeVisualState>,
    edgeStates: Record<string, 'idle' | 'comparing' | 'active' | 'visited'>,
    pointers: Record<string, string | null>,
    variables: { name: string; type: string; value: string }[],
    callStack: CallStackFrame[]
  ) => {
    updateHeights(root);
    const { nodes, edges } = layoutBinaryTree(root, states, edgeStates, false);
    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges,
      pointers,
      variables,
      callStack,
      comparisons,
      swaps,
    });
  };

  if (mode === 'iterative') {
    for (const key of values) {
      const nodeId = `bst_${idCounter}`;
      const nodeAddr = hexAddr(idCounter, 0x7ffe9000);
      idCounter++;
      const newNode: TreeNodeInternal = { id: nodeId, val: key, addr: nodeAddr, left: null, right: null, height: 1 };

      if (!root) {
        root = newNode;
        swaps++;
        snap(
          3,
          `Tree is empty; allocate root node ${key} at ${nodeAddr}.`,
          { [nodeId]: 'visited' },
          {},
          { root: nodeId },
          [
            { name: 'key', type: 'int', value: String(key) },
            { name: 'root', type: 'TreeNode*', value: nodeAddr },
          ],
          [{ id: 'f0', fn: 'insertBST', args: `root=nullptr, key=${key}`, depth: 0, state: 'active' }]
        );
        continue;
      }

      let curr: TreeNodeInternal | null = root;
      let parent: TreeNodeInternal | null = null;

      snap(
        4,
        `Insert ${key}: start iterative descent with curr = root (${root.val}).`,
        { [root.id]: 'pointer' },
        {},
        { curr: root.id },
        [
          { name: 'key', type: 'int', value: String(key) },
          { name: 'curr', type: 'TreeNode*', value: root.addr },
          { name: 'parent', type: 'TreeNode*', value: 'nullptr' },
        ],
        [{ id: 'f0', fn: 'insertBST', args: `root=${root.addr}, key=${key}`, depth: 0, state: 'active' }]
      );

      while (curr !== null) {
        parent = curr;
        comparisons++;
        const goLeft: boolean = key < curr.val;
        const nextChild: TreeNodeInternal | null = goLeft ? curr.left : curr.right;
        const edgeId = nextChild ? `${curr.id}->${nextChild.id}` : '';
        snap(
          goLeft ? 8 : 9,
          `Compare key (${key}) ${goLeft ? '<' : '>='} curr->val (${curr.val}); move to ${goLeft ? 'left' : 'right'} child.`,
          { [curr.id]: 'comparing', ...(nextChild ? { [nextChild.id]: 'pointer' } : {}) },
          edgeId ? { [edgeId]: 'active' } : {},
          { curr: nextChild?.id ?? null, parent: parent.id },
          [
            { name: 'key', type: 'int', value: String(key) },
            { name: 'curr', type: 'TreeNode*', value: curr.addr },
            { name: 'parent', type: 'TreeNode*', value: parent.addr },
          ],
          [{ id: 'f0', fn: 'insertBST', args: `key=${key}`, depth: 0, state: 'active' }]
        );
        curr = nextChild;
      }

      if (parent) {
        if (key < parent.val) parent.left = newNode;
        else parent.right = newNode;
        swaps++;
        snap(
          key < parent.val ? 11 : 12,
          `Attach new TreeNode(${key}) as ${key < parent.val ? 'left' : 'right'} child of ${parent.val}.`,
          { [parent.id]: 'visited', [newNode.id]: 'visited' },
          { [`${parent.id}->${newNode.id}`]: 'visited' },
          { root: root.id, inserted: newNode.id },
          [
            { name: 'key', type: 'int', value: String(key) },
            { name: 'parent', type: 'TreeNode*', value: parent.addr },
            { name: 'node', type: 'TreeNode*', value: newNode.addr },
          ],
          [{ id: 'f0', fn: 'insertBST', args: `key=${key}`, depth: 0, state: 'returned', returnVal: root.addr }]
        );
      }
    }
    return { cppCode: BST_ITERATIVE_CPP, frames };
  }

  // Recursive BST insertion
  for (const key of values) {
    const stack: CallStackFrame[] = [];
    const insertRec = (node: TreeNodeInternal | null, depth: number): TreeNodeInternal => {
      const fId = `r-${key}-${depth}`;
      if (stack.length > 0) stack[stack.length - 1].state = 'waiting';
      stack.push({
        id: fId,
        fn: 'insertBSTRec',
        args: `root=${node ? node.val : 'nullptr'}, key=${key}`,
        depth,
        state: 'active',
      });

      comparisons++;
      if (!node) {
        const created: TreeNodeInternal = {
          id: `bst_${idCounter}`,
          val: key,
          addr: hexAddr(idCounter, 0x7ffe9000),
          left: null,
          right: null,
          height: 1,
        };
        idCounter++;
        swaps++;
        if (!root) root = created;
        stack[stack.length - 1].state = 'returned';
        stack[stack.length - 1].returnVal = created.addr;
        snap(
          3,
          `Base case root == nullptr: allocate and return new TreeNode(${key}).`,
          { [created.id]: 'visited' },
          {},
          { newNode: created.id },
          [
            { name: 'key', type: 'int', value: String(key) },
            { name: 'root', type: 'TreeNode*', value: 'nullptr' },
          ],
          stack.map((s) => ({ ...s }))
        );
        stack.pop();
        if (stack.length > 0) stack[stack.length - 1].state = 'active';
        return created;
      }

      if (key < node.val) {
        snap(
          6,
          `key (${key}) < root->val (${node.val}): recurse into root->left.`,
          { [node.id]: 'comparing' },
          node.left ? { [`${node.id}->${node.left.id}`]: 'active' } : {},
          { root: node.id },
          [
            { name: 'key', type: 'int', value: String(key) },
            { name: 'root->val', type: 'int', value: String(node.val) },
          ],
          stack.map((s) => ({ ...s }))
        );
        node.left = insertRec(node.left, depth + 1);
      } else if (key > node.val) {
        snap(
          8,
          `key (${key}) > root->val (${node.val}): recurse into root->right.`,
          { [node.id]: 'comparing' },
          node.right ? { [`${node.id}->${node.right.id}`]: 'active' } : {},
          { root: node.id },
          [
            { name: 'key', type: 'int', value: String(key) },
            { name: 'root->val', type: 'int', value: String(node.val) },
          ],
          stack.map((s) => ({ ...s }))
        );
        node.right = insertRec(node.right, depth + 1);
      }

      stack[stack.length - 1].state = 'returned';
      stack[stack.length - 1].returnVal = node.addr;
      snap(
        10,
        `Return updated subtree root (${node.val}) up the call stack.`,
        { [node.id]: 'visited' },
        {},
        { root: node.id },
        [{ name: 'root->val', type: 'int', value: String(node.val) }],
        stack.map((s) => ({ ...s }))
      );
      stack.pop();
      if (stack.length > 0) stack[stack.length - 1].state = 'active';
      return node;
    };

    root = insertRec(root, 0);
  }

  return { cppCode: BST_RECURSIVE_CPP, frames };
}

const AVL_CPP = `AVLNode* rotateRight(AVLNode* y) {
    AVLNode* x = y->left;
    AVLNode* T2 = x->right;
    x->right = y;
    y->left = T2;
    updateHeight(y); updateHeight(x);
    return x;
}

AVLNode* insertAVL(AVLNode* node, int key) {
    if (!node) return new AVLNode(key);
    if (key < node->key) node->left = insertAVL(node->left, key);
    else node->right = insertAVL(node->right, key);
    updateHeight(node);
    int bf = balanceFactor(node);
    if (bf > 1 && key < node->left->key) return rotateRight(node);
    if (bf < -1 && key > node->right->key) return rotateLeft(node);
    if (bf > 1 && key > node->left->key) {
        node->left = rotateLeft(node->left);
        return rotateRight(node);
    }
    if (bf < -1 && key < node->right->key) {
        node->right = rotateRight(node->right);
        return rotateLeft(node);
    }
    return node;
}`;

export function generateAVLRotations(rawInput: string): GeneratedRun {
  // Default input intentionally triggers LL, RR, LR, RL rotations
  const values = parseNumberList(rawInput, [30, 20, 10, 40, 50, 25, 22], 3, 9);
  const frames: ExecutionFrame[] = [];
  let root: TreeNodeInternal | null = null;
  let comparisons = 0;
  let swaps = 0;
  let idCounter = 0;

  const h = (n: TreeNodeInternal | null): number => (n ? n.height : 0);
  const updateH = (n: TreeNodeInternal) => {
    n.height = 1 + Math.max(h(n.left), h(n.right));
  };

  const snap = (
    line: number,
    explanation: string,
    states: Record<string, NodeVisualState> = {},
    edgeStates: Record<string, 'idle' | 'comparing' | 'active' | 'visited'> = {},
    vars: { name: string; type: string; value: string }[] = []
  ) => {
    const { nodes, edges } = layoutBinaryTree(root, states, edgeStates, true);
    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges,
      pointers: { root: root?.id ?? null },
      variables: vars,
      callStack: [{ id: 'f0', fn: 'insertAVL', args: `root=${root?.val ?? 'null'}`, depth: 0, state: 'active' }],
      comparisons,
      swaps,
    });
  };

  const rotateRight = (y: TreeNodeInternal): TreeNodeInternal => {
    const x = y.left!;
    const t2 = x.right;
    x.right = y;
    y.left = t2;
    updateH(y);
    updateH(x);
    swaps++;
    return x;
  };

  const rotateLeft = (x: TreeNodeInternal): TreeNodeInternal => {
    const y = x.right!;
    const t2 = y.left;
    y.left = x;
    x.right = t2;
    updateH(x);
    updateH(y);
    swaps++;
    return y;
  };

  const insert = (node: TreeNodeInternal | null, key: number, isRootCall = false): TreeNodeInternal => {
    comparisons++;
    if (!node) {
      const created: TreeNodeInternal = {
        id: `avl_${idCounter}`,
        val: key,
        addr: hexAddr(idCounter, 0x7ffea100),
        left: null,
        right: null,
        height: 1,
      };
      idCounter++;
      if (isRootCall && !root) root = created;
      return created;
    }

    if (key < node.val) node.left = insert(node.left, key);
    else if (key > node.val) node.right = insert(node.right, key);
    else return node;

    updateH(node);
    const bf = h(node.left) - h(node.right);

    if (bf > 1 && node.left && key < node.left.val) {
      snap(
        16,
        `LL imbalance detected at node ${node.val} (bf = +${bf}). Triggering rotateRight(${node.val}).`,
        { [node.id]: 'swap', [node.left.id]: 'pointer' },
        { [`${node.id}->${node.left.id}`]: 'active' },
        [
          { name: 'key', type: 'int', value: String(key) },
          { name: 'bf', type: 'int', value: `+${bf}` },
          { name: 'case', type: 'const char*', value: 'LL Rotation' },
        ]
      );
      const rotated = rotateRight(node);
      if (node === root) root = rotated;
      snap(
        7,
        `Right rotation complete: ${rotated.val} is now subtree root.`,
        { [rotated.id]: 'visited', ...(rotated.right ? { [rotated.right.id]: 'visited' } : {}) },
        {},
        [{ name: 'newRoot', type: 'AVLNode*', value: `${rotated.val} (${rotated.addr})` }]
      );
      return rotated;
    }

    if (bf < -1 && node.right && key > node.right.val) {
      snap(
        17,
        `RR imbalance detected at node ${node.val} (bf = ${bf}). Triggering rotateLeft(${node.val}).`,
        { [node.id]: 'swap', [node.right.id]: 'pointer' },
        { [`${node.id}->${node.right.id}`]: 'active' },
        [
          { name: 'key', type: 'int', value: String(key) },
          { name: 'bf', type: 'int', value: String(bf) },
          { name: 'case', type: 'const char*', value: 'RR Rotation' },
        ]
      );
      const rotated = rotateLeft(node);
      if (node === root) root = rotated;
      snap(
        7,
        `Left rotation complete: ${rotated.val} is now subtree root.`,
        { [rotated.id]: 'visited', ...(rotated.left ? { [rotated.left.id]: 'visited' } : {}) },
        {},
        [{ name: 'newRoot', type: 'AVLNode*', value: `${rotated.val} (${rotated.addr})` }]
      );
      return rotated;
    }

    if (bf > 1 && node.left && key > node.left.val) {
      snap(
        19,
        `LR imbalance at ${node.val} (bf = +${bf}). Step 1: rotateLeft(${node.left.val}).`,
        { [node.id]: 'swap', [node.left.id]: 'comparing' },
        { [`${node.id}->${node.left.id}`]: 'active' },
        [
          { name: 'bf', type: 'int', value: `+${bf}` },
          { name: 'case', type: 'const char*', value: 'LR Double Rotation' },
        ]
      );
      node.left = rotateLeft(node.left);
      snap(
        20,
        `LR Step 2: rotateRight(${node.val}) to restore AVL balance.`,
        { [node.id]: 'swap', [node.left.id]: 'pointer' },
        {},
        [{ name: 'case', type: 'const char*', value: 'LR -> Right Rotate' }]
      );
      const rotated = rotateRight(node);
      if (node === root) root = rotated;
      snap(
        20,
        `LR double rotation complete; ${rotated.val} balanced at subtree root.`,
        { [rotated.id]: 'visited' },
        {},
        [{ name: 'newRoot', type: 'AVLNode*', value: String(rotated.val) }]
      );
      return rotated;
    }

    if (bf < -1 && node.right && key < node.right.val) {
      snap(
        23,
        `RL imbalance at ${node.val} (bf = ${bf}). Step 1: rotateRight(${node.right.val}).`,
        { [node.id]: 'swap', [node.right.id]: 'comparing' },
        { [`${node.id}->${node.right.id}`]: 'active' },
        [
          { name: 'bf', type: 'int', value: String(bf) },
          { name: 'case', type: 'const char*', value: 'RL Double Rotation' },
        ]
      );
      node.right = rotateRight(node.right);
      snap(
        24,
        `RL Step 2: rotateLeft(${node.val}) to restore AVL balance.`,
        { [node.id]: 'swap', [node.right.id]: 'pointer' },
        {},
        [{ name: 'case', type: 'const char*', value: 'RL -> Left Rotate' }]
      );
      const rotated = rotateLeft(node);
      if (node === root) root = rotated;
      snap(
        24,
        `RL double rotation complete; ${rotated.val} balanced at subtree root.`,
        { [rotated.id]: 'visited' },
        {},
        [{ name: 'newRoot', type: 'AVLNode*', value: String(rotated.val) }]
      );
      return rotated;
    }

    return node;
  };

  for (const key of values) {
    root = insert(root, key, true);
    snap(
      14,
      `Inserted ${key}; subtree heights and balance factors verified (|bf| <= 1).`,
      {},
      {},
      [
        { name: 'inserted', type: 'int', value: String(key) },
        { name: 'root->height', type: 'int', value: String(root?.height ?? 0) },
      ]
    );
  }

  return { cppCode: AVL_CPP, frames };
}

const MAX_HEAP_CPP = `void heapifyDown(vector<int>& h, int n, int i) {
    int largest = i;
    int left = 2 * i + 1;
    int right = 2 * i + 2;
    if (left < n && h[left] > h[largest]) largest = left;
    if (right < n && h[right] > h[largest]) largest = right;
    if (largest != i) {
        swap(h[i], h[largest]);
        heapifyDown(h, n, largest);
    }
}

void buildMaxHeap(vector<int>& h) {
    for (int i = h.size() / 2 - 1; i >= 0; i--)
        heapifyDown(h, h.size(), i);
}`;

export function generateMaxHeap(rawInput: string): GeneratedRun {
  const arr = parseNumberList(rawInput, [18, 42, 23, 85, 64, 91, 37], 3, 9);
  const n = arr.length;
  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  const snap = (
    line: number,
    explanation: string,
    states: Record<number, NodeVisualState>,
    vars: { name: string; type: string; value: string }[],
    stack: CallStackFrame[]
  ) => {
    const nodes: NodeDatum[] = [];
    const edges: EdgeDatum[] = [];

    // Compute clean complete-binary-tree coordinates
    for (let i = 0; i < n; i++) {
      const level = Math.floor(Math.log2(i + 1));
      const levelStart = Math.pow(2, level) - 1;
      const posInLevel = i - levelStart;
      const totalInLevel = Math.pow(2, level);
      const spread = 8.4 / totalInLevel;
      const x = (posInLevel - (totalInLevel - 1) / 2) * spread;
      const y = 2.4 - level * 1.75;

      nodes.push({
        id: `hp_${i}`,
        label: String(arr[i]),
        value: arr[i],
        subLabel: `idx [${i}]`,
        address: hexAddr(i, 0x7ffeb400),
        position: [x, y, 0],
        state: states[i] ?? 'idle',
        index: i,
      });

      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n) {
        edges.push({
          id: `hp_${i}->hp_${left}`,
          source: `hp_${i}`,
          target: `hp_${left}`,
          directed: true,
          state: states[left] === 'swap' || states[i] === 'swap' ? 'active' : 'idle',
        });
      }
      if (right < n) {
        edges.push({
          id: `hp_${i}->hp_${right}`,
          source: `hp_${i}`,
          target: `hp_${right}`,
          directed: true,
          state: states[right] === 'swap' || states[i] === 'swap' ? 'active' : 'idle',
        });
      }
    }

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges,
      pointers: {},
      variables: vars,
      callStack: stack,
      comparisons,
      swaps,
      arrayStrip: arr.map((v, idx) => ({
        index: idx,
        value: v,
        state: states[idx] ?? 'idle',
      })),
    });
  };

  snap(
    13,
    `Begin Floyd's O(n) buildMaxHeap on array [${arr.join(', ')}].`,
    {},
    [{ name: 'n', type: 'int', value: String(n) }],
    [{ id: 'f0', fn: 'buildMaxHeap', args: `n=${n}`, depth: 0, state: 'active' }]
  );

  const heapifyDown = (i: number, depth: number) => {
    let largest = i;
    const left = 2 * i + 1;
    const right = 2 * i + 2;

    const stackFrame: CallStackFrame = {
      id: `hf-${i}-${depth}`,
      fn: 'heapifyDown',
      args: `i=${i} (val=${arr[i]})`,
      depth,
      state: 'active',
    };

    snap(
      2,
      `heapifyDown(i=${i}): assume largest = ${i} (h[${i}] = ${arr[i]}).`,
      { [i]: 'pointer' },
      [
        { name: 'i', type: 'int', value: String(i) },
        { name: 'largest', type: 'int', value: String(largest) },
        { name: 'left', type: 'int', value: String(left) },
        { name: 'right', type: 'int', value: String(right) },
      ],
      [stackFrame]
    );

    if (left < n) {
      comparisons++;
      const beats = arr[left] > arr[largest];
      if (beats) largest = left;
      snap(
        5,
        `Compare left child h[${left}]=${arr[left]} vs h[${beats ? i : largest}]=${arr[beats ? i : largest]}.`,
        { [i]: 'pointer', [left]: 'comparing', ...(beats ? { [left]: 'pointer' } : {}) },
        [
          { name: 'i', type: 'int', value: String(i) },
          { name: 'largest', type: 'int', value: String(largest) },
        ],
        [stackFrame]
      );
    }

    if (right < n) {
      comparisons++;
      const prevLargest = largest;
      const beats = arr[right] > arr[largest];
      if (beats) largest = right;
      snap(
        6,
        `Compare right child h[${right}]=${arr[right]} vs h[${prevLargest}]=${arr[prevLargest]}.`,
        { [i]: 'pointer', [right]: 'comparing', ...(beats ? { [right]: 'pointer' } : {}) },
        [
          { name: 'i', type: 'int', value: String(i) },
          { name: 'largest', type: 'int', value: String(largest) },
        ],
        [stackFrame]
      );
    }

    if (largest !== i) {
      snap(
        8,
        `Swap h[${i}] (${arr[i]}) with larger child h[${largest}] (${arr[largest]}).`,
        { [i]: 'swap', [largest]: 'swap' },
        [
          { name: 'i', type: 'int', value: String(i) },
          { name: 'largest', type: 'int', value: String(largest) },
        ],
        [stackFrame]
      );
      [arr[i], arr[largest]] = [arr[largest], arr[i]];
      swaps++;
      snap(
        9,
        `Swapped! Recurse heapifyDown on subtree index ${largest}.`,
        { [i]: 'visited', [largest]: 'pointer' },
        [{ name: 'largest', type: 'int', value: String(largest) }],
        [stackFrame]
      );
      heapifyDown(largest, depth + 1);
    }
  };

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    heapifyDown(i, 0);
  }

  const allVisited: Record<number, NodeVisualState> = {};
  for (let i = 0; i < n; i++) allVisited[i] = 'visited';
  snap(
    15,
    `Max-Heap property satisfied across all ${n} nodes (root max = ${arr[0]}).`,
    allVisited,
    [{ name: 'max', type: 'int', value: String(arr[0]) }],
    [{ id: 'done', fn: 'buildMaxHeap', args: `n=${n}`, depth: 0, state: 'returned', returnVal: 'void' }]
  );

  return { cppCode: MAX_HEAP_CPP, frames };
}
