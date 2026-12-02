import { RaceScenarioId } from '../algorithms/types';
import { useStudioStore } from '../store/useStudioStore';

const SCENARIOS: { id: RaceScenarioId; label: string }[] = [
  { id: 'sorting', label: 'Sorting Race' },
  { id: 'graph-pathfinding', label: 'Graph Pathfinding' },
  { id: 'recursion-vs-dp', label: 'Recursion vs DP' },
];

export function RaceComparisonHUD() {
  const raceMode = useStudioStore((s) => s.raceMode);
  const raceScenario = useStudioStore((s) => s.raceScenario);
  const setRaceScenario = useStudioStore((s) => s.setRaceScenario);
  const raceSortPair = useStudioStore((s) => s.raceSortPair);
  const setRaceSortPair = useStudioStore((s) => s.setRaceSortPair);
  const raceRun = useStudioStore((s) => s.raceRun);
  const raceStep = useStudioStore((s) => s.raceStep);
  const triggerPreset = useStudioStore((s) => s.triggerPreset);

  if (!raceMode) return null;

  return (
    <div className="absolute top-3 left-3 right-3 z-20 flex flex-col lg:flex-row items-stretch lg:items-start justify-between gap-2.5 pointer-events-none">
      {/* Left: Scenario Switcher & Contender Options */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 p-2 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white/95 dark:bg-[#181B21]/95 shadow-sm">
        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-white/[0.06]">
          {SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setRaceScenario(sc.id)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                raceScenario === sc.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        {raceScenario === 'sorting' && (
          <div className="flex items-center gap-1.5 text-[11px]">
            <select
              aria-label="Select quadratic sorting contender"
              value={raceSortPair.slow}
              onChange={(e) =>
                setRaceSortPair({
                  ...raceSortPair,
                  slow: e.target.value as 'insertion' | 'bubble',
                })
              }
              className="px-2 py-1 rounded-md border border-black/[0.08] dark:border-white/[0.1] bg-slate-50 dark:bg-[#111317] text-slate-800 dark:text-slate-200 font-medium"
            >
              <option value="insertion">Insertion O(N²)</option>
              <option value="bubble">Bubble O(N²)</option>
            </select>
            <span className="text-slate-400">vs</span>
            <select
              aria-label="Select linearithmic sorting contender"
              value={raceSortPair.fast}
              onChange={(e) =>
                setRaceSortPair({
                  ...raceSortPair,
                  fast: e.target.value as 'quicksort' | 'mergesort',
                })
              }
              className="px-2 py-1 rounded-md border border-black/[0.08] dark:border-white/[0.1] bg-slate-50 dark:bg-[#111317] text-slate-800 dark:text-slate-200 font-medium"
            >
              <option value="quicksort">QuickSort O(N log N)</option>
              <option value="mergesort">Merge Sort O(N log N)</option>
            </select>
            <button
              type="button"
              onClick={() => triggerPreset('worst')}
              className="px-2.5 py-1 rounded-md border border-black/[0.08] dark:border-white/[0.1] text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 whitespace-nowrap"
            >
              Stress N=80 (Instanced)
            </button>
          </div>
        )}
      </div>

      {/* Right: Live Tabular Telemetry Comparison */}
      <div className="pointer-events-auto rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white/95 dark:bg-[#181B21]/95 shadow-sm overflow-x-auto">
        <table className="text-[11px] font-mono-tabular text-left border-collapse">
          <thead>
            <tr className="border-b border-black/[0.06] dark:border-white/[0.06] text-slate-500 dark:text-slate-400">
              <th className="py-1.5 px-3 font-medium">Algorithm</th>
              <th className="py-1.5 px-2.5 font-medium text-right">Cmp</th>
              <th className="py-1.5 px-2.5 font-medium text-right">Writes</th>
              <th className="py-1.5 px-2.5 font-medium text-right">Heap</th>
              <th className="py-1.5 px-2.5 font-medium text-right">Stack</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
            {raceRun.contenders.map((c) => {
              const clamped = Math.min(raceStep, Math.max(0, c.frames.length - 1));
              const f = c.frames[clamped] ?? c.frames[0];
              const done = raceStep >= c.frames.length - 1;
              return (
                <tr key={c.id} className="text-slate-800 dark:text-slate-200">
                  <td className="py-1.5 px-3 font-sans font-medium whitespace-nowrap">
                    <span
                      className="inline-block w-2 h-2 rounded-xs mr-2"
                      style={{ backgroundColor: done ? '#10B981' : c.accentColor }}
                    />
                    {c.title}{' '}
                    <span className="font-mono-tabular text-[10px] text-slate-500 dark:text-slate-400">
                      {c.complexity}
                    </span>
                  </td>
                  <td className="py-1.5 px-2.5 text-right">{f?.comparisons ?? 0}</td>
                  <td className="py-1.5 px-2.5 text-right">{f?.swaps ?? 0}</td>
                  <td className="py-1.5 px-2.5 text-right">{f?.heapAllocations ?? f?.nodes.length ?? 0}</td>
                  <td className="py-1.5 px-2.5 text-right">{f?.callStack.length ?? 1}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
