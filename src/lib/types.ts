export type ProviderId = "openai" | "anthropic";

export interface ModelResult {
  provider: ProviderId;
  /** Human-friendly label shown in the UI, e.g. "OpenAI · gpt-4o-mini". */
  label: string;
  /** The model identifier actually used for the call. */
  model: string;
  /** The generated completion text. */
  output: string;
  /** Wall-clock latency for the call in milliseconds. */
  latencyMs: number;
  /** Whether this output came from canned demo data rather than a live API call. */
  demo: boolean;
  /** Populated when the call failed; output will contain a friendly message. */
  error?: string;
}

export interface CompareResponse {
  prompt: string;
  /** True when the whole comparison ran without any live API keys. */
  demoMode: boolean;
  results: ModelResult[];
}

/** A single scored dimension in the rater rubric. */
export interface RubricCriterion {
  id: string;
  label: string;
  description: string;
  /** Maximum score for this criterion (scores run 1..max). */
  max: number;
}

/** Scores keyed by criterion id, per provider. */
export type RubricScores = Record<ProviderId, Record<string, number>>;

export interface Evaluation {
  id: string;
  createdAt: string;
  prompt: string;
  demoMode: boolean;
  results: ModelResult[];
  scores: RubricScores;
  notes: Record<ProviderId, string>;
  /** Which provider the rater preferred overall, or "tie". */
  preferred: ProviderId | "tie" | null;
  rubric: RubricCriterion[];
}
