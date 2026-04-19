# PI Agent — Prospect Intelligence for Basanite

Finds, scores, enriches, and drafts outreach for B2B companies that are strong candidates for Basanite. Searches LinkedIn Jobs, Wellfound, and Crunchbase autonomously using a Claude-powered agent that drives a real Chrome browser via the ChromeFlow extension.

Outputs a ready-to-use `prospects.json` and `prospects.csv`.

---

## How it works

1. Claude navigates the three data sources and extracts candidate companies
2. Each company is scored 0–4 against four qualification criteria
3. Companies below the minimum score are discarded
4. Qualifying companies are enriched — careers page, exact role counts, JD language
5. An outreach email (subject + 3-sentence body) is drafted for each prospect
6. Results are written to `prospects.json` and `prospects.csv`

---

## Prerequisites

- **Node.js 18+**
- **Chrome** with the [ChromeFlow extension](https://github.com/NeoDrew/chromeflow) installed
- **`ANTHROPIC_API_KEY`** set in your environment

> The ChromeFlow extension must be active before you run the agent. It auto-connects to the agent's WebSocket on port 7878.

---

## Setup

```bash
cd basanite
npm install
export ANTHROPIC_API_KEY=sk-ant-...
```

---

## Usage

```bash
node src/index.js [options]
```

### Options

| Flag | Type | Default | Description |
|---|---|---|---|
| `--min-score <n>` | integer | `2` | Minimum intent score (0–4) to include a prospect |
| `--limit <n>` | integer | `50` | Maximum number of prospects to return |
| `--vertical <tag>` | string | — | Filter by Crunchbase industry tag (e.g. `fintech`, `developer-tools`) |

### Examples

```bash
# Default run — up to 50 prospects, min score 2
node src/index.js

# Tighter filter — only high-intent prospects
node src/index.js --min-score 3 --limit 20

# Fintech vertical only
node src/index.js --vertical fintech --limit 30
```

---

## Scoring criteria

One point awarded per criterion (max 4):

| Criterion | Signal |
|---|---|
| **5+ active technical roles** | Engineering, data, or ML roles posted simultaneously |
| **Series B+ funding** | Raised Series B or later in the last 12 months |
| **Growth-stage headcount** | 50–2000 employees |
| **No dedicated ATS** | No Greenhouse or Lever in apply button URLs |

---

## Output

Both files are written to the current working directory.

### `prospects.json`
```json
[
  {
    "company": "Acme Corp",
    "website": "https://acmecorp.com",
    "intent_score": 3,
    "open_tech_roles": 14,
    "funding_stage": "Series B",
    "ats_detected": false,
    "outreach_subject": "fourteen open engineering roles at Acme Corp",
    "outreach_body": "Acme Corp has fourteen active engineering roles across backend and ML — that's a meaningful screening load to run without a dedicated tool. Teams at that hiring volume typically replace one to two full-time screener roles with Basanite inside the first quarter. Worth a 15-min call to see if the math works for your pipeline?",
    "source_url": "https://wellfound.com/company/acme-corp"
  }
]
```

### `prospects.csv`
Same fields as JSON, comma-separated, with multi-line fields quoted.

---

## Data sources

| Source | What it provides |
|---|---|
| [LinkedIn Jobs](https://linkedin.com/jobs) | Active role counts, ATS detection via apply URLs |
| [Wellfound](https://wellfound.com/jobs) | Funding stage, headcount, startup-stage companies |
| [Crunchbase](https://crunchbase.com) | Recently funded Series B+ companies |

Login walls and CAPTCHAs are skipped automatically — the agent logs them and continues.

---

## Architecture

```
src/
├── index.js    CLI entry point — parses flags, waits for extension, orchestrates run
├── bridge.js   WebSocket server on :7878 — receives commands from Claude, forwards to Chrome
├── tools.js    Tool definitions for the Anthropic SDK (6 browser tools + submit_prospects)
├── agent.js    Agentic loop — drives Claude, routes tool calls, returns on submit_prospects
├── prompts.js  System prompt — scoring rules, search procedure, enrichment steps, outreach spec
└── output.js   Writes prospects.json and prospects.csv
```

The agent runs entirely locally. No data leaves your machine except Anthropic API calls (page text and company names are sent as context to Claude).

---

## Notes

- Port 7878 must be free when the agent starts. If ChromeFlow is already running inside a Claude Code session, close it first.
- The agent never fills forms, clicks Apply buttons, or attempts authentication.
- LinkedIn, Wellfound, and Crunchbase free tiers are used — results depend on what's publicly accessible without a login.
