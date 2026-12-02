# task_plan.md — Kinetic++ Implementation Plan

## Phase 1: Foundation & Memory Protocol
- [x] Inspect workspace and load `threejs` and `frontend-design` skill guidelines
- [x] Install `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `zustand`
- [x] Initialize `AGENTS.md`, `task_plan.md`, `findings.md`
- [x] Update `metadata.json`, `index.html`, and `src/index.css` with theme tokens & Google Fonts

## Phase 2: Deterministic C++ DSA Step Engines (`src/algorithms/`)
- [x] Define unified `ExecutionFrame`, `ModuleId`, `AlgorithmId`, `NodeDatum`, `EdgeDatum`, and `DPGridState` types
- [x] Implement Linked Lists engine (Singly In-Place Reversal Iterative & Recursive, Doubly Linked List)
- [x] Implement Stacks & Queues engine (3D Stack Tower, Circular Ring-Buffer Queue)
- [x] Implement Trees & Heaps engine (BST Search/Insert Iterative & Recursive, AVL Rotations LL/RR/LR/RL, Max-Heap Heapify)
- [x] Implement Graphs & Pathfinding engine (BFS, DFS Iterative/Recursive, Dijkstra Shortest Path, Kruskal MST)
- [x] Implement Dynamic Programming & Recursion engine (0/1 Knapsack 3D DP Grid, Fibonacci Recursion Call-Stack Tree, Merge Sort Tree)

## Phase 3: 3D WebGL Scene & Kinematics (`src/scene/`)
- [x] Implement `SceneCanvas.tsx` with `isSoftwareGl` probe, `RoomEnvironment`, 3-point lighting, grounded studio stage, `OrbitControls`, and camera focus damping
- [x] Implement multi-part machined `NodeMesh.tsx` and `PointerArrow3D.tsx`
- [x] Implement `LinkedList3D.tsx`, `StackQueue3D.tsx`, `TreeHeap3D.tsx`, `Graph3D.tsx`, `DPGrid3D.tsx`

## Phase 4: Synchronized Studio UI (`src/components/`)
- [x] Implement Zustand store (`src/store/useStudioStore.ts`)
- [x] Implement `TopBar.tsx`, `CurriculumSidebar.tsx`, `CppInspectorPanel.tsx`
- [x] Implement `PlaybackDock.tsx`, `NodeInspectorHUD.tsx`, `CustomInputModal.tsx`, `ComplexityDrawer.tsx`

## Phase 5: Verification & Browser QA
- [x] Run `npx tsc --noEmit` and `npm run build` cleanly
- [x] Verify all 14 DSA algorithms, iterative/recursive modes, and input presets across 1,182 execution frames
- [x] Record verification results in `findings.md`
