import type Anthropic from "@anthropic-ai/sdk";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { getClient, MODEL, parseJsonResponse } from "../anthropic";

export type AnalyzeDiffInput = {
  diff?: string;
  branchName?: string;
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

function repoPathForChain(chain: AnalyzeDiffInput["chain"]): string {
  const configured =
    chain === "blackhole"
      ? process.env.LOCAL_REPO_BLACKHOLE
      : process.env.LOCAL_REPO_SUPERNOVA;
  const fallback = chain === "blackhole" ? "../blackhole-website" : "../supernova-website";
  return path.resolve(process.cwd(), configured || fallback);
}

function gitOutput(args: string[], cwd: string, timeoutMs = 3000): string {
  const out = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    timeout: timeoutMs,
  });
  if (out.status !== 0) return "";
  return out.stdout.trim();
}

function compactDiff(diff: string): string {
  const MAX_LINES = 1200;
  const lines = diff.split("\n");
  if (lines.length <= MAX_LINES) return diff;
  return [
    ...lines.slice(0, MAX_LINES),
    "",
    `# ... truncated ${lines.length - MAX_LINES} additional lines`,
  ].join("\n");
}

function resolveBaseBranch(repoPath: string): string {
  const remoteHead = gitOutput(
    ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"],
    repoPath,
  );
  const candidates = [
    remoteHead,
    "stage",
    "origin/stage",
    "main",
    "origin/main",
    "master",
    "origin/master",
    "develop",
    "origin/develop",
  ].filter(Boolean) as string[];
  for (const candidate of candidates) {
    const ok = gitOutput(["rev-parse", "--verify", candidate], repoPath);
    if (ok) return candidate;
  }
  return "";
}

function resolveTargetBranch(repoPath: string, branchName: string): string {
  const local = gitOutput(["rev-parse", "--verify", branchName], repoPath);
  if (local) return branchName;
  const remote = `origin/${branchName}`;
  const remoteOk = gitOutput(["rev-parse", "--verify", remote], repoPath);
  if (remoteOk) return remote;
  return "";
}

export function resolveDiff(input: AnalyzeDiffInput): string {
  if (input.diff?.trim()) return input.diff;
  if (!input.branchName?.trim()) {
    throw new Error("Provide branchName (or paste a diff) to run analysis.");
  }
  const repoPath = repoPathForChain(input.chain);
  const target = resolveTargetBranch(repoPath, input.branchName.trim());
  if (!target) {
    throw new Error(
      `Branch '${input.branchName}' not found in ${repoPath}.`,
    );
  }
  const base = resolveBaseBranch(repoPath);
  if (!base) {
    throw new Error(
      `Could not find a base branch (tried origin/HEAD, stage, main, master, develop) in ${repoPath}.`,
    );
  }
  const mergeBase = gitOutput(["merge-base", base, target], repoPath);
  const range = mergeBase ? `${mergeBase}..${target}` : `${base}..${target}`;
  const diff = gitOutput(["diff", "--no-color", range], repoPath, 20_000);
  if (!diff) {
    throw new Error(
      `No diff found for ${target} against base ${base} in ${repoPath}.`,
    );
  }
  return compactDiff(diff);
}

function termsFromInput(input: AnalyzeDiffInput): string[] {
  const source = `${input.bugTitle}\n${input.bugDescription ?? ""}\n${input.diff ?? ""}\n${input.branchName ?? ""}`;
  const words = source
    .toLowerCase()
    .split(/[^a-z0-9_/-]+/g)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4)
    .filter((w) => !["with", "this", "that", "from", "when", "where", "should"].includes(w));
  return [...new Set(words)].slice(0, 8);
}

function safeRg(repoPath: string, term: string): string {
  const out = spawnSync(
    "rg",
    [
      "-n",
      "-S",
      "-m",
      "2",
      "--glob",
      "*.{ts,tsx,js,jsx}",
      term,
      repoPath,
    ],
    { encoding: "utf8", timeout: 1500 },
  );
  if (out.status !== 0 || !out.stdout.trim()) return "";
  return out.stdout.trim();
}

function collectRepoContext(input: AnalyzeDiffInput): string {
  const repoPath = repoPathForChain(input.chain);
  const terms = termsFromInput(input);
  const chunks: string[] = [];
  for (const term of terms) {
    const hit = safeRg(repoPath, term);
    if (!hit) continue;
    chunks.push(`# term: ${term}\n${hit}`);
    if (chunks.length >= 4) break;
  }
  if (!chunks.length) return "";
  return [`Repo path: ${repoPath}`, ...chunks].join("\n\n");
}

function buildUserPrompt(input: AnalyzeDiffInput): string {
  const chainName =
    input.chain === "blackhole"
      ? "Blackhole (Avalanche)"
      : "Supernova (Ethereum)";
  const repoContext = collectRepoContext(input);
  const resolvedDiff = resolveDiff(input);
  return [
    `Chain: ${chainName}`,
    `Bug title: ${input.bugTitle}`,
    input.branchName ? `Fix branch: ${input.branchName}` : "",
    input.bugDescription ? `Bug description:\n${input.bugDescription}` : "",
    "",
    "Git diff:",
    "```diff",
    resolvedDiff,
    "```",
    repoContext
      ? [
          "",
          "Potentially relevant code context from the local chain repo:",
          "```txt",
          repoContext,
          "```",
        ].join("\n")
      : "",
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
  try {
    return parseJsonResponse<AnalyzeDiffOutput>(text);
  } catch {
    // Retry once with a stricter compact-output prompt when the first
    // completion returns malformed JSON (common with long code strings).
    const retry = await client.messages.create({
      model: MODEL,
      max_tokens: 1100,
      system: `${SYSTEM_PROMPT}

IMPORTANT OUTPUT RULES:
- Return strict JSON only.
- Do not use markdown fences.
- Keep "suggestedFix.code" under 25 lines.
- Escape newlines inside "suggestedFix.code" as \\n (single-line JSON string).`,
      messages: [{ role: "user", content: buildUserPrompt(input) }],
    });
    const retryText = retry.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");
    return parseJsonResponse<AnalyzeDiffOutput>(retryText);
  }
}
