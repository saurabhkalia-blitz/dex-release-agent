import type { BugStatus, Chain } from "@/types/bug";

export function ChainBadge({ chain }: { chain: Chain }) {
  const isBlackhole = chain === "blackhole";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${
        isBlackhole
          ? "bg-blackhole-500/15 text-blackhole-500"
          : "bg-supernova-500/15 text-supernova-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isBlackhole ? "bg-blackhole-500" : "bg-supernova-500"
        }`}
      />
      {isBlackhole ? "Blackhole" : "Supernova"}
    </span>
  );
}

const STATUS_STYLES: Record<BugStatus, { label: string; cls: string }> = {
  open: { label: "open", cls: "bg-amber-500/15 text-amber-400" },
  "fix-ready": { label: "fix ready", cls: "bg-violet-500/15 text-violet-400" },
  "in-qa": { label: "in QA", cls: "bg-sky-500/15 text-sky-400" },
  done: { label: "done", cls: "bg-emerald-500/15 text-emerald-400" },
};

export function StatusBadge({ status }: { status: BugStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${s.cls}`}
    >
      {s.label}
    </span>
  );
}
