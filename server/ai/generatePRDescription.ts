import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, parseJsonResponse } from "../anthropic";
import { resolveDiff } from "./analyzeDiff";

export type GeneratePRInput = {
  bugId: string;
  bugTitle: string;
  bugDescription?: string;
  chain: "blackhole" | "supernova";
  diff?: string;
  branchName?: string;
  rootCause?: string;
  qaTestSummary?: string;
};

export type GeneratePROutput = {
  title: string;
  body: string;
};

const SYSTEM_PROMPT = `You draft pull request descriptions for a DEX team (Blackhole on Avalanche, Supernova on Ethereum).

Given a bug, its fix diff, the root cause, and a QA test summary, produce:
- A concise PR title under 70 chars, prefixed with the bug ID
- A PR body in markdown with these sections, in this order:
  ### Root cause
  ### Fix approach
  ### Chain
  ### Testing performed

Keep it specific — mention the exact files, hooks, or contract calls touched.
Do not include boilerplate or generic "this PR fixes the bug" sentences.

Output MUST be a single JSON object: { "title": string, "body": string }.`;

function buildUserPrompt(input: GeneratePRInput): string {
  const diff = resolveDiff({
    chain: input.chain,
    bugTitle: input.bugTitle,
    bugDescription: input.bugDescription,
    branchName: input.branchName,
    diff: input.diff,
  });
  return [
    `Bug ID: ${input.bugId}`,
    `Bug title: ${input.bugTitle}`,
    `Chain: ${input.chain}`,
    input.branchName ? `Fix branch: ${input.branchName}` : "",
    input.bugDescription ? `Description: ${input.bugDescription}` : "",
    input.rootCause ? `Root cause: ${input.rootCause}` : "",
    input.qaTestSummary ? `QA testing:\n${input.qaTestSummary}` : "",
    "Diff:",
    "```diff",
    diff,
    "```",
    "Return JSON.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generatePRDescription(
  input: GeneratePRInput,
): Promise<GeneratePROutput> {
  const client = getClient();
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 1400,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(input) }],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");

  return parseJsonResponse<GeneratePROutput>(text);
}
