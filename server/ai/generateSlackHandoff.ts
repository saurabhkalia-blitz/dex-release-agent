import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, parseJsonResponse } from "../anthropic";

export type SlackHandoffInput = {
  bugId: string;
  bugTitle: string;
  chain: "blackhole" | "supernova";
  branchName?: string;
  rootCause?: string;
  qaChecklist?: string[];
};

export type SlackHandoffOutput = {
  text: string;
};

const SYSTEM_PROMPT = `You write Slack handoff messages from a dev to a QA team for a DEX bug fix.
Tone: friendly, direct, short. Use Slack mrkdwn — *bold*, _italic_, \`code\`.
Always open with the bug ID and title, then the branch, then the test steps.
Do NOT greet ("hey team!"). Get to the point.

Output MUST be a single JSON object: { "text": string }.`;

function buildUserPrompt(input: SlackHandoffInput): string {
  return [
    `Bug: ${input.bugId} — ${input.bugTitle}`,
    `Chain: ${input.chain}`,
    input.branchName ? `Branch: \`${input.branchName}\`` : "",
    input.rootCause ? `Root cause: ${input.rootCause}` : "",
    input.qaChecklist?.length
      ? `QA steps:\n${input.qaChecklist.map((c) => `- ${c}`).join("\n")}`
      : "",
    "Return JSON.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateSlackHandoff(
  input: SlackHandoffInput,
): Promise<SlackHandoffOutput> {
  const client = getClient();
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 700,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(input) }],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");

  return parseJsonResponse<SlackHandoffOutput>(text);
}
