# LLM Comparison Dashboard

> 🔗 **Live demo:** _add your Vercel URL here after deploying_ → `https://<your-app>.vercel.app`

A lightweight full-stack web app for human-in-the-loop LLM evaluation. Enter a
prompt, query two LLM APIs side-by-side, score each output against a structured
rubric, and export the completed evaluations as JSON.

It's a small version of the kind of internal RLHF / model-benchmarking tooling
used to rate model outputs — built to be runnable by anyone in **demo mode**
(no API keys required).

![status](https://img.shields.io/badge/demo--mode-no%20keys%20needed-ffcd6b)
![next](https://img.shields.io/badge/Next.js-15-black)

---

## Features

- **Side-by-side comparison** — one prompt fans out to OpenAI and Anthropic in parallel.
- **Rubric scoring UI** — score each output 1–5 across Helpfulness, Accuracy,
  Coherence, Completeness, and Safety, with live running totals.
- **Qualitative notes + overall preference** — capture per-model notes and pick
  a winner (OpenAI / Tie / Anthropic).
- **JSON export** — export a single evaluation or your whole session as a
  structured JSON file (prompt, outputs, latencies, scores, notes, rubric).
- **Graceful no-API-key demo mode** — with no keys set, the app serves
  deterministic canned outputs so reviewers can try the entire flow instantly.
- **Live mode** — set either or both API keys and those providers switch to
  real calls automatically (the other stays in demo).

## Demo mode vs. live mode

Live mode is an **explicit opt-in** via `LLM_LIVE_MODE=true`. It is *not*
inferred from key presence — some hosts (notably Netlify's AI Gateway)
auto-inject `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` at runtime, which would
otherwise silently flip the app out of demo mode.

| `LLM_LIVE_MODE` | Keys present              | Behavior                                     |
| --------------- | ------------------------- | -------------------------------------------- |
| unset / false   | (irrelevant)              | Full demo mode — canned outputs, badge shown |
| true            | none                      | Demo mode (no keys to call with)             |
| true            | `OPENAI_API_KEY` only     | OpenAI live, Anthropic demo                  |
| true            | `ANTHROPIC_API_KEY` only  | Anthropic live, OpenAI demo                  |
| true            | both                      | Both live                                    |

Keys live only on the server (API route); they're never sent to the browser.

## Quick start

```bash
npm install
npm run dev
# open http://localhost:3000
```

No keys needed — it runs in demo mode out of the box. To enable live calls:

```bash
cp .env.example .env.local
# set LLM_LIVE_MODE=true and fill in OPENAI_API_KEY and/or ANTHROPIC_API_KEY
```

## Deploy to Vercel

1. Push this repo to GitHub.
2. In [Vercel](https://vercel.com/new), import the repo (framework auto-detected as Next.js).
3. (Optional) To enable live calls, set `LLM_LIVE_MODE=true` plus `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` under **Settings → Environment Variables**. Leave `LLM_LIVE_MODE` unset to keep the deployment in demo mode.
4. Deploy, then paste the resulting URL at the top of this README.

> Deploy to Netlify instead: import the repo and use the official Next.js
> runtime — no extra config needed. Set the same env vars if you want live mode.

## How it works

```
src/
├─ app/
│  ├─ api/compare/route.ts   # POST { prompt } → runs both providers in parallel
│  ├─ page.tsx               # client UI: prompt, outputs, rubric, export
│  ├─ layout.tsx
│  └─ globals.css
├─ components/
│  ├─ OutputCard.tsx         # one model's output + latency/demo meta
│  └─ ScoreMatrix.tsx        # the rubric scoring grid
└─ lib/
   ├─ providers.ts           # OpenAI + Anthropic clients, demo fallback
   ├─ demo.ts                # deterministic canned outputs
   ├─ rubric.ts              # default scoring criteria
   └─ types.ts               # shared types
```

The browser never talks to the model APIs directly. It calls
`/api/compare`, which holds the keys and decides per-provider whether to make a
live call or fall back to demo output.

## Exported evaluation shape

```json
{
  "id": "…",
  "createdAt": "2026-06-09T…Z",
  "prompt": "…",
  "demoMode": false,
  "results": [
    { "provider": "openai", "model": "gpt-4o-mini", "output": "…", "latencyMs": 812, "demo": false }
  ],
  "scores": { "openai": { "helpfulness": 4 }, "anthropic": { "helpfulness": 5 } },
  "notes": { "openai": "…", "anthropic": "…" },
  "preferred": "anthropic",
  "rubric": [ { "id": "helpfulness", "label": "Helpfulness", "max": 5 } ]
}
```

## Tech

Next.js 15 (App Router) · React 19 · TypeScript · zero runtime UI dependencies.

## License

MIT
