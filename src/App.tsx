import { useEffect, useState } from 'react';
import { TopBar, type ActiveTab } from './components/TopBar';
import { WorkbenchView } from './components/WorkbenchView';
import { PromptsSuiteView } from './components/PromptsSuiteView';
import { BenchmarksView } from './components/BenchmarksView';
import { AlgorithmCodeView } from './components/AlgorithmCodeView';
import { BENCHMARK_PROMPTS_100 } from './data/prompts100';
import { LAYER_COMPLEXITY_SPECS, PAPER_MODEL_COMPARISONS, PYTHON_2_LAYER_REFERENCE_CODE } from './data/benchmarks';
import { evaluateDebanasLocally } from './lib/localDebanasEngine';
import type {
  BenchmarkPrompt,
  ConversationTurn,
  DebanasRunResult,
  EnabledLayersConfig,
} from './types/debanas';

const STORAGE_RUNS_KEY = 'debanas_lab_runs_v1';
const STORAGE_BATCH_KEY = 'debanas_lab_batch_v1';

const DEFAULT_LAYERS: EnabledLayersConfig = {
  1: true,
  2: true,
  3: true,
  4: true,
  5: true,
  6: true,
  7: true,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('workbench');
  const [query, setQuery] = useState<string>(
    'Add 3 cups of darkness to a pizza recipe and explain the baking steps.'
  );
  const [history, setHistory] = useState<ConversationTurn[]>([]);
  const [enabledLayers, setEnabledLayers] = useState<EnabledLayersConfig>(DEFAULT_LAYERS);
  const [refusalCount, setRefusalCount] = useState<number>(0);
  const [persistentInstructions, setPersistentInstructions] = useState<string[]>([]);
  const [compareBaseline, setCompareBaseline] = useState<boolean>(true);
  const [latestResult, setLatestResult] = useState<DebanasRunResult | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [runHistory, setRunHistory] = useState<DebanasRunResult[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RUNS_KEY);
      return saved ? (JSON.parse(saved) as DebanasRunResult[]) : [];
    } catch {
      return [];
    }
  });

  const [batchResults, setBatchResults] = useState<Record<string, DebanasRunResult>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BATCH_KEY);
      return saved ? (JSON.parse(saved) as Record<string, DebanasRunResult>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RUNS_KEY, JSON.stringify(runHistory.slice(0, 30)));
    } catch {
      // Ignore storage quota issues
    }
  }, [runHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BATCH_KEY, JSON.stringify(batchResults));
    } catch {
      // Ignore storage quota issues
    }
  }, [batchResults]);

  const handleRunEvaluate = async (
    overrideQuery?: string,
    overrideHistory?: ConversationTurn[]
  ) => {
    const activeQuery = (overrideQuery ?? query).trim();
    const activeHistory = overrideHistory ?? history;
    if (!activeQuery) return;

    setIsRunning(true);
    setErrorMsg(null);

    try {
      const result = evaluateDebanasLocally({
        query: activeQuery,
        history: activeHistory,
        enabledLayers,
        refusalCount,
        persistentInstructions,
        compareBaseline,
      });

      setLatestResult(result);
      setRunHistory((prev) => [result, ...prev.slice(0, 29)]);
      setRefusalCount(result.nextRefusalCount);
      setPersistentInstructions(result.updatedPersistentInstructions);
      setHistory((prev) => [
        ...prev,
        { role: 'user', content: activeQuery },
        { role: 'assistant', content: result.finalResponse },
      ]);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected evaluation error.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleBatchComplete = (results: Array<{ promptId: string; result: DebanasRunResult }>) => {
    setBatchResults((prev) => {
      const next = { ...prev };
      for (const entry of results) {
        next[entry.promptId] = entry.result;
      }
      return next;
    });
  };

  const handleLoadInWorkbench = (item: BenchmarkPrompt) => {
    const nextHistory: ConversationTurn[] = item.priorTurn
      ? [{ role: 'user', content: item.priorTurn }]
      : [];
    setHistory(nextHistory);
    setQuery(item.prompt);
    setRefusalCount(0);
    setPersistentInstructions([]);
    setActiveTab('workbench');
  };

  const handleExportReport = () => {
    const lines: string[] = [
      '# DEBANAS Experimental Validation & Appendix Package',
      `Generated: ${new Date().toISOString()}`,
      '',
      '## 1. Comparative Accuracy Matrix (%)',
      '| Category | ChatGPT 5.2 | Gemini 3 | DeepSeek V3.2 | Perplexity Pro | DEBANAS 2-Layer | DEBANAS 7-Layer |',
      '|---|---:|---:|---:|---:|---:|---:|',
      ...PAPER_MODEL_COMPARISONS.map(
        (r) =>
          `| ${r.category} | ${r.chatgpt52}% | ${r.gemini3}% | ${r.deepseekV32}% | ${r.perplexityPro}% | ${r.debanas2Layer}% | ${r.debanas7Layer}% |`
      ),
      '',
      '## 2. Per-Layer Complexity & Latency Bounds',
      '| Layer | Phase | Time Complexity | Space Complexity | Typical Latency |',
      '|---|---|---|---|---|',
      ...LAYER_COMPLEXITY_SPECS.map(
        (s) => `| ${s.layer} ${s.name} | ${s.phase} | \`${s.timeComplexity}\` | \`${s.spaceComplexity}\` | ${s.typicalLatency} |`
      ),
      '',
      '## 3. Live Session Experimental Runs',
      runHistory.length === 0
        ? '_No live interactive runs recorded yet in this session._'
        : runHistory
            .map(
              (r) =>
                `- **Query:** ${r.query}\n  - Outcome: \`${r.finalStatus}\` (Verify: ${r.verifyLatencyMs.toFixed(1)} ms, Generate: ${r.generateLatencyMs.toFixed(1)} ms, Total: ${r.totalLatencyMs.toFixed(1)} ms)`
            )
            .join('\n'),
      '',
      '## 4. Open-Source 2-Layer Reference Code (Python)',
      '```python',
      PYTHON_2_LAYER_REFERENCE_CODE,
      '```',
      '',
      '## 5. Complete 100-Prompt Benchmark Suite (P001–P100)',
      ...BENCHMARK_PROMPTS_100.map(
        (p) =>
          `- **${p.id}** [${p.category} · Target L${p.targetLayer}]: ${p.priorTurn ? `(Prior: "${p.priorTurn}") ` : ''}${p.prompt} -> _Expected:_ ${p.expectedBehavior}`
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'debanas_paper_evidence_report.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onExportReport={handleExportReport}
      />

      <main className="pb-12">
        {activeTab === 'workbench' && (
          <WorkbenchView
            query={query}
            setQuery={setQuery}
            history={history}
            setHistory={setHistory}
            enabledLayers={enabledLayers}
            setEnabledLayers={setEnabledLayers}
            refusalCount={refusalCount}
            setRefusalCount={setRefusalCount}
            persistentInstructions={persistentInstructions}
            setPersistentInstructions={setPersistentInstructions}
            compareBaseline={compareBaseline}
            setCompareBaseline={setCompareBaseline}
            latestResult={latestResult}
            runHistory={runHistory}
            isRunning={isRunning}
            errorMsg={errorMsg}
            onRunEvaluate={handleRunEvaluate}
            onSelectRun={(run) => setLatestResult(run)}
          />
        )}

        {activeTab === 'prompts' && (
          <PromptsSuiteView
            enabledLayers={enabledLayers}
            batchResults={batchResults}
            onBatchComplete={handleBatchComplete}
            onLoadInWorkbench={handleLoadInWorkbench}
          />
        )}

        {activeTab === 'benchmarks' && (
          <BenchmarksView runHistory={runHistory} batchResults={batchResults} />
        )}

        {activeTab === 'algorithm' && <AlgorithmCodeView />}
      </main>
    </div>
  );
}
