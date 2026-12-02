import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CameraPreset } from '../algorithms/types';
import { useStudioStore } from '../store/useStudioStore';
import { DPGrid3D } from './DPGrid3D';
import { Graph3D } from './Graph3D';
import { LinkedList3D } from './LinkedList3D';
import { RaceScene3D } from './RaceScene3D';
import { StackMemoryColumn3D } from './StackMemoryColumn3D';
import { StackQueue3D } from './StackQueue3D';
import { TreeHeap3D } from './TreeHeap3D';

const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

function StudioEnvironment({ theme }: { theme: 'light' | 'dark' }) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();
    return () => {
      envTexture.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);

  const bgColor = theme === 'dark' ? '#111317' : '#F6F7F9';
  const gridMain = theme === 'dark' ? '#252B36' : '#DCE2EC';
  const gridSub = theme === 'dark' ? '#191D25' : '#E9EEF5';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[bgColor, 22, 52]} />

      <hemisphereLight args={['#E0F2FE', theme === 'dark' ? '#1E293B' : '#CBD5E1', 0.85]} />
      <directionalLight
        position={[8, 12, 9]}
        intensity={1.35}
        color="#FFF8F0"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-9, 5, -7]} intensity={0.65} color="#DBEAFE" />

      <mesh position={[0, -3.45, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={bgColor} roughness={0.9} metalness={0.05} />
      </mesh>
      <gridHelper args={[56, 56, gridMain, gridSub]} position={[0, -3.42, 0]} />
    </>
  );
}

function getPresetPose(
  preset: CameraPreset,
  raceMode: boolean,
  isMobile: boolean
): { pos: [number, number, number]; target: [number, number, number] } {
  const distScale = isMobile ? 1.24 : 1.0;
  if (preset === 'top-down') {
    return {
      pos: [raceMode ? 0 : -1.2, (raceMode ? 18 : 13.5) * distScale, 0.01],
      target: [raceMode ? 0 : -1.2, 0, 0],
    };
  }
  if (preset === 'pointer-level') {
    return {
      pos: [raceMode ? 0 : -1.5, 0.3, (raceMode ? 15.5 : 10.5) * distScale],
      target: [raceMode ? 0 : -1.2, 0.1, 0],
    };
  }
  // 'isometric' or 'reset'
  if (raceMode) {
    return {
      pos: [0, 4.4 * distScale, 17.5 * distScale],
      target: [0, 0, 0],
    };
  }
  return {
    pos: [-1.4, 2.8 * distScale, 12.8 * distScale],
    target: [-1.2, 0, 0],
  };
}

function CameraRig({ isMobile }: { isMobile: boolean }) {
  const controlsRef = useRef<CameraControlsImpl>(null);
  const cameraFocusTarget = useStudioStore((s) => s.cameraFocusTarget);
  const clearCameraFocus = useStudioStore((s) => s.clearCameraFocus);
  const cameraPreset = useStudioStore((s) => s.cameraPreset);
  const cameraPresetNonce = useStudioStore((s) => s.cameraPresetNonce);
  const raceMode = useStudioStore((s) => s.raceMode);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const { pos, target } = getPresetPose(cameraPreset, raceMode, isMobile);
    controls.setLookAt(pos[0], pos[1], pos[2], target[0], target[1], target[2], true);
  }, [cameraPreset, cameraPresetNonce, raceMode, isMobile]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls || !cameraFocusTarget) return;
    const [tx, ty, tz] = cameraFocusTarget;
    controls.setLookAt(tx + 0.8, ty + 1.6, tz + 7.2, tx, ty, tz, true);
  }, [cameraFocusTarget]);

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      smoothTime={0.32}
      dampingFactor={isSoftwareGl ? 1 : 0.12}
      minDistance={3.5}
      maxDistance={32}
      maxPolarAngle={Math.PI * 0.56}
      truckSpeed={isMobile ? 0 : 1}
      onStart={() => {
        if (cameraFocusTarget) clearCameraFocus();
      }}
    />
  );
}

export function SceneCanvas() {
  const theme = useStudioStore((s) => s.theme);
  const algorithmId = useStudioStore((s) => s.algorithmId);
  const frames = useStudioStore((s) => s.frames);
  const currentStep = useStudioStore((s) => s.currentStep);
  const raceMode = useStudioStore((s) => s.raceMode);
  const raceRun = useStudioStore((s) => s.raceRun);
  const raceStep = useStudioStore((s) => s.raceStep);
  const clearSelection = useStudioStore((s) => s.clearSelection);

  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const frame = frames[currentStep] ?? frames[0];

  // Shift heap stage slightly right so the left 3D Call-Stack Column has clear breathing room
  const heapOffsetX = 1.2;

  const activeStructure = useMemo(() => {
    if (!frame) return null;
    if (algorithmId === 'singly-reverse' || algorithmId === 'doubly-linked') {
      return <LinkedList3D frame={frame} theme={theme} />;
    }
    if (algorithmId === 'stack-tower' || algorithmId === 'circular-queue') {
      return <StackQueue3D algorithmId={algorithmId} frame={frame} theme={theme} />;
    }
    if (algorithmId === 'bst-ops' || algorithmId === 'avl-rotations' || algorithmId === 'max-heap') {
      return <TreeHeap3D frame={frame} theme={theme} />;
    }
    if (
      algorithmId === 'graph-bfs' ||
      algorithmId === 'graph-dfs' ||
      algorithmId === 'graph-dijkstra' ||
      algorithmId === 'graph-kruskal'
    ) {
      return <Graph3D frame={frame} theme={theme} />;
    }
    return <DPGrid3D frame={frame} theme={theme} />;
  }, [algorithmId, frame, theme]);

  if (contextLost) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#F6F7F9] dark:bg-[#111317] text-slate-700 dark:text-slate-300 p-6 text-center">
        <p className="text-sm font-semibold">3D WebGL context paused</p>
        <p className="text-xs text-slate-500 mt-1">Waiting for GPU context restoration…</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={[1, isSoftwareGl ? 1 : 2]}
        camera={{
          position: [-1.4, 2.8, isMobile ? 15.8 : 12.8],
          fov: 44,
          near: 0.1,
          far: 120,
        }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onPointerMissed={() => clearSelection()}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setContextLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            setContextLost(false);
          });
        }}
      >
        <StudioEnvironment theme={theme} />
        <CameraRig isMobile={isMobile} />

        {raceMode ? (
          <RaceScene3D
            raceRun={raceRun}
            raceStep={raceStep}
            theme={theme}
            onFocusLane={(pos) => useStudioStore.setState({ cameraFocusTarget: pos })}
          />
        ) : (
          frame && (
            <group>
              <StackMemoryColumn3D
                frame={frame}
                theme={theme}
                heapOffsetX={heapOffsetX}
                onFocusPosition={(pos) => useStudioStore.setState({ cameraFocusTarget: pos })}
              />
              <group position={[heapOffsetX, 0, 0]}>{activeStructure}</group>
            </group>
          )
        )}
      </Canvas>
    </div>
  );
}
