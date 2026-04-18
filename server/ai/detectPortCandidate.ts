import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, parseJsonResponse } from "../anthropic";

export type DetectPortCandidateInput = {
  bugTitle: string;
  bugDescription?: string;
  blackholeDiff: string;
  // Optional: snippet(s) from the Supernova repo that touch the same area —
  // lets Claude reason about whether the same fix pattern applies.
  supernovaContext?: string;
};

export type DetectPortCandidateOutput = {
  likelyAffectsSupernova: boolean;
  confidence: number; // 0..1
  reasoning: string;
  suggestedReviewFiles?: string[];
};

const SYSTEM_PROMPT = `You reason about whether a bug fixed on Blackhole (Avalanche fork of a DEX) likely affects the sibling codebase Supernova (Ethereum).

The two codebases share much of their UI and hook logic but diverge on chain
primitives (RPC client, chain IDs, block finality, gas semantics).
Return whether the Blackhole fix likely applies to Supernova based on whether
the fixed code path is shared or chain-specific.

Output MUST be a single JSON object:
{
  "likelyAffectsSupernova": boolean,
  "confidence": number,
  "reasoning": string,
  "suggestedReviewFiles"?: string[]
}`;

function buildUserPrompt(input: DetectPortCandidateInput): string {
  return [
    `Bug: ${input.bugTitle}`,
    input.bugDescription ? `Description: ${input.bugDescription}` : "",
    "Blackhole fix diff:",
    "```diff",
    input.blackholeDiff,
    "```",
    input.supernovaContext
      ? `Supernova context:\n\`\`\`\n${input.supernovaContext}\n\`\`\``
      : "",
    "Return JSON only.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function detectPortCandidate(
  input: DetectPortCandidateInput,
): Promise<DetectPortCandidateOutput> {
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

  return parseJsonResponse<DetectPortCandidateOutput>(text);
}
