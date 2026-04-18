import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, parseJsonResponse } from "../anthropic";

export type ClassifyMessageInput = {
  text: string;
  author?: string;
  channel?: string;
  threadContext?: string[];
};

export type ClassifiedCategory = "bug" | "feature" | "fix" | "noise";

export type ClassifyMessageOutput = {
  category: ClassifiedCategory;
  confidence: number; // 0..1
  // If bug/fix: best-effort extraction of structured metadata
  bug?: {
    title: string;
    chainGuess: "blackhole" | "supernova" | "unknown";
    suspectedComponent?: string;
    severityGuess?: "low" | "medium" | "high" | "critical";
  };
  // If feature/fix: a short title suitable for the This Week release list
  releaseTitle?: string;
  reasoning: string;
};

const SYSTEM_PROMPT = `You are a Slack message classifier for a DEX team shipping on Blackhole (Avalanche) and Supernova (Ethereum).

Classify each message into exactly one of: "bug", "feature", "fix", "noise".
- "bug": a new issue reported by QA or users (reproduction steps, error, broken behavior)
- "feature": a shipped or in-progress enhancement
- "fix": a dev announcing a fix landed, a hotfix, or a merged PR that fixes a bug
- "noise": standups, banter, questions, reactions, anything not a bug/feature/fix

Extract structured data when possible. Do NOT invent a component or chain —
use "unknown" for the chain if the message does not mention Blackhole, Supernova,
Avalanche, or Ethereum.

Output MUST be a single JSON object matching this schema:
{
  "category": "bug" | "feature" | "fix" | "noise",
  "confidence": number between 0 and 1,
  "bug": { "title": string, "chainGuess": "blackhole"|"supernova"|"unknown", "suspectedComponent": string?, "severityGuess": "low"|"medium"|"high"|"critical"? }?,
  "releaseTitle": string?,
  "reasoning": string
}`;

function buildUserPrompt(input: ClassifyMessageInput): string {
  return [
    input.channel ? `Channel: #${input.channel}` : "",
    input.author ? `Author: ${input.author}` : "",
    input.threadContext?.length
      ? `Prior thread messages:\n${input.threadContext.map((m, i) => `  ${i + 1}. ${m}`).join("\n")}`
      : "",
    "Message to classify:",
    "```",
    input.text,
    "```",
    "Return JSON only.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function classifyMessage(
  input: ClassifyMessageInput,
): Promise<ClassifyMessageOutput> {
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

  return parseJsonResponse<ClassifyMessageOutput>(text);
}
