# Bug Autopilot

Internal tooling for the DEX team — React dashboard + Slack bot that removes
the manual grind from the bug lifecycle across **Blackhole** (Avalanche) and
**Supernova** (Ethereum).

## What's in the box

- **React dashboard** with four tabs:
  1. *Active Bugs* — sidebar + metadata, pipeline tracker, diff viewer, Claude
     analysis (root cause, edge cases, suggested fix).
  2. *This Week* — release tracker auto-populated from Slack + manual adds;
     one-click *Send release list to Slack* for the Wednesday drop.
  3. *Cross-Chain Porting* — table of Blackhole fixes with Supernova porting
     status; unclaimed > 24h rows highlighted amber; one-click claim.
  4. *PR Queue* — bugs that passed QA with auto-drafted PR descriptions.
- **Slack bot** (Bolt.js) that classifies bugs/features/fixes, creates bug
  cards in threads, nudges cross-chain porting after 24h, and drafts the
  Wednesday release list.
- **Node.js backend** that proxies all Claude calls (keeps the API key off the
  browser) and hosts the Bolt app.

## Setup

```bash
cp .env.example .env     # fill in ANTHROPIC_API_KEY (+ optional ANTHROPIC_MODEL) + SLACK_* vars
npm install
npm run dev:all          # Vite on :5173, API on :3001
```

Without Slack credentials the dashboard runs in full UI mock mode; the bot
silently stays off and logs a warning.

## Folder structure

```
src/
  components/
    bugs/              Active Bugs tab — sidebar, metadata, pipeline, diff, AI
    release/           This Week / Porting / PR Queue tabs
  lib/
    ai/                One thin fetch wrapper per Claude API call
    slack/             Client-side Slack formatters / helpers
  store/               React context + reducer for bug & release state
  types/               Shared types

server/
  ai/                  Full Claude API calls — prompts live here, one file each
  slack/               Bolt.js app, event handlers, scheduled jobs
  store/               JSON-file persistence (swap for SQLite later)
  index.ts             HTTP dispatcher
```

## Slack bot scopes

Bot Token Scopes: `app_mentions:read`, `channels:history`, `chat:write`,
`commands`, `groups:history`, `reactions:read`.
Add a slash command `/bug-autopilot` that posts to `/slack/events` (or use
Socket Mode in dev with `SLACK_APP_TOKEN`).
