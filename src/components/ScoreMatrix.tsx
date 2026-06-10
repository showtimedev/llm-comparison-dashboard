import type {
  ModelResult,
  ProviderId,
  RubricCriterion,
  RubricScores,
} from "@/lib/types";

interface Props {
  rubric: RubricCriterion[];
  results: ModelResult[];
  scores: RubricScores;
  onScore: (provider: ProviderId, criterionId: string, value: number) => void;
}

export function ScoreMatrix({ rubric, results, scores, onScore }: Props) {
  return (
    <table className="rubric">
      <thead>
        <tr>
          <th style={{ width: "38%" }}>Criterion</th>
          {results.map((r) => (
            <th key={r.provider}>{r.label.replace(" (demo)", "")}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rubric.map((c) => (
          <tr key={c.id}>
            <td>
              <div className="crit-label">{c.label}</div>
              <div className="crit-desc">{c.description}</div>
            </td>
            {results.map((r) => {
              const current = scores[r.provider]?.[c.id] ?? 0;
              return (
                <td key={r.provider}>
                  <div className="score-group">
                    {Array.from({ length: c.max }, (_, i) => i + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`score-btn${current === n ? " active" : ""}`}
                        onClick={() => onScore(r.provider, c.id, n)}
                        aria-label={`Score ${c.label} ${n} of ${c.max} for ${r.label}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
