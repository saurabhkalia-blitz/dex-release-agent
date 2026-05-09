import { useMemo, useState } from "react";
import { useAppStore } from "@/store/AppStore";
import { AddItemForm } from "@/components/release/AddItemForm";
import {
  ReleaseChainBadge,
  ReleaseStatusBadge,
  TypeBadge,
} from "@/components/release/ReleaseBadges";
import { timeAgo } from "@/lib/format";
import { sendReleaseListToSlack } from "@/lib/slack/sendReleaseList";

export function ThisWeekTab() {
  const { releaseItems, addReleaseItem, removeReleaseItem } = useAppStore();
  const [showAdd, setShowAdd] = useState(false);
  const [sendState, setSendState] = useState<
    | { state: "idle" }
    | { state: "sending" }
    | { state: "sent"; at: string }
    | { state: "error"; message: string }
  >({ state: "idle" });

  const grouped = useMemo(() => {
    return {
      shipped: releaseItems.filter(
        (r) => r.status === "shipped" || r.status === "merged",
      ),
      inQa: releaseItems.filter((r) => r.status === "in-qa"),
      inProgress: releaseItems.filter((r) => r.status === "in-progress"),
      known: releaseItems.filter((r) => r.status === "known-issue"),
    };
  }, [releaseItems]);

  async function handleSend() {
    setSendState({ state: "sending" });
    try {
      await sendReleaseListToSlack({ items: releaseItems });
      setSendState({ state: "sent", at: new Date().toISOString() });
    } catch (e) {
      setSendState({
        state: "error",
        message: e instanceof Error ? e.message : "Send failed",
      });
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-6 py-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">This week</h1>
          <p className="text-sm text-ink-400">
            {releaseItems.length} items accumulated this week · auto-populated
            from Slack, plus anything you add manually.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="rounded-md border border-ink-600 px-3 py-1.5 text-xs font-medium text-ink-100 hover:bg-ink-700"
          >
            {showAdd ? "Close" : "+ Add item"}
          </button>
          <button
            onClick={handleSend}
            disabled={sendState.state === "sending" || releaseItems.length === 0}
            className="rounded-md bg-violet-500 px-3 py-1.5 text-xs font-medium text-ink-900 hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sendState.state === "sending"
              ? "Sending…"
              : "Send release list to Slack"}
          </button>
        </div>
      </header>

      {sendState.state === "sent" && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          Posted to team channel at {new Date(sendState.at).toLocaleTimeString()}.
        </div>
      )}
      {sendState.state === "error" && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {sendState.message}
        </div>
      )}

      {showAdd && (
        <AddItemForm
          onAdd={addReleaseItem}
          onClose={() => setShowAdd(false)}
        />
      )}

      {releaseItems.length === 0 && (
        <div className="rounded-xl border border-dashed border-ink-600 bg-ink-800/40 px-6 py-12 text-center">
          <div className="text-sm text-ink-300">No activity this week yet</div>
          <p className="mt-1 text-xs text-ink-500">
            Post a bug, feature, or fix in your Slack channel — it'll land
            here automatically.
          </p>
        </div>
      )}

      <Section title="Shipped / merged" items={grouped.shipped} onRemove={removeReleaseItem} />
      <Section title="In QA" items={grouped.inQa} onRemove={removeReleaseItem} />
      <Section title="In progress" items={grouped.inProgress} onRemove={removeReleaseItem} />
      {grouped.known.length > 0 && (
        <Section title="Known issues" items={grouped.known} onRemove={removeReleaseItem} />
      )}
    </div>
  );
}

function Section({
  title,
  items,
  onRemove,
}: {
  title: string;
  items: ReturnType<typeof useAppStore>["releaseItems"];
  onRemove: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-800">
      <div className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="text-[11px] text-ink-400">{items.length}</span>
      </div>
      <ul className="divide-y divide-ink-700">
        {items.map((item) => (
          <li
            key={item.id}
            className="group flex items-start gap-3 px-4 py-3"
          >
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <TypeBadge type={item.type} />
                <ReleaseChainBadge chain={item.chain} />
                <ReleaseStatusBadge status={item.status} />
                {item.source === "slack" && (
                  <span className="rounded-md bg-ink-700 px-1.5 py-0.5 text-[10px] text-ink-300">
                    from Slack
                  </span>
                )}
              </div>
              <div className="mt-1.5 text-sm text-ink-100 leading-snug">
                {item.title}
              </div>
              <div className="mt-1 flex items-center gap-3 text-[11px] text-ink-400">
                {item.assignee && <span>{item.assignee}</span>}
                <span>{timeAgo(item.addedAt)}</span>
              </div>
            </div>
            <button
              onClick={() => onRemove(item.id)}
              className="opacity-0 group-hover:opacity-100 text-xs text-ink-400 hover:text-rose-400"
            >
              remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
