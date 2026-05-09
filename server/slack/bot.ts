import { App, LogLevel } from "@slack/bolt";
import { classifyMessage } from "../ai/classifyMessage";
import {
  heuristicClassify,
  shouldFallback,
} from "../ai/heuristicClassify";
import { compileReleaseNotes } from "../ai/compileReleaseNotes";
import {
  addReleaseItem,
  claimPorting,
  getDb,
  listUnportedOlderThanHours,
  markBhFixed,
  upsertBug,
} from "../store/jsonStore";
import {
  formatBugCard,
  formatPortingClaimed,
  formatPortingPrompt,
  formatWeeklyPortingSummary,
} from "./formatters";
import {
  allListeningChannelIds,
  isTestMode,
  releaseChannelId,
  resolveChannel,
} from "./channels";

type SlackApp = InstanceType<typeof App>;

let _app: SlackApp | null = null;

export function getSlackApp(): SlackApp | null {
  if (_app) return _app;
  const token = process.env.SLACK_BOT_TOKEN;
  const signingSecret = process.env.SLACK_SIGNING_SECRET;
  const appToken = process.env.SLACK_APP_TOKEN; // socket mode
  if (!token || !signingSecret) {
    console.warn(
      "[slack] SLACK_BOT_TOKEN or SLACK_SIGNING_SECRET missing — bot disabled.",
    );
    return null;
  }
  _app = new App({
    token,
    signingSecret,
    appToken,
    socketMode: Boolean(appToken),
    logLevel: LogLevel.INFO,
  });
  wireHandlers(_app);
  return _app;
}

let nextBugId = 500;
function mintBugId(): string {
  return `BUG-${nextBugId++}`;
}

