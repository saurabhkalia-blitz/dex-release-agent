import type { ReleaseItem } from "@/types/release";

export type SendReleaseListInput = {
  items: ReleaseItem[];
};

export async function sendReleaseListToSlack(
  input: SendReleaseListInput,
): Promise<{ ok: true; ts?: string }> {
  const res = await fetch("/api/slack/send-release-list", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Slack send failed (${res.status}): ${body}`);
  }
  return (await res.json()) as { ok: true; ts?: string };
}
