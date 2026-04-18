import type { TabId } from "@/types/nav";

type Props = {
  active: TabId;
  onChange: (id: TabId) => void;
  counts: Record<TabId, number>;
};

const TABS: { id: TabId; label: string }[] = [
  { id: "bugs", label: "Active Bugs" },
  { id: "this-week", label: "This Week" },
  { id: "porting", label: "Cross-Chain Porting" },
  { id: "pr-queue", label: "PR Queue" },
];

export function TopBar({ active, onChange, counts }: Props) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b border-ink-700 bg-ink-800 px-3">
      <div className="mr-2 flex items-center gap-2 pl-1">
        <div className="h-6 w-6 rounded-md bg-gradient-to-br from-blackhole-500 to-supernova-500" />
        <span className="text-sm font-semibold">Bug Autopilot</span>
      </div>
      <nav className="flex items-center gap-0.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              active === t.id
                ? "bg-ink-700 text-ink-100"
                : "text-ink-300 hover:bg-ink-700/60"
            }`}
          >
            {t.label}
            {counts[t.id] > 0 && (
              <span className="ml-2 rounded bg-ink-900 px-1.5 py-0.5 text-[10px] font-medium text-ink-300">
                {counts[t.id]}
              </span>
            )}
          </button>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2 pr-1 text-xs text-ink-400">
        <span className="hidden md:inline">Blackhole · Supernova</span>
      </div>
    </header>
  );
}