function wireHandlers(app: SlackApp): void {
  // Catch-all: log the type of every incoming event so we can see what the
  // Slack app is (and isn't) forwarding. Drop once intake is stable.
  app.use(async ({ payload, next, logger }: any) => {
    const type = (payload as { type?: string })?.type ?? "unknown";
    logger.info(`[event] ${type}`);
    await next();
  });

  // ---------------------------------------------------------------------
  // Passive accumulation — classify every message in the bugs channel and
  // append to the This Week list if it's a bug / feature / fix with high
  // confidence. Noise is silently dropped.
  // ---------------------------------------------------------------------
  app.message(async ({ message, client, logger }: any) => {
    // Only top-level channel messages; ignore edits, bot messages, threads
    // (threads get handled separately by the intake flow below).
    if (message.subtype) {
      logger.debug(`[msg] skipped subtype=${message.subtype}`);
      return;
    }
    if (!("user" in message) || !message.user) return;
    if (!("text" in message) || !message.text) return;

    const ctx = resolveChannel(message.channel);
    if (!ctx) {
      logger.info(
        `[msg] received in channel ${message.channel} — not in routing map, ignored. Listening: ${allListeningChannelIds().join(",") || "<none>"}`,
      );
      return;
    }
    logger.info(
      `[msg] ingesting from ${ctx.role} (${message.channel}): "${message.text.slice(0, 80)}"`,
    );

    // Chain: prefer the channel mapping; fall back to Claude's guess for the
    // test sandbox (where one channel can simulate either chain).
    const pickChain = (guess: "blackhole" | "supernova" | "unknown") =>
      ctx.chain ?? (guess === "unknown" ? "blackhole" : guess);

    try {
      const classifyInput = {
        text: message.text,
        author: message.user,
        channel: ctx.role,
      };
      let classified;
      try {
        classified = await classifyMessage(classifyInput);
      } catch (err) {
        if (!shouldFallback(err)) throw err;
        logger.warn(
          `[classify] Claude unavailable (${err instanceof Error ? err.message.slice(0, 120) : err}) — using heuristic`,
        );
        classified = heuristicClassify(classifyInput);
      }

      if (classified.category === "noise" || classified.confidence < 0.55) {
        logger.debug(
          `[classify] ignored (${classified.category}, ${classified.confidence})`,
        );
        return;
      }

      if (classified.category === "bug" && classified.bug) {
        const bugId = mintBugId();
        const chain = pickChain(classified.bug.chainGuess);
        await upsertBug({
          id: bugId,
          title: classified.bug.title,
          chain,
          status: "open",
          reporter: message.user,
          slackThreadTs: message.ts,
          slackChannel: message.channel,
          createdAt: new Date().toISOString(),
        });
        await client.chat.postMessage({
          channel: message.channel,
          thread_ts: message.ts,
          text: formatBugCard({ bugId, classification: classified }),
        });
        await addReleaseItem({
          id: `rel-${bugId}`,
          title: `${bugId} — ${classified.bug.title}`,
          type: "bug",
          chain,
          status: "in-progress",
          bugId,
          slackTs: message.ts,
          slackChannel: message.channel,
          addedAt: new Date().toISOString(),
          source: "slack",
        });
        return;
      }

      if (
        (classified.category === "feature" || classified.category === "fix") &&
        classified.releaseTitle
      ) {
        await addReleaseItem({
          id: `rel-${message.ts}`,
          title: classified.releaseTitle,
          type: classified.category === "feature" ? "feature" : "bug",
          chain: pickChain("unknown"),
          status: classified.category === "fix" ? "merged" : "in-progress",
          slackTs: message.ts,
          slackChannel: message.channel,
          addedAt: new Date().toISOString(),
          source: "slack",
        });
      }
    } catch (err) {
      logger.error("[classify] failed:", err);
    }
  });

  // ---------------------------------------------------------------------
  // Porting claim — reaction to the porting prompt message.
  // ---------------------------------------------------------------------
  app.event("reaction_added", async ({ event, client, logger }: any) => {
    if (event.reaction !== "white_check_mark") return;
    if (event.item.type !== "message") return;
    const channel = event.item.channel;
    const ts = event.item.ts;

    try {
      const db = await getDb();
      const porting = db.porting.find((p) => p.claimSlackTs === ts);
      if (!porting || porting.snStatus !== "not-ported") return;
      await claimPorting(porting.bugId, event.user, ts);
      await client.chat.postMessage({
        channel,
        thread_ts: ts,
        text: formatPortingClaimed({ bugId: porting.bugId, user: event.user }),
      });
    } catch (err) {
      logger.error("[porting-claim] failed:", err);
    }
  });

  // ---------------------------------------------------------------------
  // Slash command: /bug-autopilot release — on-demand release list.
  // ---------------------------------------------------------------------
  app.command("/bug-autopilot", async ({ command, ack, respond }: any) => {
    await ack();
    const sub = (command.text || "").trim().split(/\s+/)[0];
    if (sub === "release") {
      const db = await getDb();
      const notes = await compileReleaseNotes({
        weekOf: weekOfMondayISO(),
        items: db.releaseItems.map((r) => ({
          title: r.title,
          type: r.type,
          chain: r.chain,
          status: r.status,
          assignee: r.assignee,
        })),
      });
      await respond({ response_type: "in_channel", text: notes.markdown });
      return;
    }
    await respond({
      response_type: "ephemeral",
      text: "Try `/bug-autopilot release` to post this week's release list.",
    });
  });
}

