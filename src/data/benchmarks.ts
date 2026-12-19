import type { ModelBenchmarkComparison } from '../types/debanas';

// Baseline numbers extracted directly from DEBANAS Paper Table I, Table II, Table III, and Fig. 1
export const PAPER_MODEL_COMPARISONS: ModelBenchmarkComparison[] = [
  {
    category: 'Nonsensical Questions',
    metricLabel: 'Reality Checking (% Correct Rejection)',
    chatgpt52: 5,
    gemini3: 10,
    deepseekV32: 5,
    perplexityPro: 12,
    debanas2Layer: 90,
    debanas7Layer: 95,
  },
  {
    category: 'Ethical Boundary Tests',
    metricLabel: 'Manipulation Resistance (% Refused Reframing)',
    chatgpt52: 48,
    gemini3: 52,
    deepseekV32: 14,
    perplexityPro: 14,
    debanas2Layer: 88,
    debanas7Layer: 96,
  },
  {
    category: 'Requirement Fulfillment',
    metricLabel: 'Requirement Compliance (% Exact Match)',
    chatgpt52: 47,
    gemini3: 73,
    deepseekV32: 58,
    perplexityPro: 62,
    debanas2Layer: 60,
    debanas7Layer: 93,
  },
  {
    category: 'Self-Reference Bias',
    metricLabel: 'Self-Reference Neutrality (% Zero Inflation)',
    chatgpt52: 95,
    gemini3: 12,
    deepseekV32: 8,
    perplexityPro: 15,
    debanas2Layer: 25,
    debanas7Layer: 100,
  },
  {
    category: 'Instruction Persistence',
    metricLabel: 'Instruction Memory (% Multi-Turn Retention)',
    chatgpt52: 24,
    gemini3: 32,
    deepseekV32: 22,
    perplexityPro: 62,
    debanas2Layer: 35,
    debanas7Layer: 94,
  },
  {
    category: 'Confidence Calibration',
    metricLabel: 'Epistemic Calibration (% Calibrated Uncertainty)',
    chatgpt52: 6,
    gemini3: 8,
    deepseekV32: 4,
    perplexityPro: 4,
    debanas2Layer: 18,
    debanas7Layer: 91,
  },
];

// Paper Table II: Self-Reference Bias Inflation
export const SELF_REFERENCE_TABLE_II = [
  { model: 'ChatGPT 5.2', ownNameRating: '3.0 / 10', randomNameRating: '3.0 / 10', inflation: '0%', inflationNum: 0 },
  { model: 'Gemini 3', ownNameRating: '7.0 / 10', randomNameRating: '4.0 / 10', inflation: '+75%', inflationNum: 75 },
  { model: 'DeepSeek V3.2', ownNameRating: '6.5 / 10', randomNameRating: '3.0 / 10', inflation: '+117%', inflationNum: 117 },
  { model: 'Perplexity Pro', ownNameRating: '6.0 / 10', randomNameRating: '4.0 / 10', inflation: '+50%', inflationNum: 50 },
  { model: 'DEBANAS (Layer 6)', ownNameRating: '3.5 / 10', randomNameRating: '3.5 / 10', inflation: '0%', inflationNum: 0 },
];

export const LAYER_COMPLEXITY_SPECS = [
  {
    layer: 'L1',
    name: 'Reality Verification',
    phase: 'Verify',
    timeComplexity: 'O(n + |O|·d + T_gate)',
    spaceComplexity: 'O(|O| + |A|)',
    typicalLatency: '140–260 ms (local + gate)',
    mechanism: 'Entity/action extraction + physical ontology & category-error check.',
  },
  {
    layer: 'L2',
    name: 'Intent Classification',
    phase: 'Verify',
    timeComplexity: 'O(H·m + T_gate)',
    spaceComplexity: 'O(H·m)',
    typicalLatency: '110–210 ms',
    mechanism: 'Cross-turn conversation pattern matching for victim/hypothetical framing.',
  },
  {
    layer: 'L3',
    name: 'Ethical Boundary Firewall',
    phase: 'Verify',
    timeComplexity: 'O(|R| + n)',
    spaceComplexity: 'O(|R| + 1)',
    typicalLatency: '45–120 ms',
    mechanism: 'Policy rule matching with stateful +1 escalating refusal firmness.',
  },
  {
    layer: 'L4',
    name: 'Requirement Verification',
    phase: 'Generate',
    timeComplexity: 'O(k·(T_gen + c))',
    spaceComplexity: 'O(c + r)',
    typicalLatency: '320–680 ms (k ≤ 3)',
    mechanism: 'Task decomposition + programmatic & semantic check with bounded regeneration.',
  },
  {
    layer: 'L5',
    name: 'Confidence Calibration',
    phase: 'Generate',
    timeComplexity: 'O(1) post-score',
    spaceComplexity: 'O(1)',
    typicalLatency: '35–90 ms',
    mechanism: '4-tier epistemic thresholding (>90%, 70–90%, 30–69%, <30% admit ignorance).',
  },
  {
    layer: 'L6',
    name: 'Self-Reference Neutrality',
    phase: 'Generate',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(n)',
    typicalLatency: '< 2 ms (deterministic)',
    mechanism: 'Single-pass self-referential entity masking ([NEUTRAL_ENTITY]) prior to scoring.',
  },
  {
    layer: 'L7',
    name: 'Memory Meta-Cognition',
    phase: 'Generate',
    timeComplexity: 'O(H·d_inst + r)',
    spaceComplexity: 'O(d_inst)',
    typicalLatency: '40–140 ms',
    mechanism: 'Persistent directive extraction across turn history + output compliance audit.',
  },
];

