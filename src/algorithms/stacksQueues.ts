import { parseNumberList } from './linkedLists';
import { ExecutionFrame, GeneratedRun, NodeDatum, NodeVisualState, hexAddr } from './types';

const STACK_CPP = `template <typename T>
class ArrayStack {
    vector<T> data;
public:
    void push(T val) {
        data.push_back(val);
    }
    T pop() {
        T topVal = data.back();
        data.pop_back();
        return topVal;
    }
};`;

export function generateStackTower(rawInput: string): GeneratedRun {
  const values = parseNumberList(rawInput, [12, 34, 56, 78], 2, 7);
  const frames: ExecutionFrame[] = [];
  const stack: { id: string; val: number; addr: string }[] = [];
  let comparisons = 0;
  let swaps = 0;

  const pushSnapshot = (
    line: number,
    explanation: string,
    highlightTop: NodeVisualState = 'pointer',
    poppingNode?: { id: string; val: number; addr: string; idx: number }
  ) => {
    const nodes: NodeDatum[] = stack.map((item, idx) => ({
      id: item.id,
      label: String(item.val),
      value: item.val,
      subLabel: `idx ${idx} · ${item.addr}`,
      address: item.addr,
      position: [0, idx * 1.15 - 1.8, 0],
      state: idx === stack.length - 1 ? highlightTop : 'visited',
      index: idx,
    }));

    if (poppingNode) {
      nodes.push({
        id: poppingNode.id,
        label: String(poppingNode.val),
        value: poppingNode.val,
        subLabel: `popped · ${poppingNode.addr}`,
        address: poppingNode.addr,
        position: [2.4, poppingNode.idx * 1.15 - 1.0, 0],
        state: 'swap',
        index: poppingNode.idx,
      });
    }

    const topItem = stack[stack.length - 1];
    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges: [],
      pointers: {
        top: topItem ? topItem.id : null,
      },
      variables: [
        { name: 'data.size()', type: 'size_t', value: String(stack.length) },
        { name: 'top', type: 'int', value: topItem ? String(topItem.val) : 'empty' },
      ],
      callStack: [{ id: 'f0', fn: 'ArrayStack<int>', args: `size=${stack.length}`, depth: 0, state: 'active' }],
      comparisons,
      swaps,
      queueOrStackView: {
        label: 'std::stack (bottom -> top)',
        items: stack.map((s) => String(s.val)),
      },
    });
  };

  pushSnapshot(3, 'Initialized empty std::vector<int> backing the LIFO stack.');

  values.forEach((v, i) => {
    const item = { id: `stk_${i}`, val: v, addr: hexAddr(i, 0x7ffe2000) };
    stack.push(item);
    swaps++;
    pushSnapshot(6, `push(${v}): append ${v} onto top of stack at index ${stack.length - 1}.`, 'pointer');
  });

  // Pop top two items to showcase LIFO unwind
  const pops = Math.min(2, stack.length);
  for (let p = 0; p < pops; p++) {
    const topItem = stack[stack.length - 1];
    comparisons++;
    pushSnapshot(9, `pop(): read data.back() = ${topItem.val} before removal.`, 'comparing');
    const removed = stack.pop()!;
    swaps++;
    pushSnapshot(10, `data.pop_back(): remove ${removed.val} and shift top pointer down.`, 'pointer', {
      ...removed,
      idx: stack.length,
    });
    pushSnapshot(11, `Return popped value ${removed.val} to caller.`, 'visited');
  }

  return { cppCode: STACK_CPP, frames };
}

const CIRCULAR_QUEUE_CPP = `class CircularQueue {
    vector<int> buf;
    int front = 0, rear = -1, size = 0, cap;
public:
    bool enqueue(int val) {
        if (size == cap) return false;
        rear = (rear + 1) % cap;
        buf[rear] = val;
        size++;
        return true;
    }
    int dequeue() {
        int val = buf[front];
        front = (front + 1) % cap;
        size--;
        return val;
    }
};`;

export function generateCircularQueue(rawInput: string): GeneratedRun {
  const inputVals = parseNumberList(rawInput, [15, 28, 41, 63, 79, 92], 3, 6);
  const cap = 6;
  const buf: (number | null)[] = Array(cap).fill(null);
  let front = 0;
  let rear = -1;
  let size = 0;
  let comparisons = 0;
  let swaps = 0;
  const frames: ExecutionFrame[] = [];

  const radius = 3.2;

  const snap = (line: number, explanation: string, activeSlot: number | null, state: NodeVisualState) => {
    const nodes: NodeDatum[] = [];
    for (let i = 0; i < cap; i++) {
      const angle = (i / cap) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const val = buf[i];
      let slotState: NodeVisualState = val !== null ? 'visited' : 'idle';
      if (i === activeSlot) slotState = state;
      else if (i === front && size > 0 && activeSlot === null) slotState = 'pointer';

      nodes.push({
        id: `slot_${i}`,
        label: val !== null ? String(val) : '∅',
        value: val !== null ? val : 'empty',
        subLabel: `slot[${i}]`,
        address: hexAddr(i, 0x7ffe6000),
        position: [x, 0, z],
        state: slotState,
        index: i,
      });
    }

    frames.push({
      stepIndex: frames.length,
      lineHighlight: line,
      explanation,
      nodes,
      edges: [],
      pointers: {
        front: size > 0 ? `slot_${front}` : 'slot_0',
        rear: rear >= 0 ? `slot_${rear}` : null,
      },
      variables: [
        { name: 'front', type: 'int', value: String(front) },
        { name: 'rear', type: 'int', value: String(rear) },
        { name: 'size', type: 'int', value: `${size} / ${cap}` },
      ],
      callStack: [{ id: 'f0', fn: 'CircularQueue', args: `cap=${cap}`, depth: 0, state: 'active' }],
      comparisons,
      swaps,
      ringMeta: { capacity: cap, front, rear, size },
    });
  };

  snap(3, `Construct ring buffer of capacity ${cap} with front = 0, rear = -1, size = 0.`, null, 'idle');

  // Enqueue first 4 values
  const firstBatch = inputVals.slice(0, Math.min(4, inputVals.length));
  for (const val of firstBatch) {
    comparisons++;
    rear = (rear + 1) % cap;
    snap(7, `Advance rear = (rear + 1) % ${cap} -> index ${rear}.`, rear, 'comparing');
    buf[rear] = val;
    size++;
    swaps++;
    snap(8, `Write buf[${rear}] = ${val}; size is now ${size}.`, rear, 'visited');
  }

  // Dequeue 2 items to create wrap-around space
  for (let d = 0; d < 2 && size > 0; d++) {
    const val = buf[front]!;
    comparisons++;
    snap(13, `dequeue(): read front slot buf[${front}] = ${val}.`, front, 'swap');
    buf[front] = null;
    front = (front + 1) % cap;
    size--;
    swaps++;
    snap(14, `Advance front = (front + 1) % ${cap} -> index ${front}; size = ${size}.`, front, 'pointer');
  }

  // Enqueue remaining values to demonstrate modulo wrap-around!
  const wrapBatch = inputVals.slice(firstBatch.length);
  for (const val of wrapBatch) {
    if (size === cap) break;
    comparisons++;
    rear = (rear + 1) % cap;
    snap(7, `Wrap-around rear = (rear + 1) % ${cap} -> slot[${rear}].`, rear, 'comparing');
    buf[rear] = val;
    size++;
    swaps++;
    snap(8, `Store ${val} at wrapped index buf[${rear}]; size = ${size}.`, rear, 'visited');
  }

  return { cppCode: CIRCULAR_QUEUE_CPP, frames };
}
