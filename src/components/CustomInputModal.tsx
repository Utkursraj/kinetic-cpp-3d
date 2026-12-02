import { Shuffle, TriangleAlert, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { ALGORITHMS } from '../algorithms';
import { useStudioStore } from '../store/useStudioStore';

export function CustomInputModal() {
  const open = useStudioStore((s) => s.inputModalOpen);
  const setOpen = useStudioStore((s) => s.setInputModalOpen);
  const algorithmId = useStudioStore((s) => s.algorithmId);
  const customInputs = useStudioStore((s) => s.customInputs);
  const raceMode = useStudioStore((s) => s.raceMode);
  const raceScenario = useStudioStore((s) => s.raceScenario);
  const raceInput = useStudioStore((s) => s.raceInput);
  const raceRun = useStudioStore((s) => s.raceRun);
  const applyInput = useStudioStore((s) => s.applyInput);
  const triggerPreset = useStudioStore((s) => s.triggerPreset);

  const algoDef = ALGORITHMS[algorithmId];
  const currentVal = raceMode
    ? raceInput
    : customInputs[algorithmId] ?? algoDef.defaultInput;
  const [draft, setDraft] = useState(currentVal);

  useEffect(() => {
    if (open) {
      setDraft(raceMode ? raceInput : customInputs[algorithmId] ?? algoDef.defaultInput);
    }
  }, [open, raceMode, raceInput, algorithmId, customInputs, algoDef.defaultInput]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    applyInput(draft);
  };

  const title = raceMode ? raceRun.title : algoDef.title;
  const label = raceMode
    ? raceScenario === 'sorting'
      ? 'Shared Sorting Array (up to 100 integers)'
      : raceScenario === 'graph-pathfinding'
        ? 'Shared Weighted Graph (u-v:w)'
        : 'Shared Fibonacci Input n (3 to 5)'
    : algoDef.inputLabel;

  const hint = raceMode
    ? raceScenario === 'sorting'
      ? 'Enter comma-separated numbers; >64 elements activates InstancedMesh 60 FPS mode'
      : raceScenario === 'graph-pathfinding'
        ? 'Comma-separated edges like 0-1:4, 0-2:2, 5-6:1'
        : 'Enter 3, 4, or 5 to compare exponential recursion vs linear DP'
    : algoDef.inputHint;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="w-full max-w-md rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#181B21] shadow-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Custom Data & Graph Builder
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{title}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close input builder"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="dsa-custom-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {label}
            </label>
            <input
              id="dsa-custom-input"
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-black/[0.12] dark:border-white/[0.12] bg-slate-50 dark:bg-[#111317] text-xs font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                triggerPreset('random');
                setOpen(false);
              }}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Random Case</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerPreset('worst');
                setOpen(false);
              }}
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08] text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
            >
              <TriangleAlert className="w-3.5 h-3.5" />
              <span>{raceMode && raceScenario === 'sorting' ? 'Stress N=80' : 'Worst Case'}</span>
            </button>

            {!raceMode && (
              <button
                type="button"
                onClick={() => setDraft(algoDef.defaultInput)}
                className="h-9 px-3 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Reset Default
              </button>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-black/[0.06] dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-9 px-4 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
            >
              Apply & Compile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
