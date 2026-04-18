import type { Bug } from "@/types/bug";
import { ChainBadge, StatusBadge } from "@/components/badges";
import { timeAgo } from "@/lib/format";

export function MetadataPanel({ bug }: { bug: Bug }) {
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-800 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-ink-300">{bug.id}</span>
            <StatusBadge status={bug.status} />
            <ChainBadge chain={bug.chain} />
          </div>
          <h1 className="mt-2 text-lg font-semibold leading-snug">
            {bug.title}
          </h1>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4">
        <Field label="Reporter" value={bug.reporter} />
        <Field label="Assignee" value={bug.assignee ?? "—"} />
        <Field
          label="Branch"
          value={
            bug.branchName ? (
              <span className="font-mono text-xs text-ink-100">
                {bug.branchName}
              </span>
            ) : (
              "—"
            )
          }
        />
        <Field label="Opened" value={timeAgo(bug.openedAt)} />
      </dl>

      {bug.description && (
        <p className="mt-4 rounded-md bg-ink-900 p-3 text-sm text-ink-200 leading-relaxed">
          {bug.description}
        </p>
      )}
    </section>
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-ink-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-ink-100">{value}</dd>
    </div>
  );
}
