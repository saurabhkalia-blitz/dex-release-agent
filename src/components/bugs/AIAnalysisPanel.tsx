import type { AIAnalysis } from "@/types/bug";

type Props = {
  analysis: AIAnalysis | undefined;
  analyzing: boolean;
  error: string | null;
};

export function AIAnalysisPanel({ analysis, analyzing, error }: Props) {
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-800 p-4">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 to-sky-500 text-[10px] font-bold text-ink-900">
          AI
        </div>
        <h2 className="text-sm font-semibold text-ink-100">Claude analysis</h2>
      </div>

      {analyzing && <SkeletonBlock />}

      {!analyzing && error && (
        <div className="rounded-md bg-rose-500/10 p-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {!analyzing && !error && !analysis && (
        <div className="rounded-md bg-ink-900 p-4 text-sm text-ink-400">
          Paste a diff and click{" "}
          <span className="text-ink-200">Analyze with Claude</span> to get root
          cause, flagged edge cases, and a suggested fix.
        </div>
      )}

      {!analyzing && analysis && (
        <div className="space-y-4">
          <Block title="Root cause">
            <p className="text-sm leading-relaxed text-ink-100">
              {analysis.rootCause}
            </p>
          </Block>

          <Block title={`Edge cases (${analysis.edgeCases.length})`}>
            {analysis.edgeCases.length === 0 ? (
              <p className="text-sm text-ink-400">
                No edge cases flagged by Claude.
              </p>
            ) : (
              <ul className="space-y-1.5 text-sm text-ink-100">
                {analysis.edgeCases.map((e, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                    <span className="leading-relaxed">{e}</span>
                  </li>
                ))}
              </ul>
            )}
          </Block>

          <Block title="Suggested fix">
            <p className="mb-2 text-sm text-ink-200">
              {analysis.suggestedFix.summary}
            </p>
            <pre className="overflow-auto rounded-md border border-ink-600 bg-ink-900 p-3 font-mono text-xs text-ink-100">
              <code>{analysis.suggestedFix.code}</code>
            </pre>
          </Block>

          {analysis.qaChecklist && analysis.qaChecklist.length > 0 && (
            <Block title={`QA checklist (${analysis.qaChecklist.length})`}>
              <ul className="space-y-1.5 text-sm text-ink-100">
                {analysis.qaChecklist.map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </Block>
          )}

          {analysis.prDescription && (
            <Block title="Draft PR description">
              <p className="mb-2 text-sm text-ink-200">{analysis.prDescription.title}</p>
              <pre className="overflow-auto rounded-md border border-ink-600 bg-ink-900 p-3 font-mono text-xs text-ink-100">
                <code>{analysis.prDescription.body}</code>
              </pre>
            </Block>
          )}
        </div>
      )}
    </section>
  );
}

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 text-[11px] uppercase tracking-wide text-ink-400">
        {title}
      </div>
      {children}
    </div>
  );
}

function SkeletonBlock() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-3 w-1/3 rounded bg-ink-700" />
      <div className="h-3 w-full rounded bg-ink-700" />
      <div className="h-3 w-5/6 rounded bg-ink-700" />
      <div className="mt-4 h-3 w-1/4 rounded bg-ink-700" />
      <div className="h-3 w-3/4 rounded bg-ink-700" />
      <div className="h-3 w-2/3 rounded bg-ink-700" />
    </div>
  );
}
