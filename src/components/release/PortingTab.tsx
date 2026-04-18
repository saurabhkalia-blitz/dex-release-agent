import { useMemo } from "react";
import { useAppStore } from "@/store/AppStore";
import type { PortingItem } from "@/types/release";

const CURRENT_USER = "me"; // stub; wire real auth later

const SN_STATUS_LABELS: Record<PortingItem["snStatus"], string> = {
  "not-ported": "not ported",
  claimed: "claimed",
  "in-progress": "in progress",
  done: "done",
};

const SN_STATUS_STYLES: Record<PortingItem["snStatus"], string> = {
  "not-ported": "bg-rose-500/15 text-rose-400",
  claimed: "bg-sky-500/15 text-sky-400",
  "in-progress": "bg-violet-500/15 text-violet-400",
  done: "bg-emerald-500/15 text-emerald-400",
};

export function PortingTab() {
  const { porting, claimPorting } = useAppStore();

  const rows = useMemo(() => {
    return porting
      .map((p) => {
        const days = p.bhFixedAt
          ? Math.floor(
              (Date.now() - new Date(p.bhFixedAt).getTime()) /
                (1000 * 60 * 60 * 24),
            )
          : null;
        return { ...p, daysSinceFix: days };
      })
      .sort((a, b) => {
        const aRisk = a.portDeadlineWarning ? 0 : 1;
        const bRisk = b.portDeadlineWarning ? 0 : 1;
        if (aRisk !== bRisk) return aRisk - bRisk;
        return (b.daysSinceFix ?? -1) - (a.daysSinceFix ?? -1);
      });
  }, [porting]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <header className="mb-4">
        <h1 className="text-lg font-semibold">Cross-chain porting</h1>
        <p className="text-sm text-ink-400">
          Blackhole fixes that may need to be ported to Supernova. Rows in
          amber are unclaimed &gt; 24 hours.
        </p>
      </header>

      <div className="overflow-hidden rounded-xl border border-ink-700 bg-ink-800">
        <table className="w-full text-sm">
          <thead className="bg-ink-900 text-[11px] uppercase tracking-wide text-ink-400">
            <tr>
              <th className="px-4 py-2 text-left font-medium">Bug</th>
              <th className="px-4 py-2 text-left font-medium">BH status</th>
              <th className="px-4 py-2 text-left font-medium">SN status</th>
              <th className="px-4 py-2 text-left font-medium">Assignee</th>
              <th className="px-4 py-2 text-left font-medium">
                Since BH fix
              </th>
              <th className="px-4 py-2 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700">
            {rows.map((row) => (
              <tr
                key={row.bugId}
                className={
                  row.portDeadlineWarning
                    ? "bg-amber-500/5"
                    : "hover:bg-ink-700/40"
                }
              >
                <td className="px-4 py-3">
                  <div className="font-mono text-xs text-ink-300">
                    {row.bugId}
                  </div>
                  <div className="text-ink-100 leading-snug">{row.title}</div>
                </td>
                <td className="px-4 py-3 capitalize text-ink-200">
                  {row.bhStatus.replace("-", " ")}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-medium ${SN_STATUS_STYLES[row.snStatus]}`}
                  >
                    {SN_STATUS_LABELS[row.snStatus]}
                  </span>
                </td>
                <td className="px-4 py-3 text-ink-200">
                  {row.assignee ?? "—"}
                </td>
                <td className="px-4 py-3 text-ink-300">
                  {row.daysSinceFix === null
                    ? "—"
                    : row.daysSinceFix === 0
                      ? "today"
                      : `${row.daysSinceFix}d`}
                </td>
                <td className="px-4 py-3 text-right">
                  {row.snStatus === "not-ported" ? (
                    <button
                      onClick={() => claimPorting(row.bugId, CURRENT_USER)}
                      className="rounded-md bg-violet-500 px-2.5 py-1 text-xs font-medium text-ink-900 hover:bg-violet-400"
                    >
                      Claim
                    </button>
                  ) : row.snStatus === "done" ? (
                    <span className="text-xs text-emerald-400">✓ ported</span>
                  ) : (
                    <span className="text-xs text-ink-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
