import type { Bug } from "@/types/bug";
import { ChainBadge, StatusBadge } from "@/components/badges";
import { timeAgo } from "@/lib/format";

type Props = {
  bug: Bug;
  active: boolean;
  onSelect: (id: string) => void;
};

export function BugListItem({ bug, active, onSelect }: Props) {
  return (
    <button
      onClick={() => onSelect(bug.id)}
      className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors ${
        active
          ? "bg-ink-700 ring-1 ring-ink-500"
          : "hover:bg-ink-800 ring-1 ring-transparent"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="font-mono text-[11px] text-ink-300">{bug.id}</span>
        <StatusBadge status={bug.status} />
      </div>
      <div className="mt-1 text-sm text-ink-100 line-clamp-2 leading-snug">
        {bug.title}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <ChainBadge chain={bug.chain} />
        <span className="text-[11px] text-ink-400">
          {timeAgo(bug.openedAt)}
        </span>
      </div>
    </button>
  );
}
