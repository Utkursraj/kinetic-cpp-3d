import {
  BarChart3,
  Code2,
  GitCompareArrows,
  Moon,
  PanelLeft,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { ALGORITHMS, CURRICULUM_MODULES } from '../algorithms';
import { useStudioStore } from '../store/useStudioStore';

export function TopBar() {
  const theme = useStudioStore((s) => s.theme);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const algorithmId = useStudioStore((s) => s.algorithmId);
  const raceMode = useStudioStore((s) => s.raceMode);
  const raceRun = useStudioStore((s) => s.raceRun);
  const toggleRaceMode = useStudioStore((s) => s.toggleRaceMode);

  const sidebarOpen = useStudioStore((s) => s.sidebarOpen);
  const setSidebarOpen = useStudioStore((s) => s.setSidebarOpen);
  const inspectorOpen = useStudioStore((s) => s.inspectorOpen);
  const setInspectorOpen = useStudioStore((s) => s.setInspectorOpen);
  const setInputModalOpen = useStudioStore((s) => s.setInputModalOpen);
  const setComplexityOpen = useStudioStore((s) => s.setComplexityOpen);

  const algoDef = ALGORITHMS[algorithmId];
  const modDef = CURRICULUM_MODULES.find((m) => m.id === algoDef.moduleId);

  return (
    <header className="h-13 shrink-0 px-3 sm:px-5 flex items-center justify-between gap-4 border-b border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#161920] z-30">
      {/* Zone 1: Brand & Sidebar Toggle */}
      <div className="flex items-center gap-3 min-w-0">
        {!raceMode && (
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle curriculum sidebar"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-black/[0.08] dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        )}

        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
          Kinetic++
        </span>

        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
          <span aria-hidden="true">/</span>
          {raceMode ? (
            <span className="font-medium text-blue-600 dark:text-blue-400 truncate">
              {raceRun.title}
            </span>
          ) : (
            <>
              <span className="truncate">{modDef?.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                {algoDef.shortTitle}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Zone 2: Studio Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={toggleRaceMode}
          className={`h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            raceMode
              ? 'bg-amber-500 text-white border-amber-500'
              : 'border-black/[0.08] dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
          }`}
        >
          <GitCompareArrows className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{raceMode ? 'Exit Race' : 'Race Mode'}</span>
        </button>

        <button
          type="button"
          onClick={() => setInputModalOpen(true)}
          className="h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Custom Input</span>
        </button>

        {!raceMode && (
          <>
            <button
              type="button"
              onClick={() => setComplexityOpen(true)}
              className="h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Big-O</span>
            </button>

            <button
              type="button"
              onClick={() => setInspectorOpen(!inspectorOpen)}
              aria-label="Toggle C++ code inspector"
              className={`h-9 px-2.5 sm:px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                inspectorOpen
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-black/[0.08] dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">C++ Lab</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light alabaster theme' : 'Switch to studio graphite theme'}
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-black/[0.08] dark:border-white/[0.08] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
