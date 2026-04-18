import { useState } from "react";
import { Sidebar } from "@/components/bugs/Sidebar";
import { MainPanel } from "@/components/bugs/MainPanel";
import { useAppStore } from "@/store/AppStore";

export function ActiveBugsTab() {
  const { bugs, updateBug } = useAppStore();
  const [selectedId, setSelectedId] = useState<string>(bugs[0]?.id ?? "");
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
        <main className="flex flex-1 items-center justify-center text-ink-400">
          Select a bug from the sidebar.
        </main>
      )}
    </div>
  );
}
