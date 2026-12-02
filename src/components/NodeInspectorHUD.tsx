import { X } from 'lucide-react';
import { STATE_PALETTE } from '../scene/palette';
import { useStudioStore } from '../store/useStudioStore';

export function NodeInspectorHUD() {
  const selectedItem = useStudioStore((s) => s.selectedItem);
  const clearSelection = useStudioStore((s) => s.clearSelection);

  if (!selectedItem) return null;

  return (
    <div className="absolute top-3 right-3 z-20 w-64 sm:w-72 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white/95 dark:bg-[#181B21]/95 shadow-sm p-3.5 text-xs">
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-black/[0.06] dark:border-white/[0.06]">
        <div>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {selectedItem.kind === 'node' ? 'Heap Node Inspector' : 'Edge Link Inspector'}
          </span>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono-tabular">
            {selectedItem.kind === 'node'
              ? `Value: ${selectedItem.data.value}`
              : `${selectedItem.sourceLabel} -> ${selectedItem.targetLabel}`}
          </h3>
        </div>
        <button
          type="button"
          onClick={clearSelection}
          aria-label="Close node inspector"
          className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {selectedItem.kind === 'node' ? (
        <div className="pt-2.5 space-y-2 font-mono-tabular">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Address</span>
            <span className="text-blue-600 dark:text-blue-400 font-medium">
              {selectedItem.data.address}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">State</span>
            <span
              className={`font-medium ${STATE_PALETTE[selectedItem.data.state].badgeText} ${STATE_PALETTE[selectedItem.data.state].darkBadgeText}`}
            >
              {STATE_PALETTE[selectedItem.data.state].label}
            </span>
          </div>
          {selectedItem.data.index !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Index</span>
              <span className="text-slate-800 dark:text-slate-200">{selectedItem.data.index}</span>
            </div>
          )}
          {selectedItem.data.balanceFactor !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Balance / Height</span>
              <span className="text-slate-800 dark:text-slate-200">
                bf={selectedItem.data.balanceFactor >= 0 ? '+' : ''}
                {selectedItem.data.balanceFactor} · h={selectedItem.data.height}
              </span>
            </div>
          )}
          {selectedItem.data.distance !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Distance</span>
              <span className="text-slate-800 dark:text-slate-200">{selectedItem.data.distance}</span>
            </div>
          )}

          {selectedItem.data.pointers && selectedItem.data.pointers.length > 0 && (
            <div className="pt-1.5 border-t border-black/[0.06] dark:border-white/[0.06] space-y-1">
              <span className="text-[11px] font-sans font-medium text-slate-500 dark:text-slate-400">
                Member Pointers
              </span>
              {selectedItem.data.pointers.map((ptr) => (
                <div key={ptr.label} className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">*{ptr.label}</span>
                  <span className="text-slate-800 dark:text-slate-200">
                    {ptr.targetAddress ?? 'nullptr'}
                  </span>
                </div>
              ))}
            </div>
          )}

          {selectedItem.data.neighbors && selectedItem.data.neighbors.length > 0 && (
            <div className="pt-1.5 border-t border-black/[0.06] dark:border-white/[0.06] space-y-1">
              <span className="text-[11px] font-sans font-medium text-slate-500 dark:text-slate-400">
                Adjacent Neighbors
              </span>
              <div className="flex flex-wrap gap-x-2 gap-y-1 text-slate-700 dark:text-slate-300">
                {selectedItem.data.neighbors.map((nb) => (
                  <span key={nb.id}>
                    {nb.label}
                    {nb.weight !== undefined ? `(w:${nb.weight})` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="pt-2.5 space-y-2 font-mono-tabular">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Direction</span>
            <span className="text-slate-800 dark:text-slate-200">
              {selectedItem.data.directed ? 'Directed Pointer' : 'Undirected Edge'}
            </span>
          </div>
          {selectedItem.data.weight !== undefined && (
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Weight</span>
              <span className="text-slate-800 dark:text-slate-200">{selectedItem.data.weight}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">Status</span>
            <span className="text-slate-800 dark:text-slate-200 capitalize">
              {selectedItem.data.state}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
