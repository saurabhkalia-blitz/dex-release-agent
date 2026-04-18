import type {
  ReleaseItemChain,
  ReleaseItemStatus,
  ReleaseItemType,
} from "@/types/release";

const TYPE_STYLES: Record<ReleaseItemType, string> = {
  bug: "bg-rose-500/15 text-rose-400",
  feature: "bg-emerald-500/15 text-emerald-400",
  hotfix: "bg-amber-500/15 text-amber-400",
};

export function TypeBadge({ type }: { type: ReleaseItemType }) {
  return (
    <span
      className={`rounded-md px-2 py-0.5 text-xs font-medium capitalize ${TYPE_STYLES[type]}`}
    >
      {type}
    </span>
  );
}

const STATUS_STYLES: Record<ReleaseItemStatus, { label: string; cls: string }> =
  {
    "in-progress": {
      label: "in progress",
      cls: "bg-sky-500/15 text-sky-400",
    },
    "in-qa": { label: "in QA", cls: "bg-violet-500/15 text-violet-400" },
    merged: { label: "merged", cls: "bg-indigo-500/15 text-indigo-400" },
    shipped: { label: "shipped", cls: "bg-emerald-500/15 text-emerald-400" },
    "known-issue": {
      label: "known issue",
      cls: "bg-amber-500/15 text-amber-400",
    },
  };

export function ReleaseStatusBadge({ status }: { status: ReleaseItemStatus }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${s.cls}`}>
      {s.label}
    </span>
  );
}

export function ReleaseChainBadge({ chain }: { chain: ReleaseItemChain }) {
  if (chain === "both") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-blackhole-500/15 to-supernova-500/15 px-2 py-0.5 text-xs font-medium text-ink-100">
        <span className="h-1.5 w-1.5 rounded-full bg-blackhole-500" />
        <span className="h-1.5 w-1.5 rounded-full bg-supernova-500" />
        Both
      </span>
    );
  }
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
