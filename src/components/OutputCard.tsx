import type { ModelResult } from "@/lib/types";

export function OutputCard({ result }: { result: ModelResult }) {
  return (
    <div className="card">
      <div className="output-head">
        <span className={`provider-tag ${result.provider}`}>{result.label}</span>
        <span className="meta">
          {result.latencyMs} ms{result.demo ? " · demo" : ""}
        </span>
      </div>
      <div className="output-body">{result.output}</div>
      {result.error ? <div className="error-text">{result.error}</div> : null}
    </div>
  );
}
