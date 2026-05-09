type Props = {
  branchName?: string;
  onBranchNameChange: (next: string) => void;
  onAnalyze: () => void;
  analyzing: boolean;
};

export function DiffViewer({
  branchName,
  onBranchNameChange,
  onAnalyze,
  analyzing,
}: Props) {
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-800 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-ink-100">Fix branch</h2>
          <p className="text-[11px] text-ink-400">
            Enter the fix branch name. Diff is generated automatically from your
            local repo.
          </p>
        </div>
        <button
          onClick={onAnalyze}
          disabled={!branchName?.trim() || analyzing}
          className="rounded-md bg-violet-500 px-3 py-1.5 text-xs font-medium text-ink-900 hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {analyzing ? "Analyzing…" : "Analyze with Claude"}
        </button>
      </div>

      <input
        value={branchName ?? ""}
        onChange={(e) => onBranchNameChange(e.target.value)}
        placeholder="e.g. fix/bug-501-toast-duplicate"
        className="w-full rounded-md border border-ink-600 bg-ink-900 px-3 py-2 font-mono text-xs text-ink-100 placeholder:text-ink-400 focus:border-ink-500 focus:outline-none"
      />
    </section>
  );
}
