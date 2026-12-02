import { ALGORITHMS, generateExecutionRun } from '../algorithms';
import { parseNumberList } from '../algorithms/linkedLists';
import {
  AlgorithmId,
  EdgeDatum,
  ExecutionFrame,
  GeneratedRun,
  ImplementationMode,
  NodeDatum,
  NodeVisualState,
  StackPointerLink,
  TraceDiagnostic,
  hexAddr,
} from '../algorithms/types';

export type BugPresetKind = 'normal' | 'memory-leak' | 'null-deref' | 'infinite-loop';

export function getBugLabSnippet(
  algorithmId: AlgorithmId,
  mode: ImplementationMode,
  preset: BugPresetKind
): string {
  if (preset === 'normal') {
    return generateExecutionRun(algorithmId, ALGORITHMS[algorithmId].defaultInput, mode).cppCode;
  }

  if (algorithmId === 'singly-reverse' || algorithmId === 'doubly-linked') {
    if (preset === 'memory-leak') {
      return `struct Node {
    int val;
    Node* next;
    Node(int v) : val(v), next(nullptr) {}
};

Node* reverseList(Node* head) {
    Node* prev = nullptr;
    Node* curr = head;
    Node* orphan = new Node(99);
    orphan = nullptr; // Leaked heap allocation!
    while (curr != nullptr) {
        curr->next = prev; // Lost rest of list without nextTemp!
        prev = curr;
        curr = nullptr;
    }
    return prev;
}`;
    }
    if (preset === 'null-deref') {
      return `struct Node {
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
    Node* bad = curr->next; // Dereferencing nullptr!
    return prev;
}`;
    }
    if (preset === 'infinite-loop') {
      return `struct Node {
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
        // Forgot curr = nextTemp; -> Infinite loop!
    }
    return prev;
}`;
    }
  }

  // Generic bug presets for non-linked-list algorithms
  const base = generateExecutionRun(algorithmId, ALGORITHMS[algorithmId].defaultInput, mode).cppCode;
  const lines = base.split('\n');
  if (preset === 'memory-leak') {
    lines.splice(1, 0, '    Node* orphan = new Node(99); orphan = nullptr; // Memory leak');
  } else if (preset === 'null-deref') {
    lines.splice(1, 0, '    Node* ptr = nullptr; int x = ptr->val; // Null dereference');
  } else if (preset === 'infinite-loop') {
    lines.splice(1, 0, '    while (true) { /* infinite loop */ }');
  }
  return lines.join('\n');
}

function checkBalancedSyntax(code: string): TraceDiagnostic | null {
  const stack: { ch: string; line: number }[] = [];
  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  const lines = code.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\/\/.*$/, '');
    for (const ch of line) {
      if (ch === '(' || ch === '{' || ch === '[') {
        stack.push({ ch, line: i + 1 });
      } else if (ch === ')' || ch === '}' || ch === ']') {
        const top = stack.pop();
        if (!top || top.ch !== pairs[ch]) {
          return {
            kind: 'syntax',
            line: i + 1,
            message: `Syntax error: unmatched '${ch}' on line ${i + 1}.`,
          };
        }
      }
    }
  }
  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    return {
      kind: 'syntax',
      line: unclosed.line,
      message: `Syntax error: unclosed '${unclosed.ch}' opened on line ${unclosed.line}.`,
    };
  }
  return null;
}

interface HeapNode {
  id: string;
  val: number;
  addr: string;
  next: string | null;
  prev: string | null;
  isUserNew?: boolean;
}

