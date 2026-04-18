import type { Chain } from "@/types/bug";

export type ReleaseItemType = "bug" | "feature" | "hotfix";

export type ReleaseItemStatus =
  | "in-progress"
  | "in-qa"
  | "merged"
  | "shipped"
  | "known-issue";

export type ReleaseItemChain = Chain | "both";

export type ReleaseItem = {
  id: string;
  title: string;
  type: ReleaseItemType;
  chain: ReleaseItemChain;
  status: ReleaseItemStatus;
  assignee?: string;
  bugId?: string;
  slackTs?: string;
  addedAt: string; // ISO
  source: "slack" | "manual";
};

export type PortingItem = {
  bugId: string;
  title: string;
  bhStatus: "open" | "fix-ready" | "in-qa" | "done";
  snStatus: "not-ported" | "claimed" | "in-progress" | "done";
  assignee?: string;
  bhFixedAt?: string; // ISO — when Blackhole fix was marked done
  portDeadlineWarning?: boolean;
};

export type PRQueueItem = {
  bugId: string;
  title: string;
  chain: Chain;
  branchName: string;
  draft: { title: string; body: string };
  readyAt: string; // ISO
};
