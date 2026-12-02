import { create } from 'zustand';
import { ALGORITHMS, generateExecutionRun, generatePresetInput } from '../algorithms';
import { generateRaceRun } from '../algorithms/raceEngine';
import {
  AlgorithmId,
  CameraPreset,
  EdgeDatum,
  ExecutionFrame,
  ImplementationMode,
  NodeDatum,
  RaceRun,
  RaceScenarioId,
  TraceDiagnostic,
} from '../algorithms/types';
import {
  BugPresetKind,
  attachStackPointersToFrames,
  compileAndTraceCpp,
  getBugLabSnippet,
} from '../engine/cppTracer';
import { soundEngine } from '../utils/soundEngine';

export type SelectedInspectable =
  | { kind: 'node'; data: NodeDatum }
  | { kind: 'edge'; data: EdgeDatum; sourceLabel: string; targetLabel: string }
  | null;

interface StudioState {
  theme: 'light' | 'dark';
  algorithmId: AlgorithmId;
  mode: ImplementationMode;
  customInputs: Partial<Record<AlgorithmId, string>>;
  cppCode: string;
  editorCode: string;
  frames: ExecutionFrame[];
  diagnostic: TraceDiagnostic | null;
  currentStep: number;
  isPlaying: boolean;
  speed: number;
  selectedItem: SelectedInspectable;

  // Camera Rig & Presets
  cameraFocusTarget: [number, number, number] | null;
  cameraPreset: CameraPreset;
  cameraPresetNonce: number;

  // Race Mode
  raceMode: boolean;
  raceScenario: RaceScenarioId;
  raceInput: string;
  raceSortPair: { slow: 'insertion' | 'bubble'; fast: 'quicksort' | 'mergesort' };
  raceRun: RaceRun;
  raceStep: number;

  // Tactile Audio
  isMuted: boolean;

  // UI panels & drawers
  sidebarOpen: boolean;
  inspectorOpen: boolean;
  hudCollapsed: boolean;
  inputModalOpen: boolean;
  complexityOpen: boolean;
  inspectorTab: 'code' | 'memory' | 'stack';

  // Actions
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  selectAlgorithm: (id: AlgorithmId) => void;
  setMode: (mode: ImplementationMode) => void;
  setEditorCode: (code: string) => void;
  compileEditorCode: () => void;
  loadBugPreset: (preset: BugPresetKind) => void;
  applyInput: (input: string) => void;
  triggerPreset: (kind: 'random' | 'worst') => void;

  // Playback
  setStep: (step: number) => void;
  stepForward: () => void;
  stepBack: () => void;
  resetPlayback: () => void;
  togglePlay: () => void;
  setIsPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;

  // Selection & Camera
  selectNode: (node: NodeDatum | null) => void;
  selectEdge: (edge: EdgeDatum, sourceLabel: string, targetLabel: string) => void;
  clearSelection: () => void;
  clearCameraFocus: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  resetCamera: () => void;

  // Race Actions
  toggleRaceMode: () => void;
  setRaceScenario: (scenario: RaceScenarioId) => void;
  setRaceInput: (input: string) => void;
  setRaceSortPair: (pair: { slow: 'insertion' | 'bubble'; fast: 'quicksort' | 'mergesort' }) => void;

  // Audio & Drawers
  toggleMute: () => void;
  setSidebarOpen: (open: boolean) => void;
  setInspectorOpen: (open: boolean) => void;
  setHudCollapsed: (collapsed: boolean) => void;
  setInputModalOpen: (open: boolean) => void;
  setComplexityOpen: (open: boolean) => void;
  setInspectorTab: (tab: 'code' | 'memory' | 'stack') => void;
}

const INITIAL_ALGO: AlgorithmId = 'singly-reverse';
const INITIAL_MODE: ImplementationMode = 'iterative';
const initialBase = generateExecutionRun(
  INITIAL_ALGO,
  ALGORITHMS[INITIAL_ALGO].defaultInput,
  INITIAL_MODE
);
const initialFrames = attachStackPointersToFrames(initialBase.frames);