// Deterministic Linked-List C++ Pointer VM
function traceLinkedListCpp(
  code: string,
  rawInput: string,
  fallbackId: 'singly-reverse' | 'doubly-linked'
): GeneratedRun {
  const lines = code.split('\n');
  const values = parseNumberList(
    rawInput,
    fallbackId === 'doubly-linked' ? [10, 25, 40, 55] : [14, 27, 42, 65, 88],
    2,
    8
  );

  // Locate function body (reverseList / insertAfter / first function with '{')
  let fnStartIdx = lines.findIndex((l) =>
    /reverseList|reverseListRec|insertAfter|int\s+main/.test(l)
  );
  if (fnStartIdx < 0) fnStartIdx = 0;

  // Find opening brace of the function
  let openBraceLine = fnStartIdx;
  while (openBraceLine < lines.length && !lines[openBraceLine].includes('{')) {
    openBraceLine++;
  }

  // Extract body lines with 1-based line numbers
  interface StmtLine {
    lineNum: number;
    raw: string;
  }
  const body: StmtLine[] = [];
  let depth = 0;
  let started = false;
  for (let i = fnStartIdx; i < lines.length; i++) {
    const stripped = lines[i].replace(/\/\/.*$/, '').trim();
    for (const ch of stripped) {
      if (ch === '{') {
        depth++;
        started = true;
      } else if (ch === '}') {
        depth--;
      }
    }
    if (started && i > openBraceLine) {
      if (depth <= 0 && stripped === '}') break;
      if (stripped.length > 0) {
        body.push({ lineNum: i + 1, raw: stripped });
      }
    }
  }

  // Fallback to canonical generator if recursive call or complex unrecognized body
  if (body.some((b) => /reverseListRec\s*\(/.test(b.raw)) && !/new\s+Node|nullptr->/.test(code)) {
    const base = generateExecutionRun(fallbackId, rawInput, 'recursive');
    return {
      cppCode: code,
      frames: attachStackPointersToFrames(base.frames),
    };
  }

  // Initialize Heap Nodes
  const heap = new Map<string, HeapNode>();
  const initialOrder: string[] = [];
  values.forEach((v, i) => {
    const id = `n${i}`;
    initialOrder.push(id);
    heap.set(id, {
      id,
      val: v,
      addr: hexAddr(i, 0x7ffe4100),
      next: i < values.length - 1 ? `n${i + 1}` : null,
      prev: fallbackId === 'doubly-linked' && i > 0 ? `n${i - 1}` : null,
    });
  });

  // Stack variables (all pointer variables in function scope)
  const stackVars: Record<string, string | null> = {
    head: 'n0',
  };
  if (fallbackId === 'doubly-linked') {
    stackVars['target'] = initialOrder[Math.min(1, initialOrder.length - 1)] ?? 'n0';
  }

  let nextAllocIdx = values.length;
  let heapAllocations = values.length;
  let comparisons = 0;
  let swaps = 0;
  const frames: ExecutionFrame[] = [];
  let diagnostic: TraceDiagnostic | undefined;

  const computeReachable = (): Set<string> => {
    const reachable = new Set<string>();
    const q: string[] = [];
    Object.values(stackVars).forEach((ptr) => {
      if (ptr && heap.has(ptr) && !reachable.has(ptr)) {
        reachable.add(ptr);
        q.push(ptr);
      }
    });
    while (q.length > 0) {
      const id = q.shift()!;
      const node = heap.get(id);
      if (!node) continue;
      if (node.next && heap.has(node.next) && !reachable.has(node.next)) {
        reachable.add(node.next);
        q.push(node.next);
      }
      if (node.prev && heap.has(node.prev) && !reachable.has(node.prev)) {
        reachable.add(node.prev);
        q.push(node.prev);
      }
    }
    return reachable;
  };

  const addrOf = (id: string | null | undefined) => {
    if (!id) return 'nullptr';
    return heap.get(id)?.addr ?? 'nullptr';
  };

  const emitFrame = (
    lineNum: number,
    explanation: string,
    opts: {
      activeNodeId?: string | null;
      comparingNodeId?: string | null;
      nullDerefPulse?: boolean;
      error?: TraceDiagnostic;
      reversedLayout?: boolean;
    } = {}
  ) => {
    const reachable = computeReachable();
    const leakedIds: string[] = [];
    const allHeap = Array.from(heap.values());
    const n = allHeap.length;
    const spacing = 2.6;
    const startX = -((n - 1) * spacing) / 2;

    const nodes: NodeDatum[] = allHeap.map((hn, idx) => {
      const isLeaked = !reachable.has(hn.id);
      if (isLeaked) leakedIds.push(hn.id);

      let state: NodeVisualState = isLeaked ? 'swap' : 'visited';
      if (!isLeaked && idx > 0 && hn.id === initialOrder[idx] && opts.activeNodeId !== hn.id) {
        // Check if any stack pointer points here
        const pointed = Object.values(stackVars).includes(hn.id);
        state = pointed ? 'pointer' : 'idle';
      }
      if (hn.id === opts.comparingNodeId && !isLeaked) state = 'comparing';
      if (hn.id === opts.activeNodeId && !isLeaked) state = 'pointer';

      const slot = opts.reversedLayout && !hn.isUserNew ? initialOrder.length - 1 - idx : idx;
      const x = startX + slot * spacing;
      const y = hn.isUserNew ? 1.85 : 0;
      const z = hn.isUserNew ? 0.5 : 0;

      return {
        id: hn.id,
        label: String(hn.val),
        value: hn.val,
        subLabel: isLeaked ? `LEAKED (${hn.addr})` : hn.addr,
        address: hn.addr,
        position: [x, y, z],
        state,
        index: idx,
        leaked: isLeaked,
        pointers: [
          { label: 'next', targetAddress: hn.next ? addrOf(hn.next) : null },
          ...(fallbackId === 'doubly-linked'
            ? [{ label: 'prev', targetAddress: hn.prev ? addrOf(hn.prev) : null }]
            : []),
        ],
      };
    });

    const edges: EdgeDatum[] = [];
    for (const hn of allHeap) {
      if (hn.next && heap.has(hn.next)) {
        edges.push({
          id: `${hn.id}->${hn.next}:next`,
          source: hn.id,
          target: hn.next,
          directed: true,
          label: 'next',
          curveOffset: fallbackId === 'doubly-linked' ? 0.25 : 0,
          state:
            opts.activeNodeId === hn.id
              ? 'active'
              : !reachable.has(hn.id)
                ? 'rejected'
                : 'visited',
        });
      }
      if (fallbackId === 'doubly-linked' && hn.prev && heap.has(hn.prev)) {
        edges.push({
          id: `${hn.id}->${hn.prev}:prev`,
          source: hn.id,
          target: hn.prev,
          directed: true,
          label: 'prev',
          curveOffset: -0.25,
          state: 'idle',
        });
      }
    }

    const stackPointers: StackPointerLink[] = Object.entries(stackVars).map(([vName, targetId]) => ({
      id: `sp-${vName}`,
      frameId: 'f0',
      frameName: fallbackId === 'doubly-linked' ? 'insertAfter()' : 'reverseList()',
      varName: vName,
      varType: fallbackId === 'doubly-linked' ? 'DNode*' : 'Node*',
      targetNodeId: targetId,
      targetAddress: addrOf(targetId),
    }));

    let frameErr = opts.error;
    if (!frameErr && leakedIds.length > 0 && frames.length > 0) {
      frameErr = {
        kind: 'memory-leak',
        line: lineNum,
        message: `Memory leak detected: ${leakedIds.length} heap node(s) unreachable (${leakedIds
          .map((id) => addrOf(id))
          .join(', ')}).`,
        leakedNodeIds: leakedIds,
      };
      diagnostic = frameErr;
    }

    frames.push({
      stepIndex: frames.length,
      lineHighlight: lineNum,
      explanation,
      nodes,
      edges,
      pointers: { ...stackVars },
      variables: Object.entries(stackVars).map(([name, ptr]) => ({
        name,
        type: fallbackId === 'doubly-linked' ? 'DNode*' : 'Node*',
        value: addrOf(ptr),
      })),
      callStack: [
        {
          id: 'f0',
          fn: fallbackId === 'doubly-linked' ? 'insertAfter' : 'reverseList',
          args: `head=${addrOf(stackVars.head)}`,
          depth: 0,
          state: 'active',
        },
      ],
      stackPointers,
      comparisons,
      swaps,
      heapAllocations,
      nullDerefPulse: opts.nullDerefPulse,
      error: frameErr,
    });
  };

  const resolveExpr = (
    expr: string,
    lineNum: number
  ): { ok: true; value: string | null; newAlloc?: boolean } | { ok: false; err: TraceDiagnostic } => {
    const clean = expr.trim().replace(/;$/, '').trim();
    if (clean === 'nullptr' || clean === 'NULL' || clean === '0') {
      return { ok: true, value: null };
    }

    // Handle new Node(val) or new DNode{...}
    const newMatch = clean.match(/^new\s+\w+\s*[({]([^)}]*)[)}]/);
    if (newMatch) {
      const args = newMatch[1].split(',').map((s) => s.trim());
      const parsedVal = Number(args[0]);
      const val = Number.isFinite(parsedVal) ? parsedVal : 99;
      const newId = `heap_${nextAllocIdx}`;
      const addr = hexAddr(nextAllocIdx, 0x7ffe5800);
      nextAllocIdx++;
      heapAllocations++;

      let nextPtr: string | null = null;
      let prevPtr: string | null = null;
      if (args.length >= 3) {
        const pRes = resolveExpr(args[1], lineNum);
        const nRes = resolveExpr(args[2], lineNum);
        if (pRes.ok) prevPtr = pRes.value;
        if (nRes.ok) nextPtr = nRes.value;
      }

      heap.set(newId, {
        id: newId,
        val,
        addr,
        next: nextPtr,
        prev: prevPtr,
        isUserNew: true,
      });
      return { ok: true, value: newId, newAlloc: true };
    }

    // Chain of ->next / ->prev
    const parts = clean.split('->').map((p) => p.trim());
    const hasVar = Object.prototype.hasOwnProperty.call(stackVars, parts[0]);
    let curPtr = hasVar ? stackVars[parts[0]] ?? null : null;
    if (!hasVar && parts.length === 1) {
      return { ok: true, value: null };
    }

    for (let i = 1; i < parts.length; i++) {
      if (!curPtr || !heap.has(curPtr)) {
        return {
          ok: false,
          err: {
            kind: 'null-deref',
            line: lineNum,
            message: `Null pointer dereference on line ${lineNum}: cannot access '->${parts[i]}' on nullptr (0x0).`,
          },
        };
      }
      const hn = heap.get(curPtr)!;
      if (parts[i] === 'next') curPtr = hn.next;
      else if (parts[i] === 'prev') curPtr = hn.prev;
    }

    return { ok: true, value: curPtr };
  };

  const evalCond = (cond: string, lineNum: number): { ok: true; result: boolean } | { ok: false; err: TraceDiagnostic } => {
    const c = cond.trim();
    if (c === 'true' || c === '1') return { ok: true, result: true };
    if (c === 'false' || c === '0') return { ok: true, result: false };

    // e.g. curr != nullptr  or  curr == nullptr  or  curr
    const neq = c.match(/^(.+?)\s*!=\s*(.+)$/);
    if (neq) {
      const lhs = resolveExpr(neq[1], lineNum);
      if (!lhs.ok) return lhs;
      const rhs = resolveExpr(neq[2], lineNum);
      if (!rhs.ok) return rhs;
      return { ok: true, result: lhs.value !== rhs.value };
    }
    const eq = c.match(/^(.+?)\s*==\s*(.+)$/);
    if (eq) {
      const lhs = resolveExpr(eq[1], lineNum);
      if (!lhs.ok) return lhs;
      const rhs = resolveExpr(eq[2], lineNum);
      if (!rhs.ok) return rhs;
      return { ok: true, result: lhs.value === rhs.value };
    }

    const single = resolveExpr(c.replace(/^!/, ''), lineNum);
    if (!single.ok) return single;
    const truthy = single.value !== null;
    return { ok: true, result: c.startsWith('!') ? !truthy : truthy };
  };

  emitFrame(openBraceLine + 1, 'Initialized stack frame and heap memory nodes.');

  // Parse body into structured blocks (statements, while loops, if blocks)
  type ASTNode =
    | { kind: 'stmt'; lineNum: number; text: string }
    | { kind: 'while'; lineNum: number; cond: string; children: ASTNode[] }
    | { kind: 'if'; lineNum: number; cond: string; children: ASTNode[] };

  const parseBlock = (startIdx: number): { nodes: ASTNode[]; nextIdx: number } => {
    const result: ASTNode[] = [];
    let i = startIdx;
    while (i < body.length) {
      const { lineNum, raw } = body[i];
      if (raw === '}' || raw.startsWith('}')) {
        return { nodes: result, nextIdx: i + 1 };
      }

      const whileMatch = raw.match(/^while\s*\((.+)\)\s*\{?$/);
      if (whileMatch) {
        if (raw.includes('{') && raw.includes('}')) {
          result.push({ kind: 'while', lineNum, cond: whileMatch[1], children: [] });
          i++;
        } else {
          const inner = parseBlock(i + 1);
          result.push({ kind: 'while', lineNum, cond: whileMatch[1], children: inner.nodes });
          i = inner.nextIdx;
        }
        continue;
      }

      const ifMatch = raw.match(/^if\s*\((.+)\)\s*\{?$/);
      if (ifMatch) {
        if (raw.includes('{') && raw.includes('}')) {
          // Single-line if { stmt; }
          const inside = raw.slice(raw.indexOf('{') + 1, raw.lastIndexOf('}')).trim();
          const children: ASTNode[] = inside ? [{ kind: 'stmt', lineNum, text: inside }] : [];
          result.push({ kind: 'if', lineNum, cond: ifMatch[1], children });
          i++;
        } else if (raw.endsWith('{')) {
          const inner = parseBlock(i + 1);
          result.push({ kind: 'if', lineNum, cond: ifMatch[1], children: inner.nodes });
          i = inner.nextIdx;
        } else {
          // Single statement after if (...)
          const inlineBody = raw.replace(/^if\s*\(.+?\)\s*/, '').trim();
          const children: ASTNode[] = inlineBody ? [{ kind: 'stmt', lineNum, text: inlineBody }] : [];
          result.push({ kind: 'if', lineNum, cond: ifMatch[1], children });
          i++;
        }
        continue;
      }

      result.push({ kind: 'stmt', lineNum, text: raw });
      i++;
    }
    return { nodes: result, nextIdx: i };
  };

  const ast = parseBlock(0).nodes;
  let stepGuard = 0;
  const MAX_EXEC_STEPS = 75;
  let halted = false;

  const execNodes = (nodes: ASTNode[]) => {
    for (const node of nodes) {
      if (halted) return;
      if (++stepGuard > MAX_EXEC_STEPS) {
        const err: TraceDiagnostic = {
          kind: 'infinite-loop',
          line: node.lineNum,
          message: `Infinite loop detected on line ${node.lineNum}: execution exceeded ${MAX_EXEC_STEPS} steps.`,
        };
        diagnostic = err;
        emitFrame(node.lineNum, err.message, { error: err });
        halted = true;
        return;
      }

      if (node.kind === 'while') {
        let iter = 0;
        while (!halted) {
          comparisons++;
          const check = evalCond(node.cond, node.lineNum);
          if (!check.ok) {
            diagnostic = check.err;
            emitFrame(node.lineNum, check.err.message, { nullDerefPulse: true, error: check.err });
            halted = true;
            return;
          }
          if (!check.result) {
            emitFrame(node.lineNum, `Loop condition (${node.cond}) evaluated false; exiting loop.`);
            break;
          }
          emitFrame(node.lineNum, `Loop condition (${node.cond}) is true (iteration ${iter + 1}).`, {
            activeNodeId: stackVars.curr ?? stackVars.head,
          });
          execNodes(node.children);
          iter++;
          if (iter > 35 || stepGuard > MAX_EXEC_STEPS) {
            const err: TraceDiagnostic = {
              kind: 'infinite-loop',
              line: node.lineNum,
              message: `Infinite loop detected at while (${node.cond}) on line ${node.lineNum}.`,
            };
            diagnostic = err;
            emitFrame(node.lineNum, err.message, { error: err });
            halted = true;
            return;
          }
        }
        continue;
      }

      if (node.kind === 'if') {
        comparisons++;
        const check = evalCond(node.cond, node.lineNum);
        if (!check.ok) {
          diagnostic = check.err;
          emitFrame(node.lineNum, check.err.message, { nullDerefPulse: true, error: check.err });
          halted = true;
          return;
        }
        if (check.result) {
          emitFrame(node.lineNum, `Condition (${node.cond}) is true; entering branch.`);
          execNodes(node.children);
        }
        continue;
      }

      // Statement execution (split multiple semicolon-separated statements on one line)
      const subStmts = node.text
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);

      for (const stmt of subStmts) {
        if (halted) return;
        if (stmt.startsWith('return')) {
          const retExpr = stmt.replace(/^return\s*/, '').trim();
          const r = retExpr ? resolveExpr(retExpr, node.lineNum) : { ok: true as const, value: null };
          if (!r.ok) {
            diagnostic = r.err;
            emitFrame(node.lineNum, r.err.message, { nullDerefPulse: true, error: r.err });
            halted = true;
            return;
          }
          emitFrame(node.lineNum, `Return ${addrOf(r.value)} from function.`, {
            activeNodeId: r.value,
            reversedLayout: fallbackId === 'singly-reverse' && !diagnostic,
          });
          halted = true;
          return;
        }

        // Declaration or assignment: [Type*] lhs = rhs
        const assignMatch = stmt.match(
          /^(?:(?:struct\s+)?\w+\s*\*+\s*|\w+\s+)?([a-zA-Z_]\w*(?:->\w+)*)\s*=\s*(.+)$/
        );
        if (assignMatch) {
          const lhs = assignMatch[1].trim();
          const rhs = assignMatch[2].trim();
          const valRes = resolveExpr(rhs, node.lineNum);
          if (!valRes.ok) {
            diagnostic = valRes.err;
            emitFrame(node.lineNum, valRes.err.message, {
              nullDerefPulse: true,
              error: valRes.err,
            });
            halted = true;
            return;
          }

          if (lhs.includes('->')) {
            const chain = lhs.split('->');
            let targetPtr = stackVars[chain[0]] ?? null;
            for (let k = 1; k < chain.length - 1; k++) {
              if (!targetPtr || !heap.has(targetPtr)) {
                targetPtr = null;
                break;
              }
              const hNode = heap.get(targetPtr)!;
              targetPtr = chain[k] === 'next' ? hNode.next : hNode.prev;
            }
            const field = chain[chain.length - 1];
            if (!targetPtr || !heap.has(targetPtr)) {
              const err: TraceDiagnostic = {
                kind: 'null-deref',
                line: node.lineNum,
                message: `Null pointer dereference on line ${node.lineNum}: cannot write '${lhs}' because target is nullptr.`,
              };
              diagnostic = err;
              emitFrame(node.lineNum, err.message, { nullDerefPulse: true, error: err });
              halted = true;
              return;
            }
            const targetNode = heap.get(targetPtr)!;
            if (field === 'next') targetNode.next = valRes.value;
            else if (field === 'prev') targetNode.prev = valRes.value;
            swaps++;
            emitFrame(node.lineNum, `Set ${lhs} = ${addrOf(valRes.value)}.`, {
              activeNodeId: targetPtr,
              comparingNodeId: valRes.value,
            });
          } else if (lhs !== '__proto__' && lhs !== 'constructor' && lhs !== 'prototype') {
            stackVars[lhs] = valRes.value;
            swaps++;
            emitFrame(
              node.lineNum,
              valRes.newAlloc
                ? `Allocated heap object ${addrOf(valRes.value)} and bound to stack pointer '${lhs}'.`
                : `Assign stack pointer ${lhs} = ${addrOf(valRes.value)}.`,
              { activeNodeId: valRes.value }
            );
          }
        }
      }
    }
  };

  execNodes(ast);

  return {
    cppCode: code,
    frames: frames.length > 0 ? frames : attachStackPointersToFrames(generateExecutionRun(fallbackId, rawInput, 'iterative').frames),
    diagnostic,
  };
}

