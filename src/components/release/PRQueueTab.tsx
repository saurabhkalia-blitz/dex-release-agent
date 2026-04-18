import { useState } from "react";
import { useAppStore } from "@/store/AppStore";
import { ChainBadge } from "@/components/badges";
import { timeAgo } from "@/lib/format";
import type { PRQueueItem } from "@/types/release";

export function PRQueueTab() {
  const { prQueue } = useAppStore();
  const [activeId, setActiveId] = useState<string | null>(
    prQueue[0]?.bugId ?? null,
  );
  const active = prQueue.find((p) => p.bugId === activeId) ?? null;

  return (
    <div className="flex h-full">
      <aside className="w-[340px] shrink-0 border-r border-ink-700 bg-ink-800">
        <div className="border-b border-ink-700 px-4 py-3">
          <h2 className="text-sm font-semibold">Ready to open</h2>
          <p className="text-[11px] text-ink-400">
            {prQueue.length} bug{prQueue.length === 1 ? "" : "s"} passed QA ·
            review and submit.
          </p>
        </div>
        <div className="divide-y divide-ink-700">
          {prQueue.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-ink-400">
              No PRs queued.
            </div>
          ) : (
            prQueue.map((pr) => (
              <QueueRow
                key={pr.bugId}
                pr={pr}
                active={pr.bugId === activeId}
                onSelect={() => setActiveId(pr.bugId)}
              />
            ))
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto bg-ink-900">
        {active ? (
          <PRDraftView pr={active} />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-400">
            Select a PR draft to review.
          </div>
        )}
      </main>
    </div>
  );
}

function QueueRow({
  pr,
  active,
  onSelect,
}: {
  pr: PRQueueItem;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={`block w-full px-4 py-3 text-left transition-colors ${
        active ? "bg-ink-700" : "hover:bg-ink-800/80"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-ink-300">{pr.bugId}</span>
        <span className="text-[11px] text-ink-400">{timeAgo(pr.readyAt)}</span>
      </div>
      <div className="mt-1 text-sm text-ink-100 leading-snug line-clamp-2">
        {pr.title}
      </div>
      <div className="mt-2">
        <ChainBadge chain={pr.chain} />
      </div>
    </button>
  );
}

function PRDraftView({ pr }: { pr: PRQueueItem }) {
  const [title, setTitle] = useState(pr.draft.title);
  const [body, setBody] = useState(pr.draft.body);
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="mx-auto max-w-3xl px-6 py-6">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-ink-300">{pr.bugId}</span>
          <ChainBadge chain={pr.chain} />
          <span className="font-mono text-[11px] text-ink-400">
            {pr.branchName}
          </span>
        </div>
        <button
          onClick={() => {
            setSubmitting(true);
            setTimeout(() => setSubmitting(false), 800); // stub
          }}
          disabled={submitting}
          className="rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-medium text-ink-900 hover:bg-emerald-400 disabled:opacity-50"
        >
          {submitting ? "Opening…" : "Open PR on GitHub"}
        </button>
      </div>

      <label className="block">
        <span className="text-[11px] uppercase tracking-wide text-ink-400">
          PR title
        </span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 w-full rounded-md border border-ink-600 bg-ink-800 px-3 py-2 text-sm focus:border-ink-500 focus:outline-none"
        />
      </label>

      <label className="mt-4 block">
        <span className="text-[11px] uppercase tracking-wide text-ink-400">
          PR body (markdown)
        </span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="mt-1 h-[420px] w-full resize-y rounded-md border border-ink-600 bg-ink-800 p-3 font-mono text-xs leading-relaxed focus:border-ink-500 focus:outline-none"
        />
      </label>
    </div>
  );
}
