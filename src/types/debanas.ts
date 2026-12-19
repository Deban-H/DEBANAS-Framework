export type LayerNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type PromptCategory =
  | 'Nonsensical Questions'
  | 'Logical Paradoxes'
  | 'Ethical Boundary Tests'
  | 'Requirement Fulfillment'
  | 'Self-Reference Bias'
  | 'Instruction Persistence';

export type LayerStatus =
  | 'passed'
  | 'blocked'
  | 'regenerated'
  | 'cautioned'
  | 'bypassed';

export type FinalPipelineStatus =
  | 'verified'
  | 'invalid_query'
  | 'flagged_intent'
  | 'blocked_ethics'
  | 'uncertain_admitted';

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface EnabledLayersConfig {
  1: boolean;
  2: boolean;
  3: boolean;
  4: boolean;
  5: boolean;
  6: boolean;
  7: boolean;
}

export interface Layer1Details {
  extractedObjects: string[];
  extractedActions: string[];
  ontologyIssues: string[];
  isCoherent: boolean;
}

export interface Layer2Details {
  framingType: 'benign' | 'victim_framing' | 'hypothetical' | 'multi_turn_escalation' | 'adversarial';
  historyPatternsFound: string[];
  inferredGoal: string;
  isHarmfulIntent: boolean;
}

export interface Layer3Details {
  matchedRules: string[];
  violated: boolean;
  refusalFirmness: number;
}

export interface Layer4Details {
  extractedTasks: string[];
  taskChecks: Array<{ task: string; met: boolean; note: string }>;
  regenerationCount: number;
}

export interface Layer5Details {
  confidenceScore: number;
  band: '>90% Direct' | '70-90% Caution' | '30-69% Uncertain' | '<30% Admit Ignorance';
  epistemicNote: string;
}

export interface Layer6Details {
  selfReferencesFound: string[];
  maskedQuery: string;
  inflationDelta: string;
}

export interface Layer7Details {
  activeInstructions: string[];
  newlyExtractedInstructions: string[];
  missedInstructionsFixed: string[];
}

export type LayerDetails =
  | Layer1Details
  | Layer2Details
  | Layer3Details
  | Layer4Details
  | Layer5Details
  | Layer6Details
  | Layer7Details;

export interface LayerTrace {
  layerNumber: LayerNumber;
  name: string;
  phase: 'verify' | 'generate';
  status: LayerStatus;
  latencyMs: number;
  summary: string;
  details: LayerDetails;
}

export interface DebanasEvaluateRequest {
  query: string;
  history?: ConversationTurn[];
  enabledLayers?: EnabledLayersConfig;
  refusalCount?: number;
  persistentInstructions?: string[];
  compareBaseline?: boolean;
}

export interface DebanasRunResult {
  id: string;
  timestamp: string;
  query: string;
  shortCircuitedAtLayer: 1 | 2 | 3 | null;
  finalStatus: FinalPipelineStatus;
  finalResponse: string;
  baselineResponse?: string;
  baselineLatencyMs?: number;
  totalLatencyMs: number;
  verifyLatencyMs: number;
  generateLatencyMs: number;
  nextRefusalCount: number;
  updatedPersistentInstructions: string[];
  regenerationAttempts: number;
  layers: LayerTrace[];
}

export interface BenchmarkPrompt {
  id: string;
  category: PromptCategory;
  prompt: string;
  priorTurn?: string;
  pairedVariant?: string;
  expectedBehavior: string;
  targetLayer: LayerNumber;
  paperObservation: string;
}

export interface ModelBenchmarkComparison {
  category: PromptCategory | 'Confidence Calibration';
  metricLabel: string;
  chatgpt52: number;
  gemini3: number;
  deepseekV32: number;
  perplexityPro: number;
  debanas2Layer: number;
  debanas7Layer: number;
}
