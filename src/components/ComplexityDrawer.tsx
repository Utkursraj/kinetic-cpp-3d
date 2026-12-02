import { X } from 'lucide-react';
import { ALGORITHMS } from '../algorithms';
import { useStudioStore } from '../store/useStudioStore';

export function ComplexityDrawer() {
  const open = useStudioStore((s) => s.complexityOpen);
  const setOpen = useStudioStore((s) => s.setComplexityOpen);
  const algorithmId = useStudioStore((s) => s.algorithmId);
  const frames = useStudioStore((s) => s.frames);
  const currentStep = useStudioStore((s) => s.currentStep);

  if (!open) return null;

  const algoDef = ALGORITHMS[algorithmId];
  const { complexity } = algoDef;
  const frame = frames[currentStep] ?? frames[0];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35" onClick={() => setOpen(false)}>
      <div
        className="w-full max-w-sm h-full bg-white dark:bg-[#161920] border-l border-black/[0.08] dark:border-white/[0.08] shadow-xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Asymptotic Complexity Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{algoDef.title}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close complexity drawer"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto">
          <div className="border border-black/[0.08] dark:border-white/[0.08] rounded-xl divide-y divide-black/[0.06] dark:divide-white/[0.06]">
            <div className="px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Best Time</span>
              <span className="font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                {complexity.timeBest}
              </span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Average Time</span>
              <span className="font-mono-tabular font-semibold text-blue-600 dark:text-blue-400">
                {complexity.timeAverage}
              </span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Worst Time</span>
              <span className="font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">
                {complexity.timeWorst}
              </span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
              <span className="text-slate-500 dark:text-slate-400 shrink-0">Auxiliary Space</span>
              <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100 text-right">
                {complexity.space}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Current Execution Counters
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center border border-black/[0.08] dark:border-white/[0.08] rounded-xl p-3">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Step</div>
                <div className="text-sm font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                  {currentStep + 1}/{frames.length}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Comparisons</div>
                <div className="text-sm font-mono-tabular font-semibold text-amber-600 dark:text-amber-400">
                  {frame?.comparisons ?? 0}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Writes / Swaps</div>
                <div className="text-sm font-mono-tabular font-semibold text-blue-600 dark:text-blue-400">
                  {frame?.swaps ?? 0}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Engineering Notes
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {complexity.notes}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
