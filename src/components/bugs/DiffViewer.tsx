import { useMemo, useState } from "react";

type Props = {
  value: string;
  onChange: (next: string) => void;
  onAnalyze: () => void;
  analyzing: boolean;
};

export function DiffViewer({ value, onChange, onAnalyze, analyzing }: Props) {
  const [mode, setMode] = useState<"edit" | "preview">(
    value ? "preview" : "edit",
  );

  const lines = useMemo(() => value.split("\n"), [value]);

  return (
    <section className="rounded-xl border border-ink-700 bg-ink-800 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-ink-100">Branch diff</h2>
          <p className="text-[11px] text-ink-400">
            Paste the output of <span className="font-mono">git diff</span> on
            your fix branch.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md bg-ink-900 p-0.5 text-xs">
            {(["edit", "preview"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded px-2 py-1 capitalize transition-colors ${
                  mode === m
                    ? "bg-ink-600 text-ink-100"
                    : "text-ink-400 hover:text-ink-200"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            onClick={onAnalyze}
            disabled={!value.trim() || analyzing}
            className="rounded-md bg-violet-500 px-3 py-1.5 text-xs font-medium text-ink-900 hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analyzing ? "Analyzing…" : "Analyze with Claude"}
          </button>
        </div>
      </div>

      {mode === "edit" ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="diff --git a/…"
          spellCheck={false}
          className="h-64 w-full resize-y rounded-md border border-ink-600 bg-ink-900 p-3 font-mono text-xs text-ink-100 placeholder:text-ink-400 focus:border-ink-500 focus:outline-none"
        />
      ) : (
        <pre className="h-64 overflow-auto rounded-md border border-ink-600 bg-ink-900 p-3 font-mono text-xs leading-relaxed">
          {value ? (
            lines.map((line, i) => <DiffLine key={i} line={line} />)
          ) : (
            <span className="text-ink-400">No diff pasted yet.</span>
          )}
        </pre>
      )}
    </section>
  );
}

function DiffLine({ line }: { line: string }) {
  let cls = "text-ink-200";
  if (line.startsWith("+") && !line.startsWith("+++"))
    cls = "text-emerald-400 bg-emerald-500/5";
  else if (line.startsWith("-") && !line.startsWith("---"))
    cls = "text-rose-400 bg-rose-500/5";
  else if (line.startsWith("@@")) cls = "text-sky-400";
  else if (line.startsWith("diff --git") || line.startsWith("index "))
    cls = "text-ink-400";
  return <div className={`whitespace-pre ${cls}`}>{line || " "}</div>;
}
