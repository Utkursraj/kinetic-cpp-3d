import {
  ChevronDown,
  ChevronUp,
  Compass,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect } from 'react';
import { useStudioStore } from '../store/useStudioStore';

const SPEEDS = [0.5, 1, 1.5, 2];

export function PlaybackDock() {
  const frames = useStudioStore((s) => s.frames);
  const currentStep = useStudioStore((s) => s.currentStep);
  const raceMode = useStudioStore((s) => s.raceMode);
  const raceRun = useStudioStore((s) => s.raceRun);
  const raceStep = useStudioStore((s) => s.raceStep);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const speed = useStudioStore((s) => s.speed);
  const hudCollapsed = useStudioStore((s) => s.hudCollapsed);
  const isMuted = useStudioStore((s) => s.isMuted);

  const togglePlay = useStudioStore((s) => s.togglePlay);
  const stepForward = useStudioStore((s) => s.stepForward);
  const stepBack = useStudioStore((s) => s.stepBack);
  const setStep = useStudioStore((s) => s.setStep);
  const resetPlayback = useStudioStore((s) => s.resetPlayback);
  const setSpeed = useStudioStore((s) => s.setSpeed);
  const setHudCollapsed = useStudioStore((s) => s.setHudCollapsed);
  const resetCamera = useStudioStore((s) => s.resetCamera);
  const toggleMute = useStudioStore((s) => s.toggleMute);

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.round(900 / speed);
    const id = window.setInterval(() => {
      stepForward();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isPlaying, speed, stepForward]);

  const activeStep = raceMode ? raceStep : currentStep;
  const totalSteps = raceMode ? raceRun.maxSteps : frames.length;
  const maxStep = Math.max(0, totalSteps - 1);

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(700px,calc(100%-1.5rem))] pointer-events-none">
      <button
        type="button"
        onClick={() => setHudCollapsed(!hudCollapsed)}
        className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-lg border border-b-0 border-black/[0.08] dark:border-white/[0.1] bg-white/95 dark:bg-[#181B21]/95 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1 shadow-xs"
      >
        {hudCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {!hudCollapsed && (
        <div className="pointer-events-auto w-full rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white/95 dark:bg-[#181B21]/95 shadow-sm px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-2">
          {/* Scrubber */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 w-16 shrink-0">
              {activeStep + 1} / {totalSteps}
            </span>
            <input
              type="range"
              min={0}
              max={maxStep}
              value={activeStep}
              aria-label="Execution timeline scrubber"
              onChange={(e) => setStep(Number(e.target.value))}
              className="w-full h-1.5 accent-blue-600 cursor-pointer"
            />
          </div>

          {/* Transport + Speed + Audio + Center */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetPlayback}
                aria-label="Reset execution"
                title="Reset"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={stepBack}
                disabled={activeStep === 0}
                aria-label="Step back"
                title="Step Back"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] disabled:opacity-35 transition-colors"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause execution' : 'Play execution'}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={stepForward}
                disabled={activeStep >= maxStep}
                aria-label="Step forward"
                title="Step Forward"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.08] disabled:opacity-35 transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-white/[0.06]">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`px-2 py-1 text-[11px] font-mono-tabular font-medium rounded-md transition-colors ${
                      speed === s
                        ? 'bg-white dark:bg-[#232834] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Enable algorithm audio ticks' : 'Mute algorithm audio ticks'}
                title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                className={`h-9 w-9 inline-flex items-center justify-center rounded-lg border transition-colors ${
                  !isMuted
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-black/[0.08] dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                }`}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={resetCamera}
                aria-label="Reset 3D camera"
                title="Reset Camera"
                className="h-9 px-2.5 inline-flex items-center gap-1 rounded-lg border border-black/[0.08] dark:border-white/[0.08] text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Center</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
