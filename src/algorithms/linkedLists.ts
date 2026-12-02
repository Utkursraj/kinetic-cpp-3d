import {
  EdgeDatum,
  ExecutionFrame,
  GeneratedRun,
  ImplementationMode,
  NodeDatum,
  NodeVisualState,
  hexAddr,
} from './types';

export function parseNumberList(input: string, fallback: number[], minLen = 3, maxLen = 9): number[] {
  const parsed = input
    .split(/[\s,]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  if (parsed.length < minLen) return fallback;
  return parsed.slice(0, maxLen).map((n) => Math.round(n));
}

const SINGLY_ITERATIVE_CPP = `struct Node {
    int val;
    Node* next;
    Node(int v) : val(v), next(nullptr) {}
};

Node* reverseList(Node* head) {
    Node* prev = nullptr;
    Node* curr = head;
    while (curr != nullptr) {
        Node* nextTemp = curr->next;
        curr->next = prev;
        prev = curr;
        curr = nextTemp;
    }
    return prev;
}`;

const SINGLY_RECURSIVE_CPP = `struct Node {
    int val;
    Node* next;
    Node(int v) : val(v), next(nullptr) {}
};

Node* reverseListRec(Node* head) {
    if (head == nullptr || head->next == nullptr) {
        return head;
    }
    Node* newHead = reverseListRec(head->next);
    head->next->next = head;
    head->next = nullptr;
    return newHead;
}`;

export function generateSinglyReverse(rawInput: string, mode: ImplementationMode): GeneratedRun {
  const values = parseNumberList(rawInput, [14, 27, 42, 65, 88], 2, 8);
  const n = values.length;
  const spacing = 2.6;
  const startX = -((n - 1) * spacing) / 2;

  const baseNodes = values.map((v, i) => ({
    id: `n${i}`,
    val: v,
    addr: hexAddr(i, 0x7ffe4100),
    origIdx: i,
  }));

  // Initial next links: i -> i+1
  const nextMap: Record<string, string | null> = {};
  for (let i = 0; i < n; i++) {
    nextMap[`n${i}`] = i < n - 1 ? `n${i + 1}` : null;
  }

  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  const buildNodes = (
    states: Record<string, NodeVisualState>,
    reversedOrder = false
  ): NodeDatum[] => {
    return baseNodes.map((bn, idx) => {
      const targetSlot = reversedOrder ? n - 1 - idx : idx;
      const x = startX + targetSlot * spacing;
      const nextId = nextMap[bn.id];
      const nextAddr = nextId ? baseNodes.find((b) => b.id === nextId)?.addr ?? null : null;
      return {
        id: bn.id,
        label: String(bn.val),
        value: bn.val,
        subLabel: bn.addr,
        address: bn.addr,
        position: [x, 0, 0],
        state: states[bn.id] ?? 'idle',
        index: idx,
        pointers: [{ label: 'next', targetAddress: nextAddr }],
        neighbors: nextId ? [{ id: nextId, label: 'next' }] : [],
      };
    });
  };

  const buildEdges = (
    edgeStates: Record<string, 'idle' | 'comparing' | 'active' | 'visited'>
  ): EdgeDatum[] => {
    const list: EdgeDatum[] = [];
    for (let i = 0; i < n; i++) {
      const src = `n${i}`;
      const dst = nextMap[src];
      if (dst) {
        const eid = `${src}->${dst}`;
        list.push({
          id: eid,
          source: src,
          target: dst,
          directed: true,
          label: 'next',
          state: edgeStates[eid] ?? 'idle',
        });
      }
    }
    return list;
  };

  if (mode === 'iterative') {
    let prev: string | null = null;
    let curr: string | null = 'n0';
    let nextTemp: string | null = null;
    const reversedSet = new Set<string>();

    const addrOf = (id: string | null) =>
      id ? baseNodes.find((b) => b.id === id)?.addr ?? 'nullptr' : 'nullptr';

    const pushFrame = (
      line: number,
      explanation: string,
      edgeStates: Record<string, 'idle' | 'comparing' | 'active' | 'visited'> = {},
      reversedOrder = false
    ) => {
      const states: Record<string, NodeVisualState> = {};
      for (const b of baseNodes) {
        if (reversedSet.has(b.id)) states[b.id] = 'visited';
        else states[b.id] = 'idle';
      }
      if (prev && !reversedSet.has(prev)) states[prev] = 'visited';
      if (nextTemp) states[nextTemp] = 'comparing';
      if (curr) states[curr] = 'pointer';

      frames.push({
        stepIndex: frames.length,
        lineHighlight: line,
        explanation,
        nodes: buildNodes(states, reversedOrder),
        edges: buildEdges(edgeStates),
        pointers: {
          head: 'n0',
          prev,
          curr,
          nextTemp,
        },
        variables: [
          { name: 'prev', type: 'Node*', value: addrOf(prev) },
          { name: 'curr', type: 'Node*', value: addrOf(curr) },
          { name: 'nextTemp', type: 'Node*', value: addrOf(nextTemp) },
        ],
        callStack: [{ id: 'f0', fn: 'reverseList', args: `head=${addrOf('n0')}`, depth: 0, state: 'active' }],
        comparisons,
        swaps,
      });
    };

    pushFrame(8, 'Initialize prev = nullptr; reversed list starts empty.');
    pushFrame(9, `Set curr = head (${addrOf('n0')}) to begin linear traversal.`);

    while (curr !== null) {
      comparisons++;
      pushFrame(10, `Check loop condition: curr (${addrOf(curr)}) != nullptr.`);

      nextTemp = nextMap[curr];
      pushFrame(
        11,
        `Save next node reference: nextTemp = curr->next (${addrOf(nextTemp)}).`,
        nextTemp ? { [`${curr}->${nextTemp}`]: 'comparing' } : {}
      );

      nextMap[curr] = prev;
      swaps++;
      const newEdgeKey = prev ? `${curr}->${prev}` : '';
      pushFrame(
        12,
        `Reverse pointer in place: curr->next = prev (${addrOf(prev)}).`,
        newEdgeKey ? { [newEdgeKey]: 'active' } : {}
      );

      reversedSet.add(curr);
      prev = curr;
      pushFrame(13, `Advance prev to ${addrOf(prev)}.`);

      curr = nextTemp;
      pushFrame(14, `Advance curr to nextTemp (${addrOf(curr)}).`);
    }

    comparisons++;
    nextTemp = null;
    pushFrame(10, 'Loop terminates because curr == nullptr.');
    pushFrame(
      16,
      `Return prev (${addrOf(prev)}) as the new head of the reversed list.`,
      Object.fromEntries(
        Object.entries(nextMap)
          .filter(([, dst]) => dst !== null)
          .map(([src, dst]) => [`${src}->${dst}`, 'visited' as const])
      ),
      true
    );

    return { cppCode: SINGLY_ITERATIVE_CPP, frames };
  }

  // Recursive Mode
  const callStack: { id: string; fn: string; args: string; depth: number; state: 'active' | 'waiting' | 'returned'; returnVal?: string }[] = [];
  const reversedSet = new Set<string>();
  const addrOf = (id: string | null) =>
    id ? baseNodes.find((b) => b.id === id)?.addr ?? 'nullptr' : 'nullptr';

  const snap = (
    line: number,
    explanation: string,
    headId: string | null,
    newHeadId: string | null,
    edgeStates: Record<string, 'idle' | 'comparing' | 'active' | 'visited'> = {},
    reversedOrder = false
  ) => {
    const states: Record<string, NodeVisualState> = {};
    for (const b of baseNodes) {
      states[b.id] = reversedSet.has(b.id) ? 'visited' : 'idle';
    }
    if (newHeadId) states[newHeadId] = 'visited';
    if (headId) states[headId] = 'pointer';

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes: buildNodes(states, reversedOrder),
      edges: buildEdges(edgeStates),
      pointers: {
        head: headId,
        newHead: newHeadId,
      },
      variables: [
        { name: 'head', type: 'Node*', value: addrOf(headId) },
        { name: 'newHead', type: 'Node*', value: addrOf(newHeadId) },
      ],
      callStack: callStack.map((c) => ({ ...c })),
      comparisons,
      swaps,
    });
  };

  function recurse(idx: number): string {
    const headId = `n${idx}`;
    const frameId = `rec-${idx}`;
    if (callStack.length > 0) {
      callStack[callStack.length - 1].state = 'waiting';
    }
    callStack.push({
      id: frameId,
      fn: 'reverseListRec',
      args: `head=${addrOf(headId)}`,
      depth: idx,
      state: 'active',
    });

    comparisons++;
    snap(8, `Enter reverseListRec(${addrOf(headId)}): check base case head == nullptr || head->next == nullptr.`, headId, null);

    if (idx === n - 1) {
      reversedSet.add(headId);
      callStack[callStack.length - 1].state = 'returned';
      callStack[callStack.length - 1].returnVal = addrOf(headId);
      snap(9, `Base case reached at tail ${addrOf(headId)}; return ${addrOf(headId)} as newHead.`, headId, headId);
      callStack.pop();
      if (callStack.length > 0) callStack[callStack.length - 1].state = 'active';
      return headId;
    }

    const nextId = `n${idx + 1}`;
    snap(11, `Recurse on head->next (${addrOf(nextId)}) and await newHead.`, headId, null, {
      [`${headId}->${nextId}`]: 'comparing',
    });

    const newHead = recurse(idx + 1);

    snap(11, `Resumed stack frame for ${addrOf(headId)} with newHead = ${addrOf(newHead)}.`, headId, newHead);

    nextMap[nextId] = headId;
    swaps++;
    snap(
      12,
      `Set head->next->next = head: ${addrOf(nextId)}->next now points back to ${addrOf(headId)}.`,
      headId,
      newHead,
      { [`${nextId}->${headId}`]: 'active' }
    );

    nextMap[headId] = null;
    reversedSet.add(headId);
    swaps++;
    snap(13, `Break old forward link: head->next = nullptr on ${addrOf(headId)}.`, headId, newHead);

    callStack[callStack.length - 1].state = 'returned';
    callStack[callStack.length - 1].returnVal = addrOf(newHead);
    snap(
      14,
      `Return newHead (${addrOf(newHead)}) to caller.`,
      headId,
      newHead,
      idx === 0
        ? Object.fromEntries(
            Object.entries(nextMap)
              .filter(([, dst]) => dst !== null)
              .map(([src, dst]) => [`${src}->${dst}`, 'visited' as const])
          )
        : {},
      idx === 0
    );

    callStack.pop();
    if (callStack.length > 0) callStack[callStack.length - 1].state = 'active';
    return newHead;
  }

  recurse(0);
  return { cppCode: SINGLY_RECURSIVE_CPP, frames };
}

