# Bug Autopilot

<img width="3456" height="1926" alt="image" src="https://github.com/user-attachments/assets/4941a3e0-de96-44e6-bbfc-bff323f7ec28" />

<img width="2534" height="1970" alt="image" src="https://github.com/user-attachments/assets/ae564283-f67c-4d51-942a-0d42036fe5f0" />

Internal tooling for the DEX team: a **React dashboard** plus a **Slack bot** that automates the bug lifecycle across **Blackhole** (Avalanche) and **Supernova** (Ethereum). Claude powers diff analysis, QA checklists, PR drafts, release notes, and message classification—all **proxied through a small Node API** so API keys never ship to the browser.

---

## Features

### Dashboard (Vite + React + Tailwind)

| Tab | Purpose |
|-----|---------|
| **Active Bugs** | Sidebar, metadata, pipeline tracker, diff viewer, and Claude-backed analysis (root cause, edge cases, suggested fix). |
| **This Week** | Release tracker fed from Slack and manual entries; one-click **Send release list to Slack** for the Wednesday drop. |
| **Cross-Chain Porting** | Blackhole fixes with Supernova port status; stale unclaimed rows highlighted; one-click claim. |
| **PR Queue** | Items ready for PR with auto-drafted descriptions after QA. |

The UI **polls `GET /api/state` every few seconds** and merges server data with client-only fields (e.g. in-progress diff text and analysis).

### Backend & bot

- **HTTP API** on `PORT` (default **3001**): health, wire state, and POST endpoints for each Claude workflow.
- **Slack app** ([Bolt.js](https://slack.dev/bolt-js/)): classifies bugs/features/fixes, threads bug cards, nudges porting after deadlines, and schedules weekly summaries / Wednesday release posts when configured.
- **Persistence**: JSON file at `data/db.json` (override with `BUG_AUTOPILOT_DB`). Intended as an MVP store; callers are isolated for a future SQLite swap.

---

## Quick start

```bash
cp .env.example .env
# Fill ANTHROPIC_API_KEY (and optional ANTHROPIC_MODEL).
# Add SLACK_* when you want the bot; see “Slack” below.

npm install   # or: pnpm install
npm run dev:all
```

- **App**: [http://localhost:5173](http://localhost:5173) (Vite dev server).
- **API**: [http://localhost:3001](http://localhost:3001) — Vite proxies `/api` to this port (see `vite.config.ts`).

Run the API alone: `npm run server`. Run only the frontend: `npm run dev` (API calls will fail until the server is up).

---

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Vite dev server (port 5173). |
| `npm run server` | API + optional Slack (`tsx --env-file=.env server/index.ts`). |
| `npm run dev:all` | Server and Vite together (`server` in background + `dev`). |
| `npm run build` | Typecheck + production Vite build. |
| `npm run preview` | Preview the production build. |
| `npm run typecheck` | `tsc --noEmit` for the app TS config. |

---

## Environment

Copy `.env.example` to `.env`. Important variables:

| Variable | Role |
|----------|------|
| `ANTHROPIC_API_KEY` | Required for AI routes on the server. |
| `ANTHROPIC_MODEL` | Optional model override (e.g. `claude-3-5-sonnet-latest`). |
| `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`, `SLACK_APP_TOKEN` | Bot + Socket Mode (local dev). Without these, the HTTP API still runs; the Bolt app stays off with a console note. |
| `SLACK_CHANNEL_TEST` | **Test mode**: bot only listens here while onboarding. |
| `SLACK_CHANNEL_BLACKHOLE`, `SLACK_CHANNEL_SUPERNOVA` | Production chain channels (messages tagged by channel). |
| `SLACK_CHANNEL_RELEASES` | Wednesday list + porting nudges; falls back to test/Blackhole if unset. |
| `PORT` | API port (default `3001`). |
| `BUG_AUTOPILOT_DB` | Optional path to JSON DB (default `./data/db.json`). |
| `LOCAL_REPO_BLACKHOLE`, `LOCAL_REPO_SUPERNOVA` | Local clone paths for cross-repo context in AI helpers. |

---

## HTTP API

Base URL: `http://localhost:3001` (or your `PORT`).

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | `{ ok, slack }` — quick health + Slack runtime info. |
| `GET` | `/api/state` | Wire JSON for bugs, release items, porting, PR queue. |
| `POST` | `/api/analyze-diff` | Claude diff analysis. |
| `POST` | `/api/qa-checklist` | QA checklist generation. |
| `POST` | `/api/pr-description` | PR description draft. |
| `POST` | `/api/slack-handoff` | Slack handoff text. |
| `POST` | `/api/classify-message` | Message classification. |
| `POST` | `/api/compile-release-notes` | Release notes compilation. |
| `POST` | `/api/detect-port-candidate` | Cross-chain port candidate detection. |
| `POST` | `/api/slack/send-release-list` | Trigger release list post (Slack). |
| `POST` | `/api/bugs/mark-fix-ready` | Mark fix ready (`bugId`, `title`, optional `channel` / `threadTs`). |

All `POST` bodies are JSON; responses are JSON. Implementation lives under `server/ai/` and `server/slack/`; `server/index.ts` is the thin dispatcher.

---

## Slack app setup

1. Create an app at [api.slack.com/apps](https://api.slack.com/apps).
2. **Bot token scopes** (OAuth & Permissions):  
   `app_mentions:read`, `channels:history`, `chat:write`, `commands`, `groups:history`, `reactions:read`.
3. **Socket Mode** (recommended for local dev): create an app-level token with `connections:write` → set `SLACK_APP_TOKEN`.
4. Slash command: e.g. `/bug-autopilot` pointing at your events URL if you use HTTP mode later; today the server starts Bolt when `SLACK_APP_TOKEN` is set.

Use `SLACK_CHANNEL_TEST` first so the bot only watches one channel while you validate behavior.

---

## Repository layout

```
src/
  components/bugs/     Active Bugs UI
  components/release/  This Week, Porting, PR Queue
  lib/ai/              Browser-side fetch wrappers → /api/*
  lib/slack/           Client helpers (e.g. release list)
  store/               React context; hydrates from /api/state
  types/               Shared TS types
  data/                Empty seeds; real data from API

server/
  index.ts             HTTP server + route table
  anthropic.ts         Claude client wiring
  ai/                  Prompts + calls per feature
  slack/               Bolt app, channels, schedulers
  store/jsonStore.ts   JSON persistence
  state.ts             Stable wire shape for the frontend
```

---

## Architecture (high level)

```mermaid
flowchart LR
  subgraph browser [Browser]
    UI[React dashboard]
  end
  subgraph dev [Local dev]
    Vite[Vite :5173]
    API[Node API :3001]
  end
  subgraph external [External]
    Claude[Anthropic API]
    Slack[Slack API]
  end
  UI --> Vite
  Vite -->|proxy /api| API
  API --> Claude
  API --> Slack
  API --> DB[(data/db.json)]
```

---

## License & privacy

This repo is **private** (`"private": true` in `package.json`). Treat `.env` and `data/db.json` as secrets/local state; do not commit them.