const DEFAULT_RACE_INPUTS: Record<RaceScenarioId, string> = {
  sorting: '42, 18, 73, 9, 55, 29, 88, 14, 61, 34',
  'graph-pathfinding': '0-1:4, 0-2:2, 1-2:1, 1-3:5, 2-3:8, 3-4:2, 3-5:6, 4-5:3, 4-6:4, 5-6:1',
  'recursion-vs-dp': '4',
};

const initialSortPair = { slow: 'insertion' as const, fast: 'quicksort' as const };
const initialRaceRun = generateRaceRun('sorting', DEFAULT_RACE_INPUTS.sorting, initialSortPair);

export const useStudioStore = create<StudioState>((set, get) => ({
  theme: 'light',
  algorithmId: INITIAL_ALGO,
  mode: INITIAL_MODE,
  customInputs: {},
  cppCode: initialBase.cppCode,
  editorCode: initialBase.cppCode,
  frames: initialFrames,
  diagnostic: null,
  currentStep: 0,
  isPlaying: false,
  speed: 1,
  selectedItem: null,

  cameraFocusTarget: null,
  cameraPreset: 'isometric',
  cameraPresetNonce: 0,

  raceMode: false,
  raceScenario: 'sorting',
  raceInput: DEFAULT_RACE_INPUTS.sorting,
  raceSortPair: initialSortPair,
  raceRun: initialRaceRun,
  raceStep: 0,

  isMuted: true,

  sidebarOpen: true,
  inspectorOpen: true,
  hudCollapsed: false,
  inputModalOpen: false,
  complexityOpen: false,
  inspectorTab: 'code',

  setTheme: (theme) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    set({ theme });
  },

  toggleTheme: () => {
    const next = get().theme === 'light' ? 'dark' : 'light';
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', next === 'dark');
    }
    set({ theme: next });
  },

  selectAlgorithm: (id) => {
    const def = ALGORITHMS[id];
    const mode = def.supportsModes[0];
    const input = get().customInputs[id] ?? def.defaultInput;
    const run = generateExecutionRun(id, input, mode);
    const enriched = attachStackPointersToFrames(run.frames);
    set({
      raceMode: false,
      algorithmId: id,
      mode,
      cppCode: run.cppCode,
      editorCode: run.cppCode,
      frames: enriched,
      diagnostic: null,
      currentStep: 0,
      isPlaying: false,
      selectedItem: null,
      cameraFocusTarget: null,
      cameraPreset: 'isometric',
      cameraPresetNonce: get().cameraPresetNonce + 1,
    });
  },

  setMode: (mode) => {
    const { algorithmId, customInputs } = get();
    const def = ALGORITHMS[algorithmId];
    if (!def.supportsModes.includes(mode)) return;
    const input = customInputs[algorithmId] ?? def.defaultInput;
    const run = generateExecutionRun(algorithmId, input, mode);
    set({
      mode,
      cppCode: run.cppCode,
      editorCode: run.cppCode,
      frames: attachStackPointersToFrames(run.frames),
      diagnostic: null,
      currentStep: 0,
      isPlaying: false,
      selectedItem: null,
    });
  },

  setEditorCode: (code) => set({ editorCode: code }),

  compileEditorCode: () => {
    const { editorCode, algorithmId, customInputs, mode } = get();
    const input = customInputs[algorithmId] ?? ALGORITHMS[algorithmId].defaultInput;
    const traced = compileAndTraceCpp(editorCode, algorithmId, input, mode);
    set({
      cppCode: traced.cppCode,
      frames: traced.frames,
      diagnostic: traced.diagnostic ?? null,
      currentStep: 0,
      isPlaying: false,
      selectedItem: null,
    });
  },

  loadBugPreset: (preset) => {
    const { algorithmId, mode, customInputs } = get();
    const snippet = getBugLabSnippet(algorithmId, mode, preset);
    const input = customInputs[algorithmId] ?? ALGORITHMS[algorithmId].defaultInput;
    const traced = compileAndTraceCpp(snippet, algorithmId, input, mode);
    set({
      editorCode: snippet,
      cppCode: traced.cppCode,
      frames: traced.frames,
      diagnostic: traced.diagnostic ?? null,
      currentStep: traced.diagnostic ? Math.max(0, traced.frames.length - 1) : 0,
      isPlaying: false,
      selectedItem: null,
    });
  },

  applyInput: (input) => {
    const { raceMode, raceScenario, raceSortPair, algorithmId, mode, customInputs } = get();
    if (raceMode) {
      const trimmed = input.trim() || DEFAULT_RACE_INPUTS[raceScenario];
      const nextRace = generateRaceRun(raceScenario, trimmed, raceSortPair);
      set({
        raceInput: trimmed,
        raceRun: nextRace,
        raceStep: 0,
        isPlaying: false,
        inputModalOpen: false,
      });
      return;
    }

    const trimmed = input.trim() || ALGORITHMS[algorithmId].defaultInput;
    const run = generateExecutionRun(algorithmId, trimmed, mode);
    set({
      customInputs: { ...customInputs, [algorithmId]: trimmed },
      cppCode: run.cppCode,
      editorCode: run.cppCode,
      frames: attachStackPointersToFrames(run.frames),
      diagnostic: null,
      currentStep: 0,
      isPlaying: false,
      selectedItem: null,
      inputModalOpen: false,
    });
  },

  triggerPreset: (kind) => {
    const { raceMode, raceScenario, raceSortPair, algorithmId, mode, customInputs } = get();
    if (raceMode) {
      let generated = DEFAULT_RACE_INPUTS[raceScenario];
      if (raceScenario === 'sorting') {
        const count = kind === 'worst' ? 80 : 12;
        generated =
          kind === 'worst'
            ? Array.from({ length: count }, (_, i) => count - i + 10).join(', ')
            : Array.from({ length: count }, () => Math.floor(Math.random() * 88) + 10).join(', ');
      } else if (raceScenario === 'recursion-vs-dp') {
        generated = kind === 'worst' ? '5' : '4';
      }
      const nextRace = generateRaceRun(raceScenario, generated, raceSortPair);
      set({
        raceInput: generated,
        raceRun: nextRace,
        raceStep: 0,
        isPlaying: false,
      });
      return;
    }

    const generated = generatePresetInput(algorithmId, kind);
    const run = generateExecutionRun(algorithmId, generated, mode);
    set({
      customInputs: { ...customInputs, [algorithmId]: generated },
      cppCode: run.cppCode,
      editorCode: run.cppCode,
      frames: attachStackPointersToFrames(run.frames),
      diagnostic: null,
      currentStep: 0,
      isPlaying: false,
      selectedItem: null,
    });
  },

  setStep: (step) => {
    const { raceMode, raceRun, frames, isMuted } = get();
    if (raceMode) {
      const max = Math.max(0, raceRun.maxSteps - 1);
      const clamped = Math.max(0, Math.min(max, step));
      const sampleFrame = raceRun.contenders[0]?.frames[Math.min(clamped, raceRun.contenders[0].frames.length - 1)];
      soundEngine.sonifyFrame(sampleFrame, isMuted);
      set({ raceStep: clamped, isPlaying: false });
      return;
    }
    const max = Math.max(0, frames.length - 1);
    const clamped = Math.max(0, Math.min(max, step));
    soundEngine.sonifyFrame(frames[clamped], isMuted);
    set({ currentStep: clamped, isPlaying: false });
  },

  stepForward: () => {
    const { raceMode, raceStep, raceRun, currentStep, frames, isMuted } = get();
    if (raceMode) {
      if (raceStep < raceRun.maxSteps - 1) {
        const next = raceStep + 1;
        const c = raceRun.contenders[1] ?? raceRun.contenders[0];
        soundEngine.sonifyFrame(c?.frames[Math.min(next, c.frames.length - 1)], isMuted);
        set({ raceStep: next });
      } else {
        set({ isPlaying: false });
      }
      return;
    }
    if (currentStep < frames.length - 1) {
      const next = currentStep + 1;
      soundEngine.sonifyFrame(frames[next], isMuted);
      set({ currentStep: next });
    } else {
      set({ isPlaying: false });
    }
  },

  stepBack: () => {
    const { raceMode, raceStep, currentStep } = get();
    if (raceMode) {
      if (raceStep > 0) set({ raceStep: raceStep - 1, isPlaying: false });
      return;
    }
    if (currentStep > 0) {
      set({ currentStep: currentStep - 1, isPlaying: false });
    }
  },

  resetPlayback: () => set({ currentStep: 0, raceStep: 0, isPlaying: false }),

  togglePlay: () => {
    const { raceMode, raceStep, raceRun, isPlaying, currentStep, frames } = get();
    if (raceMode) {
      if (!isPlaying && raceStep >= raceRun.maxSteps - 1) {
        set({ raceStep: 0, isPlaying: true });
      } else {
        set({ isPlaying: !isPlaying });
      }
      return;
    }
    if (!isPlaying && currentStep >= frames.length - 1) {
      set({ currentStep: 0, isPlaying: true });
    } else {
      set({ isPlaying: !isPlaying });
    }
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setSpeed: (speed) => set({ speed }),

  selectNode: (node) => {
    if (!node) {
      set({ selectedItem: null });
      return;
    }
    const offsetX = get().raceMode ? 0 : 1.2;
    set({
      selectedItem: { kind: 'node', data: node },
      cameraFocusTarget: [node.position[0] + offsetX, node.position[1], node.position[2]],
    });
  },

  selectEdge: (edge, sourceLabel, targetLabel) => {
    set({
      selectedItem: { kind: 'edge', data: edge, sourceLabel, targetLabel },
    });
  },

  clearSelection: () => set({ selectedItem: null }),
  clearCameraFocus: () => set({ cameraFocusTarget: null }),

  setCameraPreset: (preset) =>
    set({
      cameraFocusTarget: null,
      cameraPreset: preset,
      cameraPresetNonce: get().cameraPresetNonce + 1,
    }),

  resetCamera: () =>
    set({
      cameraFocusTarget: null,
      selectedItem: null,
      cameraPreset: 'reset',
      cameraPresetNonce: get().cameraPresetNonce + 1,
    }),

  toggleRaceMode: () => {
    const next = !get().raceMode;
    set({
      raceMode: next,
      isPlaying: false,
      selectedItem: null,
      cameraFocusTarget: null,
      cameraPreset: 'isometric',
      cameraPresetNonce: get().cameraPresetNonce + 1,
    });
  },

  setRaceScenario: (scenario) => {
    const inp = DEFAULT_RACE_INPUTS[scenario];
    const nextRace = generateRaceRun(scenario, inp, get().raceSortPair);
    set({
      raceScenario: scenario,
      raceInput: inp,
      raceRun: nextRace,
      raceStep: 0,
      isPlaying: false,
      cameraPreset: 'isometric',
      cameraPresetNonce: get().cameraPresetNonce + 1,
    });
  },

  setRaceInput: (input) => {
    const { raceScenario, raceSortPair } = get();
    const nextRace = generateRaceRun(raceScenario, input, raceSortPair);
    set({
      raceInput: input,
      raceRun: nextRace,
      raceStep: 0,
      isPlaying: false,
    });
  },

  setRaceSortPair: (pair) => {
    const { raceScenario, raceInput } = get();
    const nextRace = generateRaceRun(raceScenario, raceInput, pair);
    set({
      raceSortPair: pair,
      raceRun: nextRace,
      raceStep: 0,
      isPlaying: false,
    });
  },

  toggleMute: () => {
    const next = !get().isMuted;
    if (!next) {
      soundEngine.unlock();
    }
    set({ isMuted: next });
  },

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setInspectorOpen: (open) => set({ inspectorOpen: open }),
  setHudCollapsed: (collapsed) => set({ hudCollapsed: collapsed }),
  setInputModalOpen: (open) => set({ inputModalOpen: open }),
  setComplexityOpen: (open) => set({ complexityOpen: open }),
  setInspectorTab: (tab) => set({ inspectorTab: tab }),
}));
