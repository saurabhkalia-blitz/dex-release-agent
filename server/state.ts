import { getDb } from "./store/jsonStore";

// The frontend expects a specific shape; keep the wire format stable here
// so refactors on either side don't cascade.

type Chain = "blackhole" | "supernova";

export type WireBug = {
  id: string;
  title: string;
  chain: Chain;
  status: "open" | "fix-ready" | "in-qa" | "done";
  stage: "filed" | "dev-fixed" | "qa-1" | "qa-2" | "pr-raised";
  reporter: string;
  assignee?: string;
  branchName?: string;
  openedAt: string;
  slackThreadTs?: string;
  description?: string;
};

export type WireReleaseItem = {
  id: string;
  title: string;
  type: "bug" | "feature" | "hotfix";
  chain: Chain | "both";
  status: "in-progress" | "in-qa" | "merged" | "shipped" | "known-issue";
  assignee?: string;
  bugId?: string;
  slackTs?: string;
  addedAt: string;
  source: "slack" | "manual";
};

export type WirePortingItem = {
  bugId: string;
  title: string;
  bhStatus: "open" | "fix-ready" | "in-qa" | "done";
  snStatus: "not-ported" | "claimed" | "in-progress" | "done";
  assignee?: string;
  bhFixedAt?: string;
  portDeadlineWarning?: boolean;
};

export type WireState = {
  bugs: WireBug[];
  releaseItems: WireReleaseItem[];
  porting: WirePortingItem[];
  prQueue: []; // not yet populated from server — added when fix-ready flow lands
};

// Status on porting rows is implied today: if the bug is listed as ported
// it was fixed on Blackhole. We'll wire BH QA stages through later.
function bugIdBhStatus(
  bugId: string,
  bugs: Awaited<ReturnType<typeof getDb>>["bugs"],
): WirePortingItem["bhStatus"] {
  const bug = bugs.find((b) => b.id === bugId);
  return bug?.status ?? "done";
}

export async function readWireState(): Promise<WireState> {
  const db = await getDb();
  const bugsDb = Array.isArray((db as { bugs?: unknown }).bugs) ? db.bugs : [];
  const portingDb = Array.isArray((db as { porting?: unknown }).porting)
    ? db.porting
    : [];
  const releaseItemsDb = Array.isArray(
    (db as { releaseItems?: unknown }).releaseItems,
  )
    ? db.releaseItems
    : [];

  const bugs: WireBug[] = bugsDb.map((b) => ({
    id: b.id,
    title: b.title,
    chain: b.chain,
    status: b.status,
    stage: "filed", // bot creates bugs at the "filed" stage; advance via UI
    reporter: b.reporter,
    openedAt: b.createdAt,
    slackThreadTs: b.slackThreadTs,
  }));

  const porting: WirePortingItem[] = portingDb.map((p) => {
    const ageHours = p.bhFixedAt
      ? (Date.now() - new Date(p.bhFixedAt).getTime()) / 3_600_000
      : 0;
    return {
      bugId: p.bugId,
      title: p.title,
      bhStatus: bugIdBhStatus(p.bugId, bugsDb),
      snStatus: p.snStatus,
      assignee: p.assignee,
      bhFixedAt: p.bhFixedAt,
      portDeadlineWarning: p.snStatus === "not-ported" && ageHours > 24,
    };
  });

  return {
    bugs,
    releaseItems: releaseItemsDb as WireReleaseItem[],
    porting,
    prQueue: [],
  };
}
