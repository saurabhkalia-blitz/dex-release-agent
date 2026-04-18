import type { Chain } from "@/types/bug";

export type SlackHandoffInput = {
  bugId: string;
  bugTitle: string;
  chain: Chain;
  branchName?: string;
  rootCause?: string;
  qaChecklist?: string[];
};

export type SlackHandoffMessage = {
  text: string;
};

export async function generateSlackHandoff(
  input: SlackHandoffInput,
): Promise<SlackHandoffMessage> {
  const res = await fetch("/api/slack-handoff", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`slack-handoff failed: ${res.status}`);
  return (await res.json()) as SlackHandoffMessage;
}
