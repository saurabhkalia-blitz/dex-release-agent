import http from "node:http";
import { analyzeDiff } from "./ai/analyzeDiff";
import { generateQAChecklist } from "./ai/generateQAChecklist";
import { generatePRDescription } from "./ai/generatePRDescription";
import { generateSlackHandoff } from "./ai/generateSlackHandoff";
import { classifyMessage } from "./ai/classifyMessage";
import {
  compileReleaseNotes,
  type CompileReleaseNotesInput,
} from "./ai/compileReleaseNotes";
import { detectPortCandidate } from "./ai/detectPortCandidate";
import { readWireState } from "./state";
import {
  getSlackApp,
  getSlackRuntimeInfo,
  markFixReadyViaApi,
  postPortingNudgesIfDue,
  postReleaseListNow,
  postWeeklyPortingSummaryIfMondayMorning,
  postWeeklyReleaseListIfWednesdayMorning,
} from "./slack/bot";

type Handler = (body: unknown) => Promise<unknown>;

// ---------------------------------------------------------------------------
// API routes — all POST, all JSON in/out. Client code in /src/lib/ai and
// /src/lib/slack points here. Keep this file a thin dispatcher; real work
// lives in /server/ai/*.ts.
// ---------------------------------------------------------------------------
const routes: Record<string, Handler> = {
  "/api/analyze-diff": (b) =>
    analyzeDiff(b as Parameters<typeof analyzeDiff>[0]),
  "/api/qa-checklist": (b) =>
    generateQAChecklist(b as Parameters<typeof generateQAChecklist>[0]),
  "/api/pr-description": (b) =>
    generatePRDescription(b as Parameters<typeof generatePRDescription>[0]),
  "/api/slack-handoff": (b) =>
    generateSlackHandoff(b as Parameters<typeof generateSlackHandoff>[0]),
  "/api/classify-message": (b) =>
    classifyMessage(b as Parameters<typeof classifyMessage>[0]),
  "/api/compile-release-notes": (b) =>
    compileReleaseNotes(b as CompileReleaseNotesInput),
  "/api/detect-port-candidate": (b) =>
    detectPortCandidate(b as Parameters<typeof detectPortCandidate>[0]),
  "/api/slack/send-release-list": async () => postReleaseListNow(),
  "/api/bugs/mark-fix-ready": async (b) =>
    markFixReadyViaApi(
      b as {
        bugId: string;
        title: string;
        channel?: string;
        threadTs?: string;
      },
    ),
};

async function readJson(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

const server = http.createServer(async (req, res) => {
  const url = req.url ?? "";
  res.setHeader("content-type", "application/json");

  if (req.method === "GET" && url === "/api/health") {
    res.end(JSON.stringify({ ok: true, slack: getSlackRuntimeInfo() }));
    return;
  }

  if (req.method === "GET" && url === "/api/state") {
    try {
      const state = await readWireState();
      res.end(JSON.stringify(state));
    } catch (err) {
      console.error("[/api/state]", err);
      res.statusCode = 500;
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : "unknown error",
        }),
      );
    }
    return;
  }

  const handler = routes[url];
  if (req.method !== "POST" || !handler) {
    res.statusCode = 404;
    res.end(JSON.stringify({ error: "not found" }));
    return;
  }

  try {
    const body = await readJson(req);
    const out = await handler(body);
    res.end(JSON.stringify(out));
  } catch (err) {
    console.error(`[${url}]`, err);
    res.statusCode = 500;
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : "unknown error",
      }),
    );
  }
});

const port = Number(process.env.PORT ?? 3001);

// Boot the HTTP API and — if Slack is configured — the Bolt app.
async function main() {
  server.listen(port, () => {
    console.log(`[api] listening on http://localhost:${port}`);
  });

  const slackApp = getSlackApp();
  if (slackApp) {
    // Bolt runs its own server when not in Socket Mode. We only start Bolt
    // when an app token is provided (Socket Mode) — HTTP events mode should
    // reuse the same server via an Express adapter, which we'll add later.
    if (process.env.SLACK_APP_TOKEN) {
      try {
        await slackApp.start();
        console.log("[slack] Bolt app running in Socket Mode.");
      } catch (err) {
        console.error(
          "[slack] Socket Mode failed to start; continuing without Slack.",
          err,
        );
      }
    } else {
      console.log(
        "[slack] Bolt configured but no SLACK_APP_TOKEN — set one for Socket Mode dev, or wire HTTP events next.",
      );
    }

    // Minimal scheduler: tick every 10 minutes. Replace with node-cron once
    // we move beyond MVP.
    setInterval(
      async () => {
        try {
          await postPortingNudgesIfDue();
          await postWeeklyPortingSummaryIfMondayMorning();
          await postWeeklyReleaseListIfWednesdayMorning();
        } catch (err) {
          console.error("[scheduler]", err);
        }
      },
      10 * 60 * 1000,
    );
  }
}

main().catch((err) => {
  console.error("[fatal]", err);
  process.exit(1);
});
