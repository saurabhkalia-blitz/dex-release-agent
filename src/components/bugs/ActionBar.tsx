import type { Bug } from "@/types/bug";

type Props = {
  bug: Bug;
  onMarkFixReady: () => void;
  onGenerateChecklist: () => void;
  onGeneratePR: () => void;
};

export function ActionBar({
  bug,
  onMarkFixReady,
  onGenerateChecklist,
  onGeneratePR,
}: Props) {
  return (
    <section className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-700 bg-ink-800 p-3">
      <button
        onClick={onMarkFixReady}
        disabled={bug.status === "fix-ready" || bug.status === "done"}
        className="rounded-md bg-violet-500 px-3 py-1.5 text-xs font-medium text-ink-900 hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Mark fix ready → notify QA on Slack
      </button>
      <button
        onClick={onGenerateChecklist}
        className="rounded-md border border-ink-600 px-3 py-1.5 text-xs font-medium text-ink-100 hover:bg-ink-700"
      >
        Generate QA checklist
      </button>
      <button
        onClick={onGeneratePR}
        className="rounded-md border border-ink-600 px-3 py-1.5 text-xs font-medium text-ink-100 hover:bg-ink-700"
      >
        Draft PR description
      </button>
    </section>
  );
}
