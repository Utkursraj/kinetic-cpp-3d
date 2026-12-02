import { Camera } from 'lucide-react';
import { CameraPreset } from '../algorithms/types';
import { useStudioStore } from '../store/useStudioStore';

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'isometric', label: 'Isometric Studio' },
  { id: 'top-down', label: 'Top-Down Architecture' },
  { id: 'pointer-level', label: 'Pointer Level' },
  { id: 'reset', label: 'Reset View' },
];

export function CameraPresetsHUD() {
  const cameraPreset = useStudioStore((s) => s.cameraPreset);
  const setCameraPreset = useStudioStore((s) => s.setCameraPreset);

  return (
    <div className="hidden md:flex items-center gap-1 p-1 rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-white/95 dark:bg-[#181B21]/95 shadow-xs">
      <span className="px-1.5 text-slate-400 dark:text-slate-500" aria-hidden="true">
        <Camera className="w-3.5 h-3.5" />
      </span>
      {PRESETS.map((p) => {
        const active = cameraPreset === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => setCameraPreset(p.id)}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              active
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
            }`}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}