function weekOfMondayISO(): string {
  const now = new Date();
  const day = now.getUTCDay();
  const daysSinceMon = (day + 6) % 7;
  const mon = new Date(now);
  mon.setUTCDate(now.getUTCDate() - daysSinceMon);
  return mon.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Scheduled jobs — called by tick() from server/index.ts. Using a simple
// tick keeps the surface area small; swap for node-cron once this stabilises.
// ---------------------------------------------------------------------------
export async function postPortingNudgesIfDue(): Promise<void> {
  const app = getSlackApp();
  if (!app) return;
  const stale = await listUnportedOlderThanHours(24);
  for (const s of stale) {
    if (s.claimSlackTs) continue;
    const res = await app.client.chat.postMessage({
      channel: releaseChannelId()!,
      text: formatPortingPrompt({ bugId: s.bugId, title: s.title }),
    });
    if (res.ts) {
      // Remember this prompt's ts so a :white_check_mark: reaction resolves it.
      s.claimSlackTs = res.ts;
    }
  }
}

export async function postWeeklyPortingSummaryIfMondayMorning(
  now = new Date(),
): Promise<void> {
  const app = getSlackApp();
  if (!app) return;
  if (now.getUTCDay() !== 1) return; // Monday
  const hour = now.getUTCHours();
  if (hour < 9 || hour > 10) return; // ~10am IST window, adjust for team TZ
  const db = await getDb();
  const unclaimed = db.porting
    .filter((p) => p.snStatus === "not-ported")
    .map((p) => ({
      bugId: p.bugId,
      title: p.title,
      daysOld: Math.floor(
        (Date.now() - new Date(p.bhFixedAt).getTime()) / 86_400_000,
      ),
    }));
  const inProgress = db.porting
    .filter((p) => p.snStatus === "claimed" || p.snStatus === "in-progress")
    .map((p) => ({ bugId: p.bugId, title: p.title, assignee: p.assignee }));
  await app.client.chat.postMessage({
    channel: releaseChannelId()!,
    text: formatWeeklyPortingSummary({ unclaimed, inProgress }),
  });
}

export async function postWeeklyReleaseListIfWednesdayMorning(
  now = new Date(),
): Promise<void> {
  const app = getSlackApp();
  if (!app) return;
  if (now.getUTCDay() !== 3) return; // Wednesday
  const hour = now.getUTCHours();
  if (hour < 9 || hour > 10) return;
  const db = await getDb();
  const notes = await compileReleaseNotes({
    weekOf: weekOfMondayISO(),
    items: db.releaseItems.map((r) => ({
      title: r.title,
      type: r.type,
      chain: r.chain,
      status: r.status,
      assignee: r.assignee,
    })),
  });
  await app.client.chat.postMessage({
    channel: releaseChannelId()!,
    text: notes.markdown,
  });
}

// Developer-side helpers invoked by /api routes -----------------------------

export async function postReleaseListNow(): Promise<{ ok: true; ts?: string }> {
  const app = getSlackApp();
  if (!app) throw new Error("Slack not configured");
  const channel = releaseChannelId();
  if (!channel) {
    throw new Error(
      "No release channel configured — set SLACK_CHANNEL_RELEASES, SLACK_CHANNEL_TEST, or a chain channel.",
    );
  }
  const db = await getDb();
  const notes = await compileReleaseNotes({
    weekOf: weekOfMondayISO(),
    items: db.releaseItems.map((r) => ({
      title: r.title,
      type: r.type,
      chain: r.chain,
      status: r.status,
      assignee: r.assignee,
    })),
  });
  const res = await app.client.chat.postMessage({
    channel,
    text: notes.markdown,
  });
  return { ok: true, ts: res.ts };
}

export function getSlackRuntimeInfo(): {
  configured: boolean;
  mode: "test" | "prod" | "off";
  listening: string[];
  releaseChannel?: string;
} {
  const configured = Boolean(
    process.env.SLACK_BOT_TOKEN && process.env.SLACK_SIGNING_SECRET,
  );
  if (!configured) return { configured: false, mode: "off", listening: [] };
  return {
    configured,
    mode: isTestMode() ? "test" : "prod",
    listening: allListeningChannelIds(),
    releaseChannel: releaseChannelId(),
  };
}

export async function markBhFixedViaApi(
  bugId: string,
  title: string,
): Promise<void> {
  await markBhFixed(bugId, title);
}

export async function markFixReadyViaApi(input: {
  bugId: string;
  title: string;
  channel?: string;
  threadTs?: string;
}): Promise<{ ok: true; posted: boolean; ts?: string }> {
  const db = await getDb();
  const existing = db.bugs.find((b) => b.id === input.bugId);
  if (existing) {
    await upsertBug({
      ...existing,
      status: "fix-ready",
    });
  }

  await markBhFixed(input.bugId, input.title);

  const app = getSlackApp();
  if (!app) return { ok: true, posted: false };

  const channel = input.channel || releaseChannelId();
  if (!channel) return { ok: true, posted: false };

  const res = await app.client.chat.postMessage({
    channel,
    thread_ts: input.threadTs,
    text: [
      `*${input.bugId}* marked *fix-ready* :white_check_mark:`,
      `> ${input.title}`,
      "QA can pick this up for verification.",
    ].join("\n"),
  });
  return { ok: true, posted: true, ts: res.ts };
}