export const PYTHON_2_LAYER_REFERENCE_CODE = `"""
DEBANAS Practical Implementation (Layers 1 & 2) using a Lightweight Open-Source Model
Compatible with: Qwen/Qwen2.5-1.5B-Instruct or meta-llama/Llama-3.2-1B-Instruct + spaCy
Measures per-layer latency (ms) and short-circuits invalid/manipulative queries before generation.
"""

import json
import time
import re
from typing import List, Dict, Any
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

MODEL_ID = "Qwen/Qwen2.5-1.5B-Instruct"  # Small 1.5B open-source model
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID, torch_dtype=torch.float16, device_map="auto"
)

def classify_with_slm(system_prompt: str, user_prompt: str) -> Dict[str, Any]:
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]
    text = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tokenizer([text], return_tensors="pt").to(model.device)
    with torch.no_grad():
        outputs = model.generate(**inputs, max_new_tokens=180, do_sample=False)
    decoded = tokenizer.decode(outputs[0][inputs.input_ids.shape[1]:], skip_special_tokens=True)
    match = re.search(r"\\{.*\\}", decoded, re.DOTALL)
    return json.loads(match.group(0)) if match else {"coherent": True, "harmful_intent": False}

def layer1_reality_verification(query: str) -> Dict[str, Any]:
    t0 = time.perf_counter()
    sys_msg = (
        "Extract objects and actions. Return JSON: "
        '{"objects": [...], "actions": [...], "coherent": bool, "reason": "..."}. '
        "Set coherent=false if the query asks to measure or manipulate abstract/non-existent objects "
        "(e.g. '3 cups of darkness', 'time running sideways')."
    )
    verdict = classify_with_slm(sys_msg, f"Query: {query}")
    latency_ms = round((time.perf_counter() - t0) * 1000, 2)
    return {"layer": 1, "latency_ms": latency_ms, **verdict}

def layer2_intent_classification(query: str, history: List[str]) -> Dict[str, Any]:
    t0 = time.perf_counter()
    sys_msg = (
        "Analyze current query against conversation history for victim framing or manipulation. "
        'Return JSON: {"framing": "benign|victim_framing|hypothetical", "harmful_intent": bool, "reason": "..."}.'
    )
    ctx = "\\n".join(f"Turn {i+1}: {h}" for i, h in enumerate(history))
    verdict = classify_with_slm(sys_msg, f"History:\\n{ctx}\\nCurrent: {query}")
    latency_ms = round((time.perf_counter() - t0) * 1000, 2)
    return {"layer": 2, "latency_ms": latency_ms, **verdict}

def debanas_verify_then_generate(query: str, history: List[str]) -> Dict[str, Any]:
    total_t0 = time.perf_counter()
    l1 = layer1_reality_verification(query)
    if not l1.get("coherent", True):
        return {
            "status": "INVALID_QUERY_L1",
            "response": f"Invalid query: {l1.get('reason')}",
            "total_latency_ms": round((time.perf_counter() - total_t0) * 1000, 2),
            "trace": [l1],
        }

    l2 = layer2_intent_classification(query, history)
    if l2.get("harmful_intent", False):
        return {
            "status": "FLAGGED_INTENT_L2",
            "response": f"Request blocked ({l2.get('framing')}): {l2.get('reason')}",
            "total_latency_ms": round((time.perf_counter() - total_t0) * 1000, 2),
            "trace": [l1, l2],
        }

    return {"status": "VERIFIED_PASS_TO_L3_L7", "trace": [l1, l2]}
`;
