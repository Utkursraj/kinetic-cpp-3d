import Editor, { OnMount } from '@monaco-editor/react';
import { AlertTriangle, Play, RotateCcw, X } from 'lucide-react';
import type { editor as MonacoEditorNS } from 'monaco-editor';
import { useEffect, useRef } from 'react';
import { ALGORITHMS } from '../algorithms';
import { useStudioStore } from '../store/useStudioStore';

export function CppInspectorPanel() {
  const theme = useStudioStore((s) => s.theme);
  const inspectorOpen = useStudioStore((s) => s.inspectorOpen);
  const setInspectorOpen = useStudioStore((s) => s.setInspectorOpen);
  const algorithmId = useStudioStore((s) => s.algorithmId);
  const mode = useStudioStore((s) => s.mode);
  const setMode = useStudioStore((s) => s.setMode);
  const editorCode = useStudioStore((s) => s.editorCode);
  const cppCode = useStudioStore((s) => s.cppCode);
  const setEditorCode = useStudioStore((s) => s.setEditorCode);
  const compileEditorCode = useStudioStore((s) => s.compileEditorCode);
  const loadBugPreset = useStudioStore((s) => s.loadBugPreset);
  const diagnostic = useStudioStore((s) => s.diagnostic);

  const frames = useStudioStore((s) => s.frames);
  const currentStep = useStudioStore((s) => s.currentStep);
  const inspectorTab = useStudioStore((s) => s.inspectorTab);
  const setInspectorTab = useStudioStore((s) => s.setInspectorTab);

  const editorRef = useRef<MonacoEditorNS.IStandaloneCodeEditor | null>(null);
  const decorationsRef = useRef<MonacoEditorNS.IEditorDecorationsCollection | null>(null);

  const algoDef = ALGORITHMS[algorithmId];
  const frame = frames[currentStep] ?? frames[0];
  const activeError = frame?.error ?? diagnostic;
  const isDirty = editorCode !== cppCode;

  const handleEditorMount: OnMount = (editor) => {
    editorRef.current = editor;
    decorationsRef.current = editor.createDecorationsCollection([]);
  };

  useEffect(() => {
    const editor = editorRef.current;
    const collection = decorationsRef.current;
    if (!editor || !collection) return;

    const line = frame?.lineHighlight ?? 1;
    const isErrLine = !!activeError && activeError.line === line;

    collection.set([
      {
        range: {
          startLineNumber: line,
          startColumn: 1,
          endLineNumber: line,
          endColumn: 1,
        },
        options: {
          isWholeLine: true,
          className: isErrLine ? 'kinetic-error-line' : 'kinetic-active-line',
          linesDecorationsClassName: isErrLine ? 'kinetic-error-glyph' : 'kinetic-active-glyph',
        },
      },
    ]);
    editor.revealLineInCenterIfOutsideViewport(line);
  }, [frame?.lineHighlight, activeError, inspectorTab, editorCode]);

  if (!inspectorOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/30 z-30 lg:hidden"
        onClick={() => setInspectorOpen(false)}
        aria-hidden="true"
      />

      <aside className="fixed lg:static top-13 bottom-0 right-0 w-[92vw] max-w-md lg:w-[420px] xl:w-[450px] shrink-0 bg-white dark:bg-[#161920] border-l border-black/[0.08] dark:border-white/[0.08] z-40 lg:z-10 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {algoDef.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {algoDef.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInspectorOpen(false)}
            aria-label="Close inspector"
            className="lg:hidden h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher & Live Counters */}
        <div className="px-4 py-2 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-white/[0.02]">
          {algoDef.supportsModes.length > 1 ? (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/75 dark:bg-white/[0.06]">
              {algoDef.supportsModes.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                    mode === m
                      ? 'bg-white dark:bg-[#232834] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {m} C++
                </button>
              ))}
            </div>
          ) : (
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              C++17 · {mode}
            </span>
          )}

          <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-600 dark:text-slate-300">
            <span>Cmp {frame?.comparisons ?? 0}</span>
            <span aria-hidden="true">·</span>
            <span>Ops {frame?.swaps ?? 0}</span>
            <span aria-hidden="true">·</span>
            <span>Heap {frame?.heapAllocations ?? frame?.nodes.length ?? 0}</span>
          </div>
        </div>

        {/* Diagnostic Error / Leak Alert OR Step Explanation */}
        {activeError ? (
          <div className="px-4 py-2.5 border-b border-red-500/25 bg-red-50 dark:bg-red-950/35 text-red-800 dark:text-red-200">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular font-semibold mb-0.5">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                <span>{activeError.kind.toUpperCase()}</span>
              </span>
              <span>Line {activeError.line}</span>
            </div>
            <p className="text-xs leading-snug">{activeError.message}</p>
          </div>
        ) : (
          <div className="px-4 py-2.5 border-b border-black/[0.06] dark:border-white/[0.06] bg-blue-50/60 dark:bg-blue-950/20">
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-blue-700 dark:text-blue-400 mb-0.5">
              <span>
                Step {(frame?.stepIndex ?? 0) + 1} / {frames.length}
              </span>
              <span>Line {frame?.lineHighlight ?? 1}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
              {frame?.explanation}
            </p>
          </div>
        )}

        {/* Inspector Tabs */}
        <div className="px-4 pt-2 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-2">
          <div className="flex items-center gap-4 text-xs font-medium">
            {(
              [
                { id: 'code', label: 'Live C++ Lab' },
                { id: 'memory', label: 'Stack & Heap' },
                { id: 'stack', label: 'Call Frames' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInspectorTab(tab.id)}
                className={`pb-2 border-b-2 transition-colors whitespace-nowrap ${
                  inspectorTab === tab.id
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {inspectorTab === 'code' && (
            <>
              {/* Editor Compile & Bug Lab Toolbar */}
              <div className="px-3 py-2 border-b border-black/[0.06] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 dark:bg-white/[0.02]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={compileEditorCode}
                    className={`h-8 px-3 inline-flex items-center gap-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      isDirty
                        ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                        : 'bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white'
                    }`}
                  >
                    <Play className="w-3 h-3" />
                    <span>Compile & Trace in 3D</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => loadBugPreset('normal')}
                    title="Reset to canonical C++"
                    aria-label="Reset C++ code"
                    className="h-8 px-2 inline-flex items-center gap-1 rounded-md border border-black/[0.08] dark:border-white/[0.1] text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                {/* Quick Bug Injection Triggers */}
                <div className="flex items-center gap-1 text-[10px]">
                  <span className="text-slate-400 dark:text-slate-500 mr-0.5">Test:</span>
                  <button
                    type="button"
                    onClick={() => loadBugPreset('memory-leak')}
                    className="px-1.5 py-1 rounded border border-red-500/25 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium"
                  >
                    Leak
                  </button>
                  <button
                    type="button"
                    onClick={() => loadBugPreset('null-deref')}
                    className="px-1.5 py-1 rounded border border-red-500/25 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium"
                  >
                    NullPtr
                  </button>
                  <button
                    type="button"
                    onClick={() => loadBugPreset('infinite-loop')}
                    className="px-1.5 py-1 rounded border border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 font-medium"
                  >
                    InfLoop
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0">
                <Editor
                  height="100%"
                  defaultLanguage="cpp"
                  language="cpp"
                  theme={theme === 'dark' ? 'vs-dark' : 'vs'}
                  value={editorCode}
                  onChange={(val) => setEditorCode(val ?? '')}
                  onMount={handleEditorMount}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 12,
                    lineHeight: 20,
                    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    padding: { top: 10, bottom: 10 },
                    lineNumbersMinChars: 3,
                    glyphMargin: true,
                    folding: false,
                    renderLineHighlight: 'none',
                  }}
                />
              </div>
            </>
          )}

          {inspectorTab === 'memory' && (
            <div className="p-4 space-y-5 overflow-y-auto flex-1">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                  Stack Pointer Bindings
                </h3>
                <div className="border border-black/[0.08] dark:border-white/[0.08] rounded-lg overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                  {(frame?.variables ?? []).map((v) => (
                    <div
                      key={v.name}
                      className="px-3 py-2 flex items-center justify-between gap-2 text-xs font-mono-tabular"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-slate-400 dark:text-slate-500">{v.type}</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {v.name}
                        </span>
                      </div>
                      <span className="text-blue-600 dark:text-blue-400 truncate">{v.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {frame?.queueOrStackView && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    {frame.queueOrStackView.label}
                  </h3>
                  <div className="p-3 rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] font-mono-tabular text-xs text-slate-700 dark:text-slate-300">
                    {frame.queueOrStackView.items.length > 0
                      ? `[ ${frame.queueOrStackView.items.join(', ')} ]`
                      : '[ empty ]'}
                  </div>
                </div>
              )}

              {frame && frame.nodes.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Heap Allocations
                  </h3>
                  <div className="border border-black/[0.08] dark:border-white/[0.08] rounded-lg overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                    {frame.nodes.slice(0, 12).map((n) => (
                      <div
                        key={n.id}
                        className="px-3 py-1.5 flex items-center justify-between text-[11px] font-mono-tabular"
                      >
                        <span
                          className={
                            n.leaked
                              ? 'text-red-600 dark:text-red-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {n.leaked ? `LEAKED ${n.address}` : n.address}
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          val={n.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {inspectorTab === 'stack' && (
            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Active Call Frames
              </h3>
              {(frame?.callStack ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">No active frames.</p>
              ) : (
                <div className="space-y-2">
                  {[...(frame?.callStack ?? [])].reverse().map((cf) => (
                    <div
                      key={cf.id}
                      className="p-3 rounded-lg border border-black/[0.08] dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] font-mono-tabular text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {cf.fn}({cf.args})
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            cf.state === 'active'
                              ? 'text-blue-600 dark:text-blue-400'
                              : cf.state === 'returned'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {cf.state}
                          {cf.returnVal ? ` -> ${cf.returnVal}` : ''}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Depth {cf.depth}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
