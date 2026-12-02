import { X } from 'lucide-react';
import { ALGORITHMS, CURRICULUM_MODULES } from '../algorithms';
import { useStudioStore } from '../store/useStudioStore';

export function CurriculumSidebar() {
  const sidebarOpen = useStudioStore((s) => s.sidebarOpen);
  const setSidebarOpen = useStudioStore((s) => s.setSidebarOpen);
  const algorithmId = useStudioStore((s) => s.algorithmId);
  const selectAlgorithm = useStudioStore((s) => s.selectAlgorithm);

  if (!sidebarOpen) return null;

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-30 lg:hidden"
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className="fixed lg:static top-13 bottom-0 left-0 w-72 lg:w-64 shrink-0 bg-white dark:bg-[#161920] border-r border-black/[0.08] dark:border-white/[0.08] z-40 lg:z-10 flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              C++ DSA Curriculum
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              5 modules · 14 interactive labs
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close curriculum sidebar"
            className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {CURRICULUM_MODULES.map((mod) => (
            <div key={mod.id} className="space-y-1.5">
              <div className="px-2 flex items-baseline gap-2">
                <span className="text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500">
                  {mod.number}.
                </span>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {mod.title}
                </span>
              </div>

              <div className="space-y-0.5">
                {mod.algorithms.map((id) => {
                  const algo = ALGORITHMS[id];
                  const active = algorithmId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        selectAlgorithm(id);
                        if (window.innerWidth < 1024) setSidebarOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex flex-col gap-0.5 ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <span className="text-xs font-medium leading-snug">{algo.shortTitle}</span>
                      <span
                        className={`text-[11px] font-mono-tabular ${
                          active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {algo.complexity.timeAverage}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
