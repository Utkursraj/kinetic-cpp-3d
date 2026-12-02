# Kinetic++ — 3D C++ DSA Architecture & Execution Lab

An interactive 3D spatial learning and debugging environment for C++ Data Structures & Algorithms. Step line-by-line through C++17/20 code while inspecting live 3D heap structures, stack-to-heap pointer bindings, and side-by-side algorithmic complexity races.

## Features

- **Complete 5-Module C++ DSA Curriculum (14 Algorithms)**
  - **Pointers & Linked Lists**: Singly Linked List in-place reversal (iterative & recursive) and Doubly Linked List pointer updates (`0x7ffe...` hex memory addresses).
  - **Stacks & Queues**: 3D vertical Stack Tower and Circular Ring-Buffer Queue (`front` / `rear` pointers).
  - **Trees & Heaps**: Binary Search Tree (iterative & recursive), AVL self-balancing rotations (`LL`, `RR`, `LR`, `RL`), and Max-Heap `heapify`.
  - **Graphs & Pathfinding**: BFS, DFS (iterative & recursive), Dijkstra's Shortest Path, and Kruskal's Minimum Spanning Tree.
  - **Dynamic Programming & Recursion**: 0/1 Knapsack 3D volumetric DP grid, Fibonacci recursion call-stack tree vs. tabulated DP, and Merge Sort tree.
- **Live C++ Lab & Memory Diagnostics**: Edit C++ directly in the embedded Monaco editor and re-trace execution in 3D, with visual detection for memory leaks (`LEAKED` heap nodes), `nullptr` dereferences, infinite loops, and syntax errors.
- **3D Stack-vs-Heap View**: Dedicated left-hand 3D call-stack column with animated Bezier connectors linking local pointer variables to heap objects.
- **Complexity Race Mode**: Side-by-side synchronized 3D execution comparing Sorting (`Insertion`/`Bubble` vs. `QuickSort`/`MergeSort`, with instanced rendering for `N > 64`), Graph Pathfinding (`BFS` vs. `Dijkstra` vs. `A*`), and `Recursion vs. DP`.
- **Camera Presets & Optional Sonification**: `Isometric Studio`, `Top-Down Architecture`, `Pointer Level`, and `Reset View` camera presets, dual Light Alabaster / Studio Graphite themes, and muted-by-default Web Audio API step feedback.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, Lucide Icons
- **3D & Editor**: Three.js, `@react-three/fiber`, `@react-three/drei`, `@monaco-editor/react`

## Prerequisites

- **Node.js** `>= 20.x` (or **Bun** `>= 1.1`)
- **npm** or **bun**

## Local Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd kinetic-pp
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or: bun install
   ```

3. **Environment variables (optional)**
   Kinetic++ runs 100% client-side and does not require API keys for local visualization. If you add server-side integrations later, copy `.env.example` to `.env` (`.env*` files are ignored by `.gitignore`):
   ```bash
   cp .env.example .env
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npm run clean` | Remove `dist/` and generated build artifacts |

## Project Structure

```text
src/
├── algorithms/   # Deterministic C++17/20 step & race frame generators
├── components/   # Studio UI overlays, Monaco C++ Lab, playback & HUDs
├── engine/       # In-browser C++ pointer VM & diagnostic tracer
├── scene/        # React Three Fiber 3D meshes, labels, stack beams & camera rig
├── store/        # Zustand state store for playback, camera, race & theme state
└── utils/        # Web Audio API step synthesizer
```

## License

Apache-2.0
