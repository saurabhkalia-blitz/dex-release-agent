import type { Chain } from "@/types/bug";

export type GenerateQAChecklistInput = {
  bugTitle: string;
  bugDescription?: string;
  chain: Chain;
  diff?: string;
  branchName?: string;
  rootCause?: string;
};

export type QAChecklist = {
  items: string[];
};

export async function generateQAChecklist(
  input: GenerateQAChecklistInput,
): Promise<QAChecklist> {
  const res = await fetch("/api/qa-checklist", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`qa-checklist failed: ${res.status}`);
  return (await res.json()) as QAChecklist;
}
