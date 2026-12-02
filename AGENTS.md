# AGENTS.md — Kinetic++ Architecture & Engineering Standards

## Project Identity
- **Application**: Kinetic++ (3D C++ DSA Architecture & Execution Lab)
- **Stack**: React 19, TypeScript, Vite, Tailwind CSS v4, Three.js, React Three Fiber v9, Drei v10, Zustand, Lucide Icons.
- **Aesthetic**: High-craft architectural precision (Alabaster `#F6F7F9` & Studio Graphite `#111317`), `Outfit` + `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`), zero pill-badge clutter, zero decorative pulsing dots.

## Directory Structure
- `src/algorithms/` — Pure deterministic C++17/20 step-generator engines emitting immutable `ExecutionFrame[]` snapshots (`lineHighlight`, `activeNodes`, `activeEdges`, `pointers`, `variables`, `callStack`, `dpGrid`, `explanation`, `cppCode`, `complexity`).
- `src/store/` — Zustand execution & UI state store (`useStudioStore.ts`) managing active module, algorithm variant, custom input, playback state, speed, theme, and selected 3D node inspection.
- `src/scene/` — Modular `@react-three/fiber` components (`SceneCanvas.tsx`, `NodeMesh.tsx`, `PointerArrow3D.tsx`, `LinkedList3D.tsx`, `StackQueue3D.tsx`, `TreeHeap3D.tsx`, `Graph3D.tsx`, `DPGrid3D.tsx`) with software-WebGL detection, `RoomEnvironment` reflections, three-point studio lighting, and `THREE.MathUtils.damp` interpolation.
- `src/components/` — UI overlays (`TopBar.tsx`, `CurriculumSidebar.tsx`, `CppInspectorPanel.tsx`, `PlaybackDock.tsx`, `NodeInspectorHUD.tsx`, `CustomInputModal.tsx`, `ComplexityDrawer.tsx`).

## Non-Negotiable Constraints
1. **Software WebGL Safety**: Probe WebGL renderer string once (`isSoftwareGl`); disable multi-pass shadows, antialiasing, and high DPR on software rasterizers without altering scene geometry or UI.
2. **Zero Backdrop-Blur Over WebGL**: Use crisp solid/high-opacity surfaces (`bg-white/95` / `bg-[#181B21]/95`) over the canvas instead of CSS `backdrop-filter`.
3. **Zero GC in `useFrame`**: Pre-allocate reusable `THREE.Vector3`, `Quaternion`, and `Matrix4` instances at module scope.
4. **Responsive Controls**: `enablePan={false}` on `OrbitControls` on narrow viewports; slide-over drawers for mobile (`375px+`) and split-pane layout on desktop (`1440px+`).
