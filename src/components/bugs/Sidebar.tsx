import { useMemo, useState } from "react";
import type { Bug, Chain } from "@/types/bug";
import { BugListItem } from "@/components/bugs/BugListItem";

type Filter = "all" | Chain;

type Props = {
  bugs: Bug[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

export function Sidebar({ bugs, selectedId, onSelect }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return bugs.filter((b) => {
      if (filter !== "all" && b.chain !== filter) return false;
      if (query && !`${b.id} ${b.title}`.toLowerCase().includes(query.toLowerCase()))
        return false;
      return true;
    });
  }, [bugs, filter, query]);

  const counts = useMemo(
    () => ({
      all: bugs.length,
      blackhole: bugs.filter((b) => b.chain === "blackhole").length,
      supernova: bugs.filter((b) => b.chain === "supernova").length,
    }),
    [bugs],
  );

  return (
    <aside className="flex h-full w-[320px] shrink-0 flex-col border-r border-ink-700 bg-ink-800">
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-gradient-to-br from-blackhole-500 to-supernova-500" />
          <div>
            <div className="text-sm font-semibold">Bug Autopilot</div>
            <div className="text-[11px] text-ink-400">
              Blackhole &middot; Supernova
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 pb-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search bugs…"
          className="w-full rounded-md border border-ink-600 bg-ink-900 px-2.5 py-1.5 text-sm placeholder:text-ink-400 focus:border-ink-500 focus:outline-none"
        />
      </div>

      <div className="flex gap-1 px-4 pb-2 text-xs">
        {(["all", "blackhole", "supernova"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-md px-2 py-1 capitalize transition-colors ${
              filter === f
                ? "bg-ink-600 text-ink-100"
                : "text-ink-300 hover:bg-ink-700"
            }`}
          >
            {f} <span className="ml-1 text-ink-400">{counts[f]}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {filtered.length === 0 ? (
          <div className="px-3 py-8 text-center text-xs text-ink-400">
            {bugs.length === 0
              ? "Waiting for Slack messages…"
              : "No bugs match your filter."}
          </div>
        ) : (
          filtered.map((bug) => (
            <BugListItem
              key={bug.id}
              bug={bug}
              active={bug.id === selectedId}
              onSelect={onSelect}
            />
          ))
        )}
      </div>
    </aside>
  );
}