export function attachStackPointersToFrames(frames: ExecutionFrame[]): ExecutionFrame[] {
  return frames.map((f) => {
    if (f.stackPointers && f.stackPointers.length > 0) return f;
    const activeFn = f.callStack[f.callStack.length - 1];
    const fnName = activeFn ? `${activeFn.fn}()` : 'execute()';
    const nodeMap = new Map(f.nodes.map((n) => [n.id, n]));
    const links: StackPointerLink[] = Object.entries(f.pointers).map(([varName, targetId]) => ({
      id: `sp-${varName}`,
      frameId: activeFn?.id ?? 'f0',
      frameName: fnName,
      varName,
      varType: 'auto*',
      targetNodeId: targetId,
      targetAddress: targetId ? nodeMap.get(targetId)?.address ?? null : null,
    }));

    return {
      ...f,
      heapAllocations: f.heapAllocations ?? f.nodes.length,
      stackPointers: links,
    };
  });
}

export function compileAndTraceCpp(
  code: string,
  algorithmId: AlgorithmId,
  rawInput: string,
  mode: ImplementationMode
): GeneratedRun {
  const syntaxErr = checkBalancedSyntax(code);
  if (syntaxErr) {
    const base = generateExecutionRun(algorithmId, rawInput, mode);
    const firstFrame = attachStackPointersToFrames(base.frames)[0];
    return {
      cppCode: code,
      diagnostic: syntaxErr,
      frames: [
        {
          ...firstFrame,
          stepIndex: 0,
          lineHighlight: syntaxErr.line,
          explanation: syntaxErr.message,
          error: syntaxErr,
        },
      ],
    };
  }

  // Linked Lists use our live C++ Pointer VM
  if (algorithmId === 'singly-reverse' || algorithmId === 'doubly-linked') {
    return traceLinkedListCpp(code, rawInput, algorithmId);
  }

  // General C++ Bug & Mutation Analyzer for Trees, Graphs, Stacks, Queues, DP
  const lines = code.split('\n');
  let customInput = rawInput;

  // Check if user put an inline vector initializer override
  const vecMatch = code.match(/vector<int>\s+\w+\s*=\s*\{([^}]+)\}/);
  if (vecMatch) {
    customInput = vecMatch[1];
  } else if (algorithmId === 'recursion-fibonacci') {
    const nMatch = code.match(/int\s+n\s*=\s*(\d+)/);
    if (nMatch) customInput = nMatch[1];
  }

  const base = generateExecutionRun(algorithmId, customInput, mode);
  const enrichedFrames = attachStackPointersToFrames(base.frames);

  // Detect injected nullptr dereference
  const nullDerefLine = lines.findIndex((l) => /nullptr->|ptr->val|NULL->/.test(l));
  if (nullDerefLine >= 0) {
    const err: TraceDiagnostic = {
      kind: 'null-deref',
      line: nullDerefLine + 1,
      message: `Null pointer dereference on line ${nullDerefLine + 1}: member access on nullptr (0x0).`,
    };
    const errFrame: ExecutionFrame = {
      ...enrichedFrames[0],
      stepIndex: enrichedFrames.length,
      lineHighlight: nullDerefLine + 1,
      explanation: err.message,
      nullDerefPulse: true,
      error: err,
    };
    return {
      cppCode: code,
      diagnostic: err,
      frames: [enrichedFrames[0], errFrame],
    };
  }

  // Detect injected memory leak
  const leakLine = lines.findIndex((l) => /orphan\s*=\s*nullptr|delete\s+0/.test(l));
  if (leakLine >= 0) {
    const leakedNode: NodeDatum = {
      id: 'leaked_99',
      label: '99',
      value: 99,
      subLabel: 'LEAKED (0x7ffe9f00)',
      address: '0x7ffe9f00',
      position: [2.8, 2.1, 0.8],
      state: 'swap',
      leaked: true,
    };
    const err: TraceDiagnostic = {
      kind: 'memory-leak',
      line: leakLine + 1,
      message: `Memory leak detected on line ${leakLine + 1}: allocated heap object 0x7ffe9f00 lost all stack/heap references.`,
      leakedNodeIds: ['leaked_99'],
    };
    const patched = enrichedFrames.map((f, idx) =>
      idx === 0
        ? f
        : {
            ...f,
            nodes: [...f.nodes, leakedNode],
            heapAllocations: (f.heapAllocations ?? f.nodes.length) + 1,
            error: idx === 1 ? err : undefined,
          }
    );
    return { cppCode: code, diagnostic: err, frames: patched };
  }

  // Detect infinite loop injection
  const infLine = lines.findIndex((l) => /while\s*\(\s*(true|1)\s*\)|for\s*\(\s*;\s*;\s*\)/.test(l));
  if (infLine >= 0) {
    const err: TraceDiagnostic = {
      kind: 'infinite-loop',
      line: infLine + 1,
      message: `Infinite loop detected at line ${infLine + 1}: loop condition never terminates.`,
    };
    return {
      cppCode: code,
      diagnostic: err,
      frames: [
        enrichedFrames[0],
        {
          ...enrichedFrames[0],
          stepIndex: 1,
          lineHighlight: infLine + 1,
          explanation: err.message,
          error: err,
        },
      ],
    };
  }

  return {
    cppCode: code,
    frames: enrichedFrames,
  };
}
