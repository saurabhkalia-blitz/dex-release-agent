import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, parseJsonResponse } from "../anthropic";

export type AnalyzeDiffInput = {
  diff: string;
  chain: "blackhole" | "supernova";
  bugTitle: string;
  bugDescription?: string;
};

export type AnalyzeDiffOutput = {
  rootCause: string;
  edgeCases: string[];
  suggestedFix: {
    summary: string;
    language: string;
    code: string;
  };
};

// ---------------------------------------------------------------------------
// Prompt — to be refined collaboratively after scaffold lands.
// System/user separation; force structured JSON; feed Claude the DEX + chain
// context so it reasons about on-chain edge cases, not generic JS concerns.
// ---------------------------------------------------------------------------
const SYSTEM_PROMPT = `You are a senior engineer reviewing a bug fix for a DEX (decentralized exchange).
The team ships two DEXes: Blackhole (Avalanche) and Supernova (Ethereum).
You read a git diff on a fix branch and return a structured analysis.

When you analyze a diff, think carefully about:
- The precise root cause in plain English (one to three sentences, no hedging)
- Edge cases a QA tester should verify before approving the fix — chain
  reorgs, stale RPC reads, wallet rejections, precision/rounding, decimals,
  slippage, network switches, zero-liquidity pools, failed approvals, etc.
- A suggested code improvement IF the diff has a flaw or misses a case.
  If the diff looks correct, restate the key change as the "suggestedFix".

Output MUST be a single JSON object, no prose, matching this schema:
{
  "rootCause": string,
  "edgeCases": string[],
  "suggestedFix": { "summary": string, "language": string, "code": string }
}`;

function buildUserPrompt(input: AnalyzeDiffInput): string {
  const chainName =
    input.chain === "blackhole"
      ? "Blackhole (Avalanche)"
      : "Supernova (Ethereum)";
  return [
    `Chain: ${chainName}`,
    `Bug title: ${input.bugTitle}`,
    input.bugDescription ? `Bug description:\n${input.bugDescription}` : "",
    "",
    "Git diff:",
    "```diff",
    input.diff,
    "```",
    "",
    "Return the JSON analysis now.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function analyzeDiff(
  input: AnalyzeDiffInput,
): Promise<AnalyzeDiffOutput> {
  const client = getClient();
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(input) }],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");

  return parseJsonResponse<AnalyzeDiffOutput>(text);
}
