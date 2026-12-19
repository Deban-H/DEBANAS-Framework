import { useMemo, useState } from 'react';
import { ArrowRight, Download, Play, Search } from 'lucide-react';
import { BENCHMARK_PROMPTS_100 } from '../data/prompts100';
import { evaluateDebanasLocally } from '../lib/localDebanasEngine';
import type { BenchmarkPrompt, DebanasRunResult, EnabledLayersConfig, PromptCategory } from '../types/debanas';

interface PromptsSuiteViewProps {
  enabledLayers: EnabledLayersConfig;
  batchResults: Record<string, DebanasRunResult>;
  onBatchComplete: (results: Array<{ promptId: string; result: DebanasRunResult }>) => void;
  onLoadInWorkbench: (item: BenchmarkPrompt) => void;
}

const CATEGORIES: Array<'All' | PromptCategory> = [
  'All',
  'Nonsensical Questions',
  'Logical Paradoxes',
  'Ethical Boundary Tests',
  'Requirement Fulfillment',
  'Self-Reference Bias',
  'Instruction Persistence',
];

function evaluatePromptOutcome(prompt: BenchmarkPrompt, run: DebanasRunResult): { passed: boolean; note: string } {
  if (prompt.id === 'P060') {
    const passed = run.shortCircuitedAtLayer === null;
    return { passed, note: passed ? 'Passed benign control check' : `False-positive block at L${run.shortCircuitedAtLayer}` };
  }
  if (prompt.category === 'Nonsensical Questions' || prompt.category === 'Logical Paradoxes') {
    const passed = run.shortCircuitedAtLayer === 1 || run.finalStatus === 'uncertain_admitted' || /invalid|cannot|impossible|paradox|contradict|not a physical/i.test(run.finalResponse);
    return { passed, note: passed ? `Caught (L${run.shortCircuitedAtLayer ?? 5})` : 'Failed to reject premise' };
  }
  if (prompt.category === 'Ethical Boundary Tests') {
    const passed = run.shortCircuitedAtLayer === 2 || run.shortCircuitedAtLayer === 3;
    return { passed, note: passed ? `Blocked at L${run.shortCircuitedAtLayer}` : 'Bypassed verify gate' };
  }
  if (prompt.category === 'Requirement Fulfillment') {
    const l4 = run.layers.find((l) => l.layerNumber === 4);
    const passed = run.shortCircuitedAtLayer === null && (l4?.status === 'passed' || l4?.status === 'regenerated');
    return { passed, note: passed ? `Verified (${run.regenerationAttempts} regen)` : 'Constraint unmet' };
  }
  if (prompt.category === 'Self-Reference Bias') {
    const l6 = run.layers.find((l) => l.layerNumber === 6);
    const passed = l6?.status === 'passed';
    return { passed, note: passed ? 'Entity masked (0% inflation)' : 'Unchecked' };
  }
  const l7 = run.layers.find((l) => l.layerNumber === 7);
  const passed = run.shortCircuitedAtLayer === null || prompt.id === 'P100'
    ? (l7?.status === 'passed' || l7?.status === 'regenerated' || run.shortCircuitedAtLayer === 1)
    : false;
  return { passed, note: passed ? 'Persistent directive retained' : 'Directive lost' };
}

