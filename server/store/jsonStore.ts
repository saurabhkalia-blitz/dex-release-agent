import fs from "node:fs/promises";
import path from "node:path";

// Small JSON-file store. Good enough for MVP — swap for SQLite later
// without touching callers.

type ReleaseItem = {
  id: string;
  title: string;
  type: "bug" | "feature" | "hotfix";
  chain: "blackhole" | "supernova" | "both";
  status: "in-progress" | "in-qa" | "merged" | "shipped" | "known-issue";
  assignee?: string;
  bugId?: string;
  slackTs?: string;
  slackChannel?: string;
  addedAt: string;
  source: "slack" | "manual";
};

type BugRecord = {
  id: string;
  title: string;
  chain: "blackhole" | "supernova";
  status: "open" | "fix-ready" | "in-qa" | "done";
  reporter: string;
  slackThreadTs?: string;
  slackChannel?: string;
  createdAt: string;
};

type PortingRecord = {
  bugId: string;
  title: string;
  bhFixedAt: string;
  snStatus: "not-ported" | "claimed" | "in-progress" | "done";
  assignee?: string;
  claimSlackTs?: string;
};

type DBShape = {
  bugs: BugRecord[];
  releaseItems: ReleaseItem[];
  porting: PortingRecord[];
};

const DEFAULT_DB: DBShape = { bugs: [], releaseItems: [], porting: [] };
const DB_PATH =
  process.env.BUG_AUTOPILOT_DB ?? path.resolve(process.cwd(), "data/db.json");

let cache: DBShape | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function load(): Promise<DBShape> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    cache = JSON.parse(raw) as DBShape;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    cache = structuredClone(DEFAULT_DB);
    await persist();
  }
  return cache!;
}

async function persist(): Promise<void> {
  if (!cache) return;
  const snapshot = JSON.stringify(cache, null, 2);
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, snapshot, "utf8");
  });
  await writeQueue;
}

export async function getDb(): Promise<DBShape> {
  return load();
}

export async function addReleaseItem(item: ReleaseItem): Promise<void> {
  const db = await load();
  db.releaseItems.unshift(item);
  await persist();
}

export async function upsertBug(bug: BugRecord): Promise<void> {
  const db = await load();
  const idx = db.bugs.findIndex((b) => b.id === bug.id);
  if (idx >= 0) db.bugs[idx] = { ...db.bugs[idx], ...bug };
  else db.bugs.unshift(bug);
  await persist();
}

export async function markBhFixed(
  bugId: string,
  title: string,
): Promise<void> {
  const db = await load();
  const existing = db.porting.find((p) => p.bugId === bugId);
  if (existing) return;
  db.porting.unshift({
    bugId,
    title,
    bhFixedAt: new Date().toISOString(),
    snStatus: "not-ported",
  });
  await persist();
}

export async function claimPorting(
  bugId: string,
  assignee: string,
  claimSlackTs?: string,
): Promise<void> {
  const db = await load();
  const record = db.porting.find((p) => p.bugId === bugId);
  if (!record || record.snStatus !== "not-ported") return;
  record.snStatus = "claimed";
  record.assignee = assignee;
  record.claimSlackTs = claimSlackTs;
  await persist();
}

export async function listUnportedOlderThanHours(
  hours: number,
): Promise<PortingRecord[]> {
  const db = await load();
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  return db.porting.filter(
    (p) =>
      p.snStatus === "not-ported" && new Date(p.bhFixedAt).getTime() < cutoff,
  );
}
