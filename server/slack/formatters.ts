import type { ClassifyMessageOutput } from "../ai/classifyMessage";

// Build a Slack mrkdwn block describing a parsed bug card in-thread.
export function formatBugCard(opts: {
  bugId: string;
  classification: ClassifyMessageOutput;
}): string {
  const { bugId, classification } = opts;
  const bug = classification.bug;
  const lines = [
    `*${bugId}* — logged`,
    bug?.title ? `> ${bug.title}` : "",
    bug?.chainGuess && bug.chainGuess !== "unknown"
      ? `• chain: *${bug.chainGuess}*`
      : "• chain: _unclear, please confirm_",
    bug?.suspectedComponent ? `• component: \`${bug.suspectedComponent}\`` : "",
    bug?.severityGuess ? `• severity: ${bug.severityGuess}` : "",
    `_confidence: ${(classification.confidence * 100).toFixed(0)}%_`,
  ].filter(Boolean);
  return lines.join("\n");
}

export function formatPortingPrompt(opts: {
  bugId: string;
  title: string;
}): string {
  return [
    `*${opts.bugId}* was fixed on Blackhole yesterday.`,
    `> ${opts.title}`,
    `Does this need porting to Supernova? React :white_check_mark: to claim.`,
  ].join("\n");
}

export function formatPortingClaimed(opts: {
  bugId: string;
  user: string;
}): string {
  return `<@${opts.user}> claimed porting for *${opts.bugId}* — thanks!`;
}

export function formatWeeklyPortingSummary(opts: {
  unclaimed: { bugId: string; title: string; daysOld: number }[];
  inProgress: { bugId: string; title: string; assignee?: string }[];
}): string {
  const lines = ["*Monday porting status*"];
  if (opts.unclaimed.length === 0 && opts.inProgress.length === 0) {
    lines.push("_no outstanding ports — clean slate_ :sparkles:");
    return lines.join("\n");
  }
  if (opts.unclaimed.length) {
    lines.push("*Unclaimed Blackhole fixes:*");
    for (const u of opts.unclaimed) {
      lines.push(`• *${u.bugId}* — ${u.title} _(${u.daysOld}d old)_`);
    }
  }
  if (opts.inProgress.length) {
    lines.push("*In progress:*");
    for (const p of opts.inProgress) {
      lines.push(
        `• *${p.bugId}* — ${p.title}${p.assignee ? ` (${p.assignee})` : ""}`,
      );
    }
  }
  return lines.join("\n");
}
