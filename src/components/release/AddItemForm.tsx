import { useState } from "react";
import type {
  ReleaseItem,
  ReleaseItemChain,
  ReleaseItemStatus,
  ReleaseItemType,
} from "@/types/release";

type Props = {
  onAdd: (item: ReleaseItem) => void;
  onClose: () => void;
};

const TYPES: ReleaseItemType[] = ["bug", "feature", "hotfix"];
const CHAINS: ReleaseItemChain[] = ["blackhole", "supernova", "both"];
const STATUSES: ReleaseItemStatus[] = [
  "in-progress",
  "in-qa",
  "merged",
  "shipped",
  "known-issue",
];

export function AddItemForm({ onAdd, onClose }: Props) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ReleaseItemType>("bug");
  const [chain, setChain] = useState<ReleaseItemChain>("blackhole");
  const [status, setStatus] = useState<ReleaseItemStatus>("in-progress");
  const [assignee, setAssignee] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const item: ReleaseItem = {
      id: `rel-${Date.now().toString(36)}`,
      title: title.trim(),
      type,
      chain,
      status,
      assignee: assignee.trim() || undefined,
      addedAt: new Date().toISOString(),
      source: "manual",
    };
    onAdd(item);
    onClose();
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-xl border border-ink-600 bg-ink-800 p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Add release item</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-ink-400 hover:text-ink-200"
        >
          cancel
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="col-span-2">
          <span className="text-[11px] uppercase tracking-wide text-ink-400">
            Title
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Limit order UI — add expiry picker"
            className="mt-1 w-full rounded-md border border-ink-600 bg-ink-900 px-2.5 py-1.5 text-sm placeholder:text-ink-400 focus:border-ink-500 focus:outline-none"
          />
        </label>
        <Select
          label="Type"
          value={type}
          onChange={(v) => setType(v as ReleaseItemType)}
          options={TYPES}
        />
        <Select
          label="Chain"
          value={chain}
          onChange={(v) => setChain(v as ReleaseItemChain)}
          options={CHAINS}
        />
        <Select
          label="Status"
          value={status}
          onChange={(v) => setStatus(v as ReleaseItemStatus)}
          options={STATUSES}
        />
        <label>
          <span className="text-[11px] uppercase tracking-wide text-ink-400">
            Assignee
          </span>
          <input
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            placeholder="rohan.dev"
            className="mt-1 w-full rounded-md border border-ink-600 bg-ink-900 px-2.5 py-1.5 text-sm placeholder:text-ink-400 focus:border-ink-500 focus:outline-none"
          />
        </label>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          type="submit"
          disabled={!title.trim()}
          className="rounded-md bg-violet-500 px-3 py-1.5 text-xs font-medium text-ink-900 hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Add item
        </button>
      </div>
    </form>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label>
      <span className="text-[11px] uppercase tracking-wide text-ink-400">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-md border border-ink-600 bg-ink-900 px-2.5 py-1.5 text-sm focus:border-ink-500 focus:outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
