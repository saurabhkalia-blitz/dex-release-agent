import { useState } from "react";
import { AppStoreProvider, useAppStore } from "@/store/AppStore";
import { TopBar } from "@/components/TopBar";
import { ActiveBugsTab } from "@/components/bugs/ActiveBugsTab";
import { ThisWeekTab } from "@/components/release/ThisWeekTab";
import { PortingTab } from "@/components/release/PortingTab";
import { PRQueueTab } from "@/components/release/PRQueueTab";
import type { TabId } from "@/types/nav";

function Shell() {
  const [tab, setTab] = useState<TabId>("bugs");
  const { bugs, releaseItems, porting, prQueue } = useAppStore();

  const counts: Record<TabId, number> = {
    bugs: bugs.filter((b) => b.status !== "done").length,
    "this-week": releaseItems.length,
    porting: porting.filter((p) => p.snStatus === "not-ported").length,
    "pr-queue": prQueue.length,
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden">
      <TopBar active={tab} onChange={setTab} counts={counts} />
      <div className="flex flex-1 overflow-hidden">
        {tab === "bugs" && <ActiveBugsTab />}
        {tab === "this-week" && (
          <main className="flex-1 overflow-y-auto bg-ink-900">
            <ThisWeekTab />
          </main>
        )}
        {tab === "porting" && (
          <main className="flex-1 overflow-y-auto bg-ink-900">
            <PortingTab />
          </main>
        )}
        {tab === "pr-queue" && (
          <main className="flex-1 overflow-hidden bg-ink-900">
            <PRQueueTab />
          </main>
        )}
      </div>
    </div>
  );
}

export function App() {
  return (
    <AppStoreProvider>
      <Shell />
    </AppStoreProvider>
  );
}
