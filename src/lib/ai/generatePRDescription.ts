import type { Chain } from "@/types/bug";

export type GeneratePRInput = {
  bugId: string;
  bugTitle: string;
  bugDescription?: string;
  chain: Chain;
  diff?: string;
  branchName?: string;
  rootCause?: string;
  qaTestSummary?: string;
};

export type PRDescription = {
  title: string;
  body: string;
};

export async function generatePRDescription(
  input: GeneratePRInput,
): Promise<PRDescription> {
  const res = await fetch("/api/pr-description", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`pr-description failed: ${res.status}`);
  return (await res.json()) as PRDescription;
}
