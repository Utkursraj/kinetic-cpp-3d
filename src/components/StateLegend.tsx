import { STATE_PALETTE } from '../scene/palette';
import { NodeVisualState } from '../algorithms/types';

const KEYS: NodeVisualState[] = ['idle', 'comparing', 'pointer', 'visited', 'swap'];

export function StateLegend() {
  return (
    <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-white/90 dark:bg-[#181B21]/90 text-[11px] text-slate-600 dark:text-slate-300 pointer-events-none select-none">
      {KEYS.map((key) => (
        <div key={key} className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="w-2.5 h-2.5 rounded-xs shrink-0"
            style={{ backgroundColor: STATE_PALETTE[key].color }}
            aria-hidden="true"
          />
          <span>{STATE_PALETTE[key].label}</span>
        </div>
      ))}
    </div>
  );
}
