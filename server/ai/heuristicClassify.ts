import type {
  ClassifiedCategory,
  ClassifyMessageInput,
  ClassifyMessageOutput,
} from "./classifyMessage";

// Keyword classifier — used as a fallback when the Claude API is unavailable
// (missing key, out of credits, rate-limited). Same output shape so callers
// don't need a branch.

const BUG_SIGNALS = [
  /\bbug\b/i,
  /\bbroken\b/i,
  /\bcrash(es|ing|ed)?\b/i,
  /\berror\b/i,
  /\bfail(ed|ing|s)?\b/i,
  /\bstuck\b/i,
  /\bfreeze[sd]?\b/i,
  /\bdoesn'?t work\b/i,
  /\bnot working\b/i,
  /\bissue\b/i,
  /\bdoesn'?t\b/i,
  /\bmissing\b/i,
  /\bnot (show(ing)?|appear(ing)?)\b/i,
  /\b(can'?t|cannot)\b/i,
  /\btxn failed\b/i,
  /\bappear(s|ed|ing)? twice\b/i,
];

const FIX_SIGNALS = [
  /\bfixed\b/i,
  /\bmerged\b/i,
  /\bpatched\b/i,
  /\bhotfix\b/i,
  /\brolled out\b/i,
  /\bdeployed\b/i,
  /\bpushed\b/i,
];

const FEATURE_SIGNALS = [
  /\bfeature\b/i,
  /\bshipped\b/i,
  /\bnew\b/i,
  /\badded\b/i,
  /\bimplemented\b/i,
  /\blaunched\b/i,
];

const COMPONENT_HINTS: [RegExp, string][] = [
  [/\bswap\b/i, "swap"],
  [/\bquote\b/i, "quote"],
  [/\bliquidity\b/i, "liquidity"],
  [/\brouter\b/i, "router"],
  [/\bapprov(e|al)\b/i, "approval"],
  [/\bwallet\b/i, "wallet connect"],
  [/\bgas\b/i, "gas estimation"],
  [/\bslippage\b/i, "slippage"],
  [/\btxn|transaction\b/i, "transaction"],
  [/\btoast\b/i, "toast / UI"],
  [/\brhs|sidebar\b/i, "RHS / sidebar"],
];

function matchCount(patterns: RegExp[], text: string): number {
  return patterns.filter((p) => p.test(text)).length;
}

function truncate(s: string, n: number): string {
  const clean = s.replace(/\s+/g, " ").trim();
  return clean.length > n ? `${clean.slice(0, n - 1)}…` : clean;
}

function firstMatch(
  hints: [RegExp, string][],
  text: string,
): string | undefined {
  for (const [re, label] of hints) if (re.test(text)) return label;
  return undefined;
}

function inferChain(
  text: string,
): "blackhole" | "supernova" | "unknown" {
  if (/\b(blackhole|avalanche|avax|fuji)\b/i.test(text)) return "blackhole";
  if (/\b(supernova|ethereum|mainnet|eth)\b/i.test(text)) return "supernova";
  return "unknown";
}

function inferSeverity(
  text: string,
): "low" | "medium" | "high" | "critical" | undefined {
  if (/\b(critical|p0|urgent|blocker|down|crash)\b/i.test(text)) return "critical";
  if (/\b(p1|high|important|major)\b/i.test(text)) return "high";
  if (/\b(minor|cosmetic|small|typo)\b/i.test(text)) return "low";
  return undefined;
}

export function heuristicClassify(
  input: ClassifyMessageInput,
): ClassifyMessageOutput {
  const text = input.text ?? "";
  const bugHits = matchCount(BUG_SIGNALS, text);
  const fixHits = matchCount(FIX_SIGNALS, text);
  const featureHits = matchCount(FEATURE_SIGNALS, text);

  // Tie-breaker priority: fix (past tense) > feature > bug > noise.
  let category: ClassifiedCategory = "noise";
  let confidence = 0.4;
  if (fixHits >= 1 && fixHits >= bugHits) {
    category = "fix";
    confidence = Math.min(0.85, 0.55 + 0.1 * fixHits);
  } else if (featureHits >= 1 && featureHits >= bugHits) {
    category = "feature";
    confidence = Math.min(0.8, 0.55 + 0.1 * featureHits);
  } else if (bugHits >= 1) {
    category = "bug";
    confidence = Math.min(0.9, 0.6 + 0.1 * bugHits);
  }

  const title = truncate(text, 80);
  const out: ClassifyMessageOutput = {
    category,
    confidence,
    reasoning: "heuristic fallback (Claude unavailable)",
  };

  if (category === "bug") {
    out.bug = {
      title,
      chainGuess: inferChain(text),
      suspectedComponent: firstMatch(COMPONENT_HINTS, text),
      severityGuess: inferSeverity(text),
    };
  }
  if (category === "feature" || category === "fix") {
    out.releaseTitle = title;
  }
  return out;
}

// Error shape signalling that we should retry with the heuristic instead of
// propagating the Claude failure. Keeps the bot alive when credits run out
// or the account loses network/API access.
export function shouldFallback(err: unknown): boolean {
  if (!err) return false;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    /ANTHROPIC_API_KEY/.test(msg) ||
    /credit balance/i.test(msg) ||
    /rate.?limit/i.test(msg) ||
    /quota/i.test(msg) ||
    /authentication/i.test(msg) ||
    /invalid.*api.?key/i.test(msg) ||
    /401|403|429/.test(msg)
  );
}
