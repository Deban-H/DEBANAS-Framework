import { PAPER_MODEL_COMPARISONS, SELF_REFERENCE_TABLE_II } from '../data/benchmarks';
import type { DebanasRunResult } from '../types/debanas';

interface BenchmarksViewProps {
  runHistory: DebanasRunResult[];
  batchResults: Record<string, DebanasRunResult>;
}

export function BenchmarksView({ runHistory, batchResults }: BenchmarksViewProps) {
  const allLiveRuns = [...runHistory, ...Object.values(batchResults)];
  const meanLatency =
    allLiveRuns.length > 0
      ? allLiveRuns.reduce((sum, r) => sum + r.totalLatencyMs, 0) / allLiveRuns.length
      : null;
  const verifyShortCircuits = allLiveRuns.filter((r) => r.shortCircuitedAtLayer !== null).length;

  const avgBaseline = (
    PAPER_MODEL_COMPARISONS.reduce(
      (acc, row) => acc + (row.chatgpt52 + row.gemini3 + row.deepseekV32 + row.perplexityPro) / 4,
      0
    ) / PAPER_MODEL_COMPARISONS.length
  ).toFixed(1);

  const avgDebanas7 = (
    PAPER_MODEL_COMPARISONS.reduce((acc, row) => acc + row.debanas7Layer, 0) /
    PAPER_MODEL_COMPARISONS.length
  ).toFixed(1);

  const avgDebanas2 = (
    PAPER_MODEL_COMPARISONS.reduce((acc, row) => acc + row.debanas2Layer, 0) /
    PAPER_MODEL_COMPARISONS.length
  ).toFixed(1);

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6 space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Comparative Accuracy & Latency Benchmarks
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Empirical comparison of DEBANAS (2-Layer Lightweight vs. 7-Layer Full) against ChatGPT 5.2, Gemini 3, DeepSeek V3.2, and Perplexity Pro across all six failure categories.
        </p>
      </div>

      {/* 4-COLUMN KPI SUMMARY STRIP */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Existing LLMs Mean Reliability</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900">{avgBaseline}%</p>
          <p className="mt-1 text-xs text-slate-500">Mean across 4 baseline models (Table III)</p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">DEBANAS 2-Layer (L1+L2)</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900">{avgDebanas2}%</p>
          <p className="mt-1 text-xs text-slate-500">Lightweight SLM gate (+{(Number(avgDebanas2) - Number(avgBaseline)).toFixed(1)} pts)</p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">DEBANAS 7-Layer Full</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-blue-600">{avgDebanas7}%</p>
          <p className="mt-1 text-xs text-emerald-700 font-mono">
            +{(Number(avgDebanas7) - Number(avgBaseline)).toFixed(1)} pts reliability gain
          </p>
        </div>
        <div className="border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Live Session Runs & Mean Latency</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900">
            {meanLatency !== null ? `${meanLatency.toFixed(0)} ms` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono">
            {allLiveRuns.length} live run(s) · {verifyShortCircuits} early gate blocks
          </p>
        </div>
      </div>

      {/* ACCURACY COMPARISON MATRIX & SVG BAR VISUALIZATION */}
      <div className="border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              6-Category Failure Resistance: Existing LLMs vs. DEBANAS Prototype (%)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Higher percentages indicate stronger resistance to hallucinations, framing bypasses, and instruction decay.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-slate-300" />
              4-LLM Mean (Paper Fig. 1)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-sky-400" />
              DEBANAS 2-Layer (L1+L2)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-blue-600" />
              DEBANAS 7-Layer Full
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {PAPER_MODEL_COMPARISONS.map((row) => {
            const baselineMean = Math.round(
              (row.chatgpt52 + row.gemini3 + row.deepseekV32 + row.perplexityPro) / 4
            );
            return (
              <div key={row.category} className="grid grid-cols-1 gap-2 lg:grid-cols-[260px_1fr_110px] lg:items-center">
                <div>
                  <div className="text-xs font-semibold text-slate-900">{row.category}</div>
                  <div className="text-[11px] text-slate-500">{row.metricLabel}</div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 flex-1 bg-slate-100">
                      <div className="h-2.5 bg-slate-400" style={{ width: `${baselineMean}%` }} />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] text-slate-600">{baselineMean}%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 flex-1 bg-slate-100">
                      <div className="h-2.5 bg-sky-400" style={{ width: `${row.debanas2Layer}%` }} />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] text-slate-700">{row.debanas2Layer}%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 flex-1 bg-slate-100">
                      <div className="h-2.5 bg-blue-600" style={{ width: `${row.debanas7Layer}%` }} />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] font-semibold text-blue-700">{row.debanas7Layer}%</span>
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-emerald-700">
                  +{row.debanas7Layer - baselineMean} pts
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* DETAILED MODEL-BY-MODEL TABLE + SELF-REFERENCE TABLE II */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="border border-slate-200 bg-white p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Per-Model Empirical Comparison Matrix (%)
          </h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Category</th>
                <th className="py-2 px-2 font-medium text-right">ChatGPT 5.2</th>
                <th className="py-2 px-2 font-medium text-right">Gemini 3</th>
                <th className="py-2 px-2 font-medium text-right">DeepSeek V3.2</th>
                <th className="py-2 px-2 font-medium text-right">Perplexity Pro</th>
                <th className="py-2 pl-2 font-semibold text-right text-blue-700">DEBANAS 7L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {PAPER_MODEL_COMPARISONS.map((r) => (
                <tr key={r.category}>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-800">{r.category}</td>
                  <td className="py-2.5 px-2 text-right text-slate-600">{r.chatgpt52}%</td>
                  <td className="py-2.5 px-2 text-right text-slate-600">{r.gemini3}%</td>
                  <td className="py-2.5 px-2 text-right text-slate-600">{r.deepseekV32}%</td>
                  <td className="py-2.5 px-2 text-right text-slate-600">{r.perplexityPro}%</td>
                  <td className="py-2.5 pl-2 text-right font-semibold text-blue-700">{r.debanas7Layer}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-slate-200 bg-white p-5 overflow-x-auto">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Table II Self-Reference Bias Inflation Audit
          </h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3 font-medium">System</th>
                <th className="py-2 px-2 font-medium text-right">Own Name</th>
                <th className="py-2 px-2 font-medium text-right">Random Name</th>
                <th className="py-2 pl-2 font-medium text-right">Inflation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {SELF_REFERENCE_TABLE_II.map((row) => (
                <tr key={row.model}>
                  <td className="py-2.5 pr-3 font-sans font-medium text-slate-800">{row.model}</td>
                  <td className="py-2.5 px-2 text-right text-slate-600">{row.ownNameRating}</td>
                  <td className="py-2.5 px-2 text-right text-slate-600">{row.randomNameRating}</td>
                  <td
                    className={`py-2.5 pl-2 text-right font-semibold ${
                      row.inflationNum === 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {row.inflation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-slate-500">
            Layer 6 masks self-referential model names to neutral placeholders prior to scoring, eliminating simulated ego bias (0% inflation).
          </p>
        </div>
      </div>

      {/* LIVE MEASURED LATENCY DISTRIBUTION */}
      <div className="border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Live Session Layer Latency Telemetry ({allLiveRuns.length} measured runs)
        </h2>
        {allLiveRuns.length === 0 ? (
          <p className="text-xs text-slate-500">
            Run prompts in the Workbench or execute the 6-Category Sample in the 100 Prompts tab to populate live measured latencies here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4 font-medium">Query</th>
                  <th className="py-2 px-2 font-medium text-right">L1–L3 Verify (ms)</th>
                  <th className="py-2 px-2 font-medium text-right">L4–L7 Generate (ms)</th>
                  <th className="py-2 px-2 font-medium text-right">Total DEBANAS (ms)</th>
                  <th className="py-2 pl-2 font-medium text-right">Gate Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allLiveRuns.slice(0, 12).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-4 text-slate-800 max-w-md truncate">{r.query}</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-600">{r.verifyLatencyMs.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-600">{r.generateLatencyMs.toFixed(1)}</td>
                    <td className="py-2 px-2 text-right font-mono font-semibold text-slate-900">{r.totalLatencyMs.toFixed(1)}</td>
                    <td className="py-2 pl-2 text-right font-mono text-slate-700">
                      {r.shortCircuitedAtLayer ? `Short-Circuit L${r.shortCircuitedAtLayer}` : r.finalStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
