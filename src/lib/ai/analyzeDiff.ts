import type { AIAnalysis, Chain } from "@/types/bug";

export type AnalyzeDiffInput = {
  diff?: string;
  branchName?: string;
  chain: Chain;
  bugTitle: string;
  bugDescription?: string;
};

export async function analyzeDiff(input: AnalyzeDiffInput): Promise<AIAnalysis> {
  const res = await fetch("/api/analyze-diff", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`analyze-diff failed (${res.status}): ${body}`);
  }
  return (await res.json()) as AIAnalysis;
}
