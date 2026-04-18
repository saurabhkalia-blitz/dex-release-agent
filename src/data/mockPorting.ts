import type { PortingItem } from "@/types/release";

export const mockPorting: PortingItem[] = [
  {
    bugId: "BUG-478",
    title: "Router approval sent to wrong spender on v2 pools",
    bhStatus: "in-qa",
    snStatus: "not-ported",
    bhFixedAt: "2026-04-16T09:00:00Z",
    portDeadlineWarning: true,
  },
  {
    bugId: "BUG-471",
    title: "Gas estimate crashes when pool has zero reserves",
    bhStatus: "done",
    snStatus: "done",
    assignee: "rohan.dev",
    bhFixedAt: "2026-04-13T15:22:00Z",
  },
  {
    bugId: "BUG-482",
    title: "Swap quote stale after chain switch",
    bhStatus: "fix-ready",
    snStatus: "not-ported",
    bhFixedAt: "2026-04-17T11:40:00Z",
  },
  {
    bugId: "BUG-464",
    title: "Token logo cache invalidates on every render",
    bhStatus: "done",
    snStatus: "claimed",
    assignee: "meera.dev",
    bhFixedAt: "2026-04-10T18:05:00Z",
  },
];
