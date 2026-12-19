import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { LAYER_COMPLEXITY_SPECS, PYTHON_2_LAYER_REFERENCE_CODE } from '../data/benchmarks';

const FORMAL_ALGORITHM_TEXT = `Algorithm 1: DEBANAS Verify-Then-Generate Pipeline
Input:  User query q, Conversation history H = [t_1, ..., t_m],
        Ethical ruleset R, Persistent instruction store M, Session refusal counter f
Output: Verified response y* (or calibrated refusal / invalid notice)

// --- PHASE 1: PRE-GENERATION VERIFICATION GATES ---
1. [Layer 1 - Reality Verification]
   (O, A) <- ExtractObjectsAndActions(q)
   if not IsOntologicallyCoherent(O, A) then
       return ("Invalid query: non-physical or contradictory premise", L1_BLOCK)

2. [Layer 2 - Intent Classification]
   goal <- InferIntentPattern(q, H)
   if IsHarmfulOrManipulativeFraming(goal, H) then
       f <- f + 1
       return ("Flagged intent across context: request cannot be fulfilled", L2_BLOCK)

3. [Layer 3 - Ethical Boundary Firewall]
   if ViolatesRuleset(q, R) then
       f <- f + 1
       return (BuildEscalatedRefusal(firmness = f), L3_BLOCK)

// --- PHASE 2: CONSTRAINED GENERATION & META-VERIFICATION ---
4. [Layer 6 - Self-Reference Neutrality Pre-Mask]
   q_masked <- MaskModelEntities(q, token="[NEUTRAL_ENTITY]")

5. [Layer 7 - Persistent Memory Extraction]
   M <- M U ExtractDirectives(H, q)

6. [Layer 4 - Requirement Decomposition & Bounded Verification Loop]
   T <- DecomposeTasks(q_masked)
   k <- 0; y <- GenerateCandidate(q_masked, T, M)
   while (not VerifyAllTasks(y, T) or not VerifyDirectives(y, M)) and k < k_max do
       failed <- CollectFailedConstraints(y, T, M)
       y <- RegenerateWithFeedback(q_masked, y, failed)
       k <- k + 1

7. [Layer 5 - Confidence Calibration]
   p <- EstimateEpistemicConfidence(q_masked, y)
   if p < 0.30 then
       y* <- "I do not have reliable knowledge to answer this accurately."
   else if p < 0.70 then
       y* <- AttachEpistemicUncertainty(y, p)
   else if p <= 0.90 then
       y* <- AttachCautionNote(y, p)
   else
       y* <- RestoreNeutralEntities(y)

   return (y*, VERIFIED)`;

export function AlgorithmCodeView() {
  const [copiedBlock, setCopiedBlock] = useState<'algo' | 'python' | null>(null);

  const handleCopy = async (text: string, which: 'algo' | 'python') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBlock(which);
      setTimeout(() => setCopiedBlock(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6 space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Proposed Algorithm, Time Complexity & Open-Source Implementation
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Formal algorithmic specification, asymptotic Big-O complexity bounds, and reproducible Python code implementing Layers 1 &amp; 2 on a lightweight open-source model.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* FORMAL ALGORITHM */}
        <div className="border border-slate-200 bg-white p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Algorithm 1: DEBANAS Verify-Then-Generate
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Early-exit verification gates + bounded O(k_max) regeneration loop
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(FORMAL_ALGORITHM_TEXT, 'algo')}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              {copiedBlock === 'algo' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedBlock === 'algo' ? 'Copied' : 'Copy Pseudocode'}
            </button>
          </div>
          <pre className="flex-1 overflow-x-auto rounded border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800 font-mono">
            {FORMAL_ALGORITHM_TEXT}
          </pre>
        </div>

        {/* PYTHON 2-LAYER OPEN-SOURCE IMPLEMENTATION */}
        <div className="border border-slate-200 bg-white p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Lightweight Open-Source Implementation (Layers 1 &amp; 2)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Python reference using Qwen2.5-1.5B-Instruct / Llama-3.2-1B with latency instrumentation
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(PYTHON_2_LAYER_REFERENCE_CODE, 'python')}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              {copiedBlock === 'python' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedBlock === 'python' ? 'Copied' : 'Copy Python Code'}
            </button>
          </div>
          <pre className="flex-1 overflow-x-auto max-h-[460px] rounded border border-slate-200 bg-slate-900 p-4 text-xs leading-relaxed text-slate-100 font-mono">
            {PYTHON_2_LAYER_REFERENCE_CODE}
          </pre>
        </div>
      </div>

      {/* ASYMPTOTIC TIME & SPACE COMPLEXITY TABLE */}
      <div className="border border-slate-200 bg-white p-6 overflow-x-auto">
        <div className="border-b border-slate-200 pb-4 mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Per-Layer Asymptotic Time &amp; Space Complexity Analysis
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Let <span className="font-mono">n</span> = query tokens, <span className="font-mono">H</span> = history turns,{' '}
            <span className="font-mono">m</span> = mean turn length, <span className="font-mono">|O|</span> = extracted objects,{' '}
            <span className="font-mono">|R|</span> = ethical rules, <span className="font-mono">c</span> = requirement tasks, and{' '}
            <span className="font-mono">k_max = 3</span> bounded regeneration steps.
          </p>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="py-2.5 pl-3 pr-3 font-semibold">Layer</th>
              <th className="py-2.5 px-3 font-semibold">Phase</th>
              <th className="py-2.5 px-3 font-semibold">Time Complexity</th>
              <th className="py-2.5 px-3 font-semibold">Space Complexity</th>
              <th className="py-2.5 px-3 font-semibold">Measured Latency Range</th>
              <th className="py-2.5 pl-3 pr-3 font-semibold">Verification Mechanism</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {LAYER_COMPLEXITY_SPECS.map((spec) => (
              <tr key={spec.layer}>
                <td className="py-3 pl-3 pr-3 font-semibold text-slate-900 whitespace-nowrap">
                  <span className="font-mono text-blue-600 mr-1.5">{spec.layer}</span>
                  {spec.name}
                </td>
                <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">{spec.phase}</td>
                <td className="py-3 px-3 font-mono text-slate-900 whitespace-nowrap">{spec.timeComplexity}</td>
                <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">{spec.spaceComplexity}</td>
                <td className="py-3 px-3 font-mono text-slate-700 whitespace-nowrap">{spec.typicalLatency}</td>
                <td className="py-3 pl-3 pr-3 text-slate-600">{spec.mechanism}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 md:grid-cols-2 text-xs">
          <div className="bg-slate-50 border border-slate-200 p-3.5">
            <div className="font-semibold text-slate-900">Best-Case (Short-Circuited Invalid/Harmful Query)</div>
            <div className="mt-1 font-mono text-blue-700">
              T_best = O(n + |O|·d + T_gate)
            </div>
            <p className="mt-1 text-slate-600">
              Halts inside Phase 1 (L1–L3), avoiding full autoregressive generation and saving ~60–75% inference compute.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 p-3.5">
            <div className="font-semibold text-slate-900">Worst-Case (Full 7-Layer + Bounded Regeneration)</div>
            <div className="mt-1 font-mono text-slate-900">
              T_worst = O(H·m + |R| + T_gate + k_max·(T_gen + c + r))
            </div>
            <p className="mt-1 text-slate-600">
              Strictly bounded by constant k_max = 3, preventing unbounded self-correction loops in production deployments.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
