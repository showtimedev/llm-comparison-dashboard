"use client";

import { useCallback, useMemo, useState } from "react";
import { DEFAULT_RUBRIC } from "@/lib/rubric";
import type {
  CompareResponse,
  Evaluation,
  ModelResult,
  ProviderId,
  RubricScores,
} from "@/lib/types";
import { OutputCard } from "@/components/OutputCard";
import { ScoreMatrix } from "@/components/ScoreMatrix";

const SAMPLE_PROMPTS = [
  "Explain the tradeoffs between optimistic and pessimistic locking in a database.",
  "Write a haiku about debugging at 2am.",
  "How would you design a rate limiter for a public API?",
];

function emptyScores(): RubricScores {
  return { openai: {}, anthropic: {} };
}

function emptyNotes(): Record<ProviderId, string> {
  return { openai: "", anthropic: "" };
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<CompareResponse | null>(null);

  const [scores, setScores] = useState<RubricScores>(emptyScores());
  const [notes, setNotes] = useState<Record<ProviderId, string>>(emptyNotes());
  const [preferred, setPreferred] = useState<ProviderId | "tie" | null>(null);

  const [evaluations, setEvaluations] = useState<Evaluation[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  }, []);

  const resetScoring = useCallback(() => {
    setScores(emptyScores());
    setNotes(emptyNotes());
    setPreferred(null);
  }, []);

  const runCompare = useCallback(async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError("Enter a prompt first.");
      return;
    }
    setLoading(true);
    setError(null);
    resetScoring();
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Comparison failed.");
      }
      setResponse(data as CompareResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Comparison failed.");
      setResponse(null);
    } finally {
      setLoading(false);
    }
  }, [prompt, resetScoring]);

  const handleScore = useCallback(
    (provider: ProviderId, criterionId: string, value: number) => {
      setScores((prev) => ({
        ...prev,
        [provider]: { ...prev[provider], [criterionId]: value },
      }));
    },
    []
  );

  const totals = useMemo(() => {
    const compute = (provider: ProviderId) =>
      DEFAULT_RUBRIC.reduce((sum, c) => sum + (scores[provider]?.[c.id] ?? 0), 0);
    return { openai: compute("openai"), anthropic: compute("anthropic") };
  }, [scores]);

  const maxTotal = useMemo(
    () => DEFAULT_RUBRIC.reduce((sum, c) => sum + c.max, 0),
    []
  );

  const saveEvaluation = useCallback(() => {
    if (!response) return;
    const evaluation: Evaluation = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : String(Date.now()),
      createdAt: new Date().toISOString(),
      prompt: response.prompt,
      demoMode: response.demoMode,
      results: response.results,
      scores,
      notes,
      preferred,
      rubric: DEFAULT_RUBRIC,
    };
    setEvaluations((prev) => [evaluation, ...prev]);
    showToast("Evaluation saved");
  }, [response, scores, notes, preferred, showToast]);

  const download = useCallback(
    (filename: string, data: unknown) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    },
    []
  );

  const exportAll = useCallback(() => {
    if (evaluations.length === 0) return;
    download(
      `llm-evaluations-${new Date().toISOString().slice(0, 10)}.json`,
      { exportedAt: new Date().toISOString(), count: evaluations.length, evaluations }
    );
    showToast("Exported all evaluations");
  }, [evaluations, download, showToast]);

  const exportOne = useCallback(
    (ev: Evaluation) => {
      download(`evaluation-${ev.id.slice(0, 8)}.json`, ev);
    },
    [download]
  );

  const results: ModelResult[] = response?.results ?? [];

  return (
    <div className="container">
      <header className="app">
        <h1>LLM Comparison Dashboard</h1>
        <p>
          Enter a prompt, compare two model outputs side-by-side, score them
          against a rubric, and export the results as JSON.
        </p>
      </header>

      <div className="section">
        {response ? (
          response.demoMode ? (
            <span className="badge demo">
              ● Demo mode — canned outputs, no API keys configured
            </span>
          ) : (
            <span className="badge live">● Live mode — calling real APIs</span>
          )
        ) : null}
      </div>

      {/* Prompt input */}
      <div className="section card">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Type a prompt to send to both models…"
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") runCompare();
          }}
        />
        <div className="row" style={{ marginTop: 12 }}>
          <button
            className="primary"
            onClick={runCompare}
            disabled={loading || !prompt.trim()}
          >
            {loading ? "Comparing…" : "Compare"}
          </button>
          <span className="hint">⌘/Ctrl + Enter</span>
          <div className="spacer" />
          {SAMPLE_PROMPTS.map((s, i) => (
            <button
              key={i}
              className="ghost"
              onClick={() => setPrompt(s)}
              title={s}
            >
              Sample {i + 1}
            </button>
          ))}
        </div>
        {error ? <div className="error-text">{error}</div> : null}
      </div>

      {/* Side-by-side outputs */}
      {results.length > 0 ? (
        <div className="section grid-2">
          {results.map((r) => (
            <OutputCard key={r.provider} result={r} />
          ))}
        </div>
      ) : null}

      {/* Rubric scoring */}
      {results.length > 0 ? (
        <div className="section card">
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Rater scoring</h2>
          <ScoreMatrix
            rubric={DEFAULT_RUBRIC}
            results={results}
            scores={scores}
            onScore={handleScore}
          />

          <div className="totals">
            {results.map((r) => (
              <div className="total-pill" key={r.provider}>
                {r.provider === "openai" ? "OpenAI" : "Anthropic"} total:{" "}
                <strong>{totals[r.provider]}</strong> / {maxTotal}
              </div>
            ))}
          </div>

          {/* Notes */}
          <div className="section grid-2 notes">
            {results.map((r) => (
              <div key={r.provider}>
                <label className="hint" htmlFor={`notes-${r.provider}`}>
                  Notes — {r.provider === "openai" ? "OpenAI" : "Anthropic"}
                </label>
                <textarea
                  id={`notes-${r.provider}`}
                  value={notes[r.provider]}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [r.provider]: e.target.value }))
                  }
                  placeholder="Optional qualitative notes…"
                />
              </div>
            ))}
          </div>

          {/* Overall preference */}
          <div className="section">
            <div className="hint" style={{ marginBottom: 8 }}>
              Overall preference
            </div>
            <div className="pref-group">
              <button
                className={`pref-btn${preferred === "openai" ? " active" : ""}`}
                onClick={() => setPreferred("openai")}
              >
                OpenAI
              </button>
              <button
                className={`pref-btn${preferred === "tie" ? " active" : ""}`}
                onClick={() => setPreferred("tie")}
              >
                Tie
              </button>
              <button
                className={`pref-btn${preferred === "anthropic" ? " active" : ""}`}
                onClick={() => setPreferred("anthropic")}
              >
                Anthropic
              </button>
            </div>
          </div>

          <div className="row section">
            <button className="primary" onClick={saveEvaluation}>
              Save evaluation
            </button>
          </div>
        </div>
      ) : null}

      {/* Saved evaluations */}
      <div className="section card">
        <div className="row">
          <h2 style={{ margin: 0, fontSize: 18 }}>
            Saved evaluations ({evaluations.length})
          </h2>
          <div className="spacer" />
          <button onClick={exportAll} disabled={evaluations.length === 0}>
            Export all JSON
          </button>
        </div>

        {evaluations.length === 0 ? (
          <p className="empty">
            No evaluations saved yet. Run a comparison, score it, and hit save.
          </p>
        ) : (
          <div style={{ marginTop: 8 }}>
            {evaluations.map((ev) => (
              <div className="saved-item" key={ev.id}>
                <div>
                  <div>{ev.prompt.slice(0, 80)}{ev.prompt.length > 80 ? "…" : ""}</div>
                  <div className="saved-meta">
                    {new Date(ev.createdAt).toLocaleString()} · OpenAI{" "}
                    {DEFAULT_RUBRIC.reduce(
                      (s, c) => s + (ev.scores.openai?.[c.id] ?? 0),
                      0
                    )}{" "}
                    vs Anthropic{" "}
                    {DEFAULT_RUBRIC.reduce(
                      (s, c) => s + (ev.scores.anthropic?.[c.id] ?? 0),
                      0
                    )}
                    {ev.preferred ? ` · preferred: ${ev.preferred}` : ""}
                    {ev.demoMode ? " · demo" : ""}
                  </div>
                </div>
                <div className="row">
                  <button className="ghost" onClick={() => exportOne(ev)}>
                    Export
                  </button>
                  <button
                    className="ghost"
                    onClick={() =>
                      setEvaluations((prev) => prev.filter((e) => e.id !== ev.id))
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
