import { useEffect, useState } from "react";
import { Sidebar } from "@/components/bugs/Sidebar";
import { MainPanel } from "@/components/bugs/MainPanel";
import { useAppStore } from "@/store/AppStore";

export function ActiveBugsTab() {
  const { bugs, updateBug } = useAppStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Auto-select the first bug when one arrives, and clear selection if the
  // currently-selected bug disappears.
  useEffect(() => {
    if (bugs.length === 0) {
      if (selectedId !== null) setSelectedId(null);
      return;
    }
    if (!selectedId || !bugs.some((b) => b.id === selectedId)) {
      setSelectedId(bugs[0].id);
    }
  }, [bugs, selectedId]);

  const selected = bugs.find((b) => b.id === selectedId);

  return (
    <div className="flex h-full flex-1 overflow-hidden">
      <Sidebar bugs={bugs} selectedId={selectedId} onSelect={setSelectedId} />
      {selected ? (
        <MainPanel
          bug={selected}
          onUpdate={(patch) => updateBug(selected.id, patch)}
        />
      ) : (
        <main className="flex flex-1 items-center justify-center bg-ink-900">
          <div className="text-center">
            <div className="text-sm text-ink-300">No bugs yet</div>
            <p className="mt-1 text-xs text-ink-500">
              Post a bug in your Slack test channel — it'll appear here.
            </p>
          </div>
        </main>
      )}
    </div>
  );
}
