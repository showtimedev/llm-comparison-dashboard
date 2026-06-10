import type { ModelResult, ProviderId } from "./types";
import { demoResult } from "./demo";

const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-latest";

/**
 * Live mode is an explicit opt-in. We deliberately do NOT infer it from the
 * presence of OPENAI_API_KEY / ANTHROPIC_API_KEY, because some hosts (e.g.
 * Netlify's AI Gateway) auto-inject those variable names at runtime with
 * proxy-scoped tokens. Inferring "live" from their mere presence would push
 * the app out of demo mode unexpectedly. Set LLM_LIVE_MODE=true to enable
 * real API calls.
 */
function liveModeEnabled(): boolean {
  return /^(1|true|yes|on)$/i.test(process.env.LLM_LIVE_MODE ?? "");
}

export function hasOpenAIKey(): boolean {
  return liveModeEnabled() && Boolean(process.env.OPENAI_API_KEY);
}

export function hasAnthropicKey(): boolean {
  return liveModeEnabled() && Boolean(process.env.ANTHROPIC_API_KEY);
}

export function isDemoMode(): boolean {
  return !hasOpenAIKey() && !hasAnthropicKey();
}

async function callOpenAI(prompt: string): Promise<ModelResult> {
  const started = Date.now();
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`OpenAI API ${res.status}: ${detail.slice(0, 200)}`);
    }

    const data = await res.json();
    const output = data?.choices?.[0]?.message?.content ?? "(empty response)";
    return {
      provider: "openai",
      label: `OpenAI · ${OPENAI_MODEL}`,
      model: OPENAI_MODEL,
      output,
      latencyMs: Date.now() - started,
      demo: false,
    };
  } catch (err) {
    return {
      provider: "openai",
      label: `OpenAI · ${OPENAI_MODEL}`,
      model: OPENAI_MODEL,
      output: "Request failed. Check the server logs and your OPENAI_API_KEY.",
      latencyMs: Date.now() - started,
      demo: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function callAnthropic(prompt: string): Promise<ModelResult> {
  const started = Date.now();
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY as string,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 1024,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`Anthropic API ${res.status}: ${detail.slice(0, 200)}`);
    }

    const data = await res.json();
    const output =
      data?.content?.map((b: { text?: string }) => b.text ?? "").join("") ||
      "(empty response)";
    return {
      provider: "anthropic",
      label: `Anthropic · ${ANTHROPIC_MODEL}`,
      model: ANTHROPIC_MODEL,
      output,
      latencyMs: Date.now() - started,
      demo: false,
    };
  } catch (err) {
    return {
      provider: "anthropic",
      label: `Anthropic · ${ANTHROPIC_MODEL}`,
      model: ANTHROPIC_MODEL,
      output: "Request failed. Check the server logs and your ANTHROPIC_API_KEY.",
      latencyMs: Date.now() - started,
      demo: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function runProvider(
  provider: ProviderId,
  prompt: string
): Promise<ModelResult> {
  if (provider === "openai") {
    return hasOpenAIKey() ? callOpenAI(prompt) : demoResult("openai", prompt);
  }
  return hasAnthropicKey()
    ? callAnthropic(prompt)
    : demoResult("anthropic", prompt);
}

/** Run both providers in parallel and return their results. */
export async function compareProviders(prompt: string): Promise<ModelResult[]> {
  return Promise.all([runProvider("openai", prompt), runProvider("anthropic", prompt)]);
}
