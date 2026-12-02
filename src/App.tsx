import { useEffect } from 'react';
import { CameraPresetsHUD } from './components/CameraPresetsHUD';
import { ComplexityDrawer } from './components/ComplexityDrawer';
import { CppInspectorPanel } from './components/CppInspectorPanel';
import { CurriculumSidebar } from './components/CurriculumSidebar';
import { CustomInputModal } from './components/CustomInputModal';
import { NodeInspectorHUD } from './components/NodeInspectorHUD';
import { PlaybackDock } from './components/PlaybackDock';
import { RaceComparisonHUD } from './components/RaceComparisonHUD';
import { StateLegend } from './components/StateLegend';
import { TopBar } from './components/TopBar';
import { SceneCanvas } from './scene/SceneCanvas';
import { useStudioStore } from './store/useStudioStore';

export default function App() {
  const raceMode = useStudioStore((s) => s.raceMode);
  const setSidebarOpen = useStudioStore((s) => s.setSidebarOpen);
  const setInspectorOpen = useStudioStore((s) => s.setInspectorOpen);

  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
      setInspectorOpen(false);
    }
  }, [setSidebarOpen, setInspectorOpen]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F6F7F9] dark:bg-[#111317] text-slate-900 dark:text-slate-100">
      <TopBar />

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {!raceMode && <CurriculumSidebar />}

        {/* Central 3D WebGL Viewport */}
        <main className="flex-1 min-w-0 h-full relative overflow-hidden">
          <SceneCanvas />

          {raceMode ? (
            <RaceComparisonHUD />
          ) : (
            <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5 pointer-events-none">
              <StateLegend />
              <div className="pointer-events-auto">
                <CameraPresetsHUD />
              </div>
            </div>
          )}

          {raceMode && (
            <div className="absolute bottom-24 right-3 z-10 pointer-events-auto hidden md:block">
              <CameraPresetsHUD />
            </div>
          )}

          <NodeInspectorHUD />
          <PlaybackDock />
        </main>

        {!raceMode && <CppInspectorPanel />}
      </div>

      <CustomInputModal />
      <ComplexityDrawer />
    </div>
  );
}
