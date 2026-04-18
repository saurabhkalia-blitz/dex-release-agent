import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, parseJsonResponse } from "../anthropic";

export type ReleaseItemForNotes = {
  title: string;
  type: "bug" | "feature" | "hotfix";
  chain: "blackhole" | "supernova" | "both";
  status: "in-progress" | "in-qa" | "merged" | "shipped" | "known-issue";
  assignee?: string;
};

export type CompileReleaseNotesInput = {
  weekOf: string; // ISO date of the Monday
  items: ReleaseItemForNotes[];
};

export type CompileReleaseNotesOutput = {
  markdown: string; // Slack mrkdwn — ready to post with chat.postMessage
};

const SYSTEM_PROMPT = `You write weekly release notes in Slack mrkdwn for a DEX team shipping on Blackhole (Avalanche) and Supernova (Ethereum).

Given a list of tagged items (bug / feature / hotfix with chain and status),
produce a compact, scannable Slack message with these sections IN THIS ORDER:
  *Shipped this week* — items with status "shipped" or "merged"
  *In QA* — status "in-qa"
  *Still in progress* — status "in-progress"
  *Known issues* — status "known-issue"

Formatting rules:
- Start with a one-line header: "*Week of <date>*"
- Use \`-\` bullets
- For each item, label the chain as [BH], [SN], or [BH+SN]
- Mention the assignee in parentheses if provided
- Skip any section with zero items
- Keep the whole thing under ~20 bullets total; collapse if needed

Output MUST be a single JSON object: { "markdown": string }.`;

function buildUserPrompt(input: CompileReleaseNotesInput): string {
  return [
    `Week of: ${input.weekOf}`,
    `Items (${input.items.length}):`,
    ...input.items.map(
      (it) =>
        `- [${it.type}] [${it.chain}] [${it.status}] ${it.title}${it.assignee ? ` — ${it.assignee}` : ""}`,
    ),
    "Return JSON only.",
  ].join("\n");
}

export async function compileReleaseNotes(
  input: CompileReleaseNotesInput,
): Promise<CompileReleaseNotesOutput> {
  const client = getClient();
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 1600,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(input) }],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");

  return parseJsonResponse<CompileReleaseNotesOutput>(text);
}