const DOUBLY_CPP = `struct DNode {
    int val;
    DNode* prev;
    DNode* next;
};

void insertAfter(DNode* target, int value) {
    DNode* node = new DNode{value, target, target->next};
    if (target->next != nullptr) {
        target->next->prev = node;
    }
    target->next = node;
}`;

export function generateDoublyLinked(rawInput: string): GeneratedRun {
  const values = parseNumberList(rawInput, [10, 25, 40, 55], 3, 7);
  const insertVal = 33;
  const targetIdx = Math.min(1, values.length - 1);

  interface DItem {
    id: string;
    val: number;
    addr: string;
    prev: string | null;
    next: string | null;
    isNew?: boolean;
  }

  const items: DItem[] = values.map((v, i) => ({
    id: `d${i}`,
    val: v,
    addr: hexAddr(i, 0x7ffe8200),
    prev: i > 0 ? `d${i - 1}` : null,
    next: i < values.length - 1 ? `d${i + 1}` : null,
  }));

  const newItem: DItem = {
    id: 'd_new',
    val: insertVal,
    addr: hexAddr(values.length + 2, 0x7ffe8200),
    prev: null,
    next: null,
    isNew: true,
  };

  const frames: ExecutionFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  const getOrder = (includeNew: boolean, insertedInLine: boolean): DItem[] => {
    if (!includeNew || !insertedInLine) return items;
    const out: DItem[] = [];
    items.forEach((it, idx) => {
      out.push(it);
      if (idx === targetIdx) out.push(newItem);
    });
    return out;
  };

  const buildSnapshot = (
    line: number,
    explanation: string,
    opts: {
      includeNew?: boolean;
      insertedInLine?: boolean;
      states?: Record<string, NodeVisualState>;
      edgeStates?: Record<string, 'idle' | 'comparing' | 'active' | 'visited'>;
      pointers?: Record<string, string | null>;
    } = {}
  ) => {
    const list = getOrder(!!opts.includeNew, !!opts.insertedInLine);
    const spacing = 2.75;
    const startX = -((list.length - 1) * spacing) / 2;

    const posMap = new Map<string, [number, number, number]>();
    list.forEach((item, idx) => {
      posMap.set(item.id, [startX + idx * spacing, 0, 0]);
    });
    if (opts.includeNew && !opts.insertedInLine) {
      const targetPos = posMap.get(`d${targetIdx}`) ?? [0, 0, 0];
      posMap.set('d_new', [targetPos[0] + spacing * 0.5, 2.0, 0.4]);
    }

    const allItems = opts.includeNew && !opts.insertedInLine ? [...list, newItem] : list;
    const addrOf = (id: string | null) =>
      id ? allItems.find((x) => x.id === id)?.addr ?? 'nullptr' : 'nullptr';

    const nodes: NodeDatum[] = allItems.map((it, idx) => ({
      id: it.id,
      label: String(it.val),
      value: it.val,
      subLabel: it.addr,
      address: it.addr,
      position: posMap.get(it.id) ?? [0, 0, 0],
      state: opts.states?.[it.id] ?? 'idle',
      index: idx,
      pointers: [
        { label: 'prev', targetAddress: it.prev ? addrOf(it.prev) : null },
        { label: 'next', targetAddress: it.next ? addrOf(it.next) : null },
      ],
    }));

    const edges: EdgeDatum[] = [];
    for (const it of allItems) {
      if (it.next) {
        const eid = `${it.id}->${it.next}:next`;
        edges.push({
          id: eid,
          source: it.id,
          target: it.next,
          directed: true,
          label: 'next',
          curveOffset: 0.28,
          state: opts.edgeStates?.[eid] ?? 'idle',
        });
      }
      if (it.prev) {
        const eid = `${it.id}->${it.prev}:prev`;
        edges.push({
          id: eid,
          source: it.id,
          target: it.prev,
          directed: true,
          label: 'prev',
          curveOffset: -0.28,
          state: opts.edgeStates?.[eid] ?? 'idle',
        });
      }
    }

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges,
      pointers: opts.pointers ?? { head: 'd0', target: `d${targetIdx}` },
      variables: [
        { name: 'target', type: 'DNode*', value: addrOf(`d${targetIdx}`) },
        { name: 'node', type: 'DNode*', value: opts.includeNew ? newItem.addr : 'unallocated' },
        { name: 'value', type: 'int', value: String(insertVal) },
      ],
      callStack: [{ id: 'f0', fn: 'insertAfter', args: `target=${addrOf(`d${targetIdx}`)}, ${insertVal}`, depth: 0, state: 'active' }],
      comparisons,
      swaps,
    });
  };

  const target = items[targetIdx];
  const afterTargetId = target.next;

  buildSnapshot(7, `Begin insertAfter(target=${target.addr}, value=${insertVal}).`, {
    states: { [target.id]: 'pointer' },
  });

  newItem.prev = target.id;
  newItem.next = afterTargetId;
  swaps += 2;
  buildSnapshot(8, `Allocate heap DNode ${newItem.addr} with prev = target and next = target->next.`, {
    includeNew: true,
    states: { [target.id]: 'pointer', [newItem.id]: 'comparing' },
    edgeStates: {
      [`${newItem.id}->${target.id}:prev`]: 'active',
      ...(afterTargetId ? { [`${newItem.id}->${afterTargetId}:next`]: 'active' } : {}),
    },
    pointers: { head: 'd0', target: target.id, node: newItem.id },
  });

  comparisons++;
  buildSnapshot(9, `Check if target->next (${afterTargetId ? items[targetIdx + 1].addr : 'nullptr'}) != nullptr.`, {
    includeNew: true,
    states: {
      [target.id]: 'pointer',
      [newItem.id]: 'comparing',
      ...(afterTargetId ? { [afterTargetId]: 'comparing' } : {}),
    },
    pointers: { head: 'd0', target: target.id, node: newItem.id },
  });

  if (afterTargetId) {
    items[targetIdx + 1].prev = newItem.id;
    swaps++;
    buildSnapshot(10, `Relink successor's backward pointer: target->next->prev = node (${newItem.addr}).`, {
      includeNew: true,
      states: { [target.id]: 'pointer', [newItem.id]: 'comparing', [afterTargetId]: 'visited' },
      edgeStates: { [`${afterTargetId}->${newItem.id}:prev`]: 'active' },
      pointers: { head: 'd0', target: target.id, node: newItem.id },
    });
  }

  target.next = newItem.id;
  swaps++;
  buildSnapshot(12, `Complete forward splice: target->next = node (${newItem.addr}).`, {
    includeNew: true,
    insertedInLine: true,
    states: { [target.id]: 'visited', [newItem.id]: 'visited', ...(afterTargetId ? { [afterTargetId]: 'visited' } : {}) },
    edgeStates: {
      [`${target.id}->${newItem.id}:next`]: 'visited',
      [`${newItem.id}->${target.id}:prev`]: 'visited',
      ...(afterTargetId
        ? {
            [`${newItem.id}->${afterTargetId}:next`]: 'visited',
            [`${afterTargetId}->${newItem.id}:prev`]: 'visited',
          }
        : {}),
    },
    pointers: { head: 'd0', target: target.id, node: newItem.id },
  });

  return { cppCode: DOUBLY_CPP, frames };
}
