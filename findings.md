# findings.md — Kinetic++ Verification & Engineering Log

## Environment & Compatibility Notes
- React 19.0.1 + Vite 8.3.0 + Tailwind CSS v4 + TypeScript 7.0.2.
- `@react-three/fiber` v9 (`9.1.2`), `@react-three/drei` v10 (`10.0.8`), `zustand` v5 (`5.0.3`), and `@monaco-editor/react` v4 (`4.7.0`) installed cleanly.

## Architecture & Engineering Decisions
1. **React-19-Safe 3D Labels (`Label3D.tsx`)**: Replaced `@react-three/drei`'s `<Html>` portal (which creates and synchronously unmounts nested `ReactDOM.createRoot` containers inside `useLayoutEffect` cleanup) with procedural `CanvasTexture` `<sprite>` billboards disposed cleanly on unmount.
2. **Live C++ Trace Interpreter (`src/engine/cppTracer.ts`)**: Parses user C++ edits in Monaco, executes a deterministic Linked-List Pointer VM and algorithm instrumentor, and detects **Memory Leaks** (unreachable heap nodes marked `"LEAKED (0x...)"` in semi-transparent red), **Null Pointer Dereferences** (pulsing the `nullptr` 3D ground terminal), **Infinite Loops**, and **Unbalanced Syntax**.
3. **3D Stack-vs-Heap Architecture (`src/scene/StackMemoryColumn3D.tsx`)**: Renders a dedicated left-hand 3D Call-Stack column with local pointer slots connected to target Heap nodes via `CubicBezierLine` curves updated smoothly via `Line2.geometry.setPositions` inside `useFrame` (zero `setState` in `useFrame`, zero GC).
4. **Complexity Race Mode & 60 FPS Instancing (`src/algorithms/raceEngine.ts`, `src/scene/InstancedGridBars3D.tsx`)**: Runs side-by-side 3D stages (`Sorting`, `Graph Pathfinding` BFS/Dijkstra/A*, `Recursion vs DP`), switching automatically to `<instancedMesh>` rendering when `N > 64`.
5. **Camera Rig & Tactile Web Audio (`SceneCanvas.tsx`, `soundEngine.ts`)**: Upgraded to `CameraControls` with `Isometric Studio`, `Top-Down Architecture`, `Pointer Level`, and `Reset View` presets, plus optional muted-by-default Web Audio API marimba/sine ticks pitched to active node values.

## Verification Log
- `npx tsc --noEmit` (`lint_applet`): Passed with 0 errors.
- `npm run build` (`compile_applet`): Vite production bundle compiled cleanly with 0 errors.
- C++ Tracer & Race Engine Verification (`npx tsx`):
  - Verified Memory Leak, Null Dereference, Infinite Loop, and Syntax error detection across Linked Lists, Trees, Graphs, and DP.
  - Verified Race Mode across Sorting (including `N=80` `InstancedMesh` stress dataset where QuickSort finishes in O(N log N) vs Insertion Sort O(N²)), 3-lane Graph Pathfinding (BFS vs Dijkstra vs A*), and Recursion vs DP.
