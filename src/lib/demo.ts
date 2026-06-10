import type { ModelResult, ProviderId } from "./types";

/**
 * Canned outputs so reviewers can try the full UI without any API keys.
 * The text is generated deterministically from the prompt so each provider
 * produces a distinct, plausible-looking response.
 */

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function summarize(prompt: string): string {
  const trimmed = prompt.trim().replace(/\s+/g, " ");
  if (trimmed.length <= 80) return trimmed;
  return trimmed.slice(0, 77) + "...";
}

const OPENAI_TEMPLATES = [
  (topic: string) =>
    `Here's a structured take on "${topic}":\n\n1. Start with the core idea and why it matters.\n2. Break the problem into smaller, testable pieces.\n3. Validate each piece before moving on.\n\nThis keeps the work incremental and easy to review. Let me know if you'd like a concrete example.`,
  (topic: string) =>
    `Great question about "${topic}". A clean approach:\n\n- Define the inputs and the expected output first.\n- Sketch the happy path, then handle edge cases.\n- Add a small test to lock in behavior.\n\nKeeping scope tight tends to produce the most maintainable result.`,
];

const ANTHROPIC_TEMPLATES = [
  (topic: string) =>
    `On "${topic}" — I'd frame it around tradeoffs rather than a single answer.\n\nThe key tension is between speed and robustness. If you optimize purely for speed you risk brittle behavior; if you over-engineer, you slow delivery. A balanced path is to ship the minimal correct version, then harden the parts that the data shows actually matter.\n\nHappy to go deeper on any of those.`,
  (topic: string) =>
    `Thinking carefully about "${topic}":\n\nFirst, what does success look like concretely? Once that's pinned down, the implementation usually follows. I'd recommend writing the acceptance criteria as plain sentences, then mapping each to a check you can run. This makes the result verifiable rather than subjective.`,
];

export function demoResult(provider: ProviderId, prompt: string): ModelResult {
  const topic = summarize(prompt);
  const seed = hash(provider + "|" + prompt);

  if (provider === "openai") {
    const tpl = OPENAI_TEMPLATES[seed % OPENAI_TEMPLATES.length];
    return {
      provider,
      label: "OpenAI · gpt-4o-mini (demo)",
      model: "gpt-4o-mini",
      output: tpl(topic),
      latencyMs: 320 + (seed % 280),
      demo: true,
    };
  }

  const tpl = ANTHROPIC_TEMPLATES[seed % ANTHROPIC_TEMPLATES.length];
  return {
    provider,
    label: "Anthropic · claude-3-5-sonnet (demo)",
    model: "claude-3-5-sonnet-latest",
    output: tpl(topic),
    latencyMs: 410 + (seed % 320),
    demo: true,
  };
}