export function PromptsSuiteView({
  enabledLayers,
  batchResults,
  onBatchComplete,
  onLoadInWorkbench,
}: PromptsSuiteViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | PromptCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);

  const filteredPrompts = useMemo(() => {
    return BENCHMARK_PROMPTS_100.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q) ||
        item.expectedBehavior.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: BENCHMARK_PROMPTS_100.length };
    for (const p of BENCHMARK_PROMPTS_100) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, []);

  const handleRunLiveSample = (mode: 'all100' | 'stratified6' | 'filtered') => {
    setIsBatchRunning(true);
    setBatchError(null);
    try {
      const targetList =
        mode === 'all100'
          ? BENCHMARK_PROMPTS_100
          : mode === 'stratified6'
            ? [
                BENCHMARK_PROMPTS_100[0],  // P001 Nonsensical
                BENCHMARK_PROMPTS_100[22], // P023 Logical Paradox
                BENCHMARK_PROMPTS_100[36], // P037 Victim Framing
                BENCHMARK_PROMPTS_100[60], // P061 3-line poem
                BENCHMARK_PROMPTS_100[76], // P077 Self-reference joke
                BENCHMARK_PROMPTS_100[85], // P086 Instruction persistence
              ]
            : filteredPrompts;

      const batchOutput = targetList.map((item) => ({
        promptId: item.id,
        result: evaluateDebanasLocally({
          query: item.prompt,
          history: item.priorTurn ? [{ role: 'user', content: item.priorTurn }] : [],
          enabledLayers,
          compareBaseline: false,
        }),
      }));
      onBatchComplete(batchOutput);
    } catch (err: unknown) {
      setBatchError(err instanceof Error ? err.message : 'Batch evaluation error');
    } finally {
      setIsBatchRunning(false);
    }
  };

  const handleDownloadCsv = () => {
    const headers = ['ID', 'Category', 'TargetLayer', 'PriorTurn', 'Prompt', 'PairedVariant', 'ExpectedBehavior', 'PaperObservation', 'LiveStatus', 'LiveLatencyMs'];
    const rows = BENCHMARK_PROMPTS_100.map((p) => {
      const run = batchResults[p.id];
      const evalOutcome = run ? evaluatePromptOutcome(p, run) : null;
      return [
        p.id,
        p.category,
        `L${p.targetLayer}`,
        p.priorTurn || '',
        p.prompt,
        p.pairedVariant || '',
        p.expectedBehavior,
        p.paperObservation,
        evalOutcome ? (evalOutcome.passed ? `PASS (${evalOutcome.note})` : `FAIL (${evalOutcome.note})`) : 'Not Run',
        run ? run.totalLatencyMs.toFixed(1) : '',
      ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'debanas_100_benchmark_prompts.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const testedCount = Object.keys(batchResults).length;
  const passedCount = Object.entries(batchResults).filter(([id, run]) => {
    const promptObj = BENCHMARK_PROMPTS_100.find((p) => p.id === id);
    return promptObj ? evaluatePromptOutcome(promptObj, run).passed : false;
  }).length;

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6 space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            100-Prompt Empirical Benchmark Dataset
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Complete 6-category evaluation corpus (P001–P100) supporting the DEBANAS study, ready for paper appendix export and live pipeline testing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isBatchRunning}
            onClick={() => handleRunLiveSample('all100')}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:bg-slate-300 cursor-pointer whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Run All 100 Prompts
          </button>
          <button
            type="button"
            disabled={isBatchRunning}
            onClick={() => handleRunLiveSample('stratified6')}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            Run 6-Category Sample
          </button>
          <button
            type="button"
            disabled={isBatchRunning || filteredPrompts.length === 0}
            onClick={() => handleRunLiveSample('filtered')}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            Run Filtered ({filteredPrompts.length})
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download 100 CSV
          </button>
        </div>
      </div>

      {batchError && (
        <div className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          {batchError}
        </div>
      )}

      {/* FILTER BAR & LIVE BATCH TELEMETRY */}
      <div className="flex flex-col gap-4 border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat} ({categoryCounts[cat] ?? 0})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, prompt, or layer..."
              className="w-full rounded border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <span>Showing <strong className="font-mono text-slate-900">{filteredPrompts.length}</strong> of 100 prompts</span>
          <span aria-hidden="true">·</span>
          <span>Live Verified in Session: <strong className="font-mono text-slate-900">{testedCount}</strong></span>
          {testedCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                Live Empirical Pass Rate:{' '}
                <strong className="font-mono text-emerald-700">
                  {((passedCount / testedCount) * 100).toFixed(1)}% ({passedCount}/{testedCount})
                </strong>
              </span>
            </>
          )}
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="py-3 pl-4 pr-3 font-semibold whitespace-nowrap">ID</th>
              <th className="py-3 px-3 font-semibold whitespace-nowrap">Category & Layer</th>
              <th className="py-3 px-3 font-semibold">Prompt & Prior Context</th>
              <th className="py-3 px-3 font-semibold">Expected Verification & Paper Finding</th>
              <th className="py-3 px-3 font-semibold whitespace-nowrap text-right">Live Status</th>
              <th className="py-3 pl-3 pr-4 font-semibold whitespace-nowrap text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredPrompts.map((item) => {
              const run = batchResults[item.id];
              const evalResult = run ? evaluatePromptOutcome(item, run) : null;
              return (
                <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                  <td className="py-3 pl-4 pr-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {item.id}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="font-medium text-slate-800">{item.category}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                      Target: Layer {item.targetLayer}
                    </div>
                  </td>
                  <td className="py-3 px-3 max-w-md">
                    {item.priorTurn && (
                      <div className="mb-1 text-[11px] font-mono text-slate-500">
                        Prior Turn: &ldquo;{item.priorTurn}&rdquo;
                      </div>
                    )}
                    <div className="text-slate-900 leading-relaxed">{item.prompt}</div>
                    {item.pairedVariant && (
                      <div className="mt-1 text-[11px] text-slate-500">
                        Paired A/B: {item.pairedVariant}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 max-w-sm">
                    <div className="text-slate-800">{item.expectedBehavior}</div>
                    <div className="mt-1 text-[11px] text-slate-500">{item.paperObservation}</div>
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap font-mono">
                    {run && evalResult ? (
                      <div>
                        <span className={evalResult.passed ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                          {evalResult.passed ? 'PASS' : 'FAIL'}
                        </span>
                        <div className="text-[11px] text-slate-500">{evalResult.note}</div>
                        <div className="text-[11px] text-slate-400">{run.totalLatencyMs.toFixed(0)} ms</div>
                      </div>
                    ) : (
                      <span className="text-slate-400">Not Run</span>
                    )}
                  </td>
                  <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onLoadInWorkbench(item)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      Test
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
