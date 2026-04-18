import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, parseJsonResponse } from "../anthropic";

export type GenerateQAChecklistInput = {
  bugTitle: string;
  bugDescription?: string;
  chain: "blackhole" | "supernova";
  diff: string;
  rootCause?: string;
};

export type GenerateQAChecklistOutput = {
  items: string[];
};

const SYSTEM_PROMPT = `You write QA test checklists for a DEX team shipping on Blackhole (Avalanche) and Supernova (Ethereum).
Given a bug, its root cause, and the fix diff, produce a concise checklist
that is SPECIFIC to the change — no generic "test swap works" items.

Each item should be a single, verifiable action a QA can execute, referencing
the concrete tokens, chains, network states, or wallets in play.

Output MUST be a single JSON object: { "items": string[] }.`;

function buildUserPrompt(input: GenerateQAChecklistInput): string {
  return [
    `Chain: ${input.chain}`,
    `Bug: ${input.bugTitle}`,
    input.bugDescription ? `Description: ${input.bugDescription}` : "",
    input.rootCause ? `Root cause: ${input.rootCause}` : "",
    "Diff:",
    "```diff",
    input.diff,
    "```",
    "Return JSON.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateQAChecklist(
  input: GenerateQAChecklistInput,
): Promise<GenerateQAChecklistOutput> {
  const client = getClient();
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 900,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(input) }],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");

  return parseJsonResponse<GenerateQAChecklistOutput>(text);
}
