import {
  PIPELINE_LABELS,
  PIPELINE_ORDER,
  type PipelineStage,
} from "@/types/bug";

type Props = {
  stage: PipelineStage;
  onAdvance?: (next: PipelineStage) => void;
};

export function PipelineTracker({ stage, onAdvance }: Props) {
  const currentIdx = PIPELINE_ORDER.indexOf(stage);

  return (
    <section className="rounded-xl border border-ink-700 bg-ink-800 p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink-100">Pipeline</h2>
        {onAdvance && currentIdx < PIPELINE_ORDER.length - 1 && (
          <button
            onClick={() => onAdvance(PIPELINE_ORDER[currentIdx + 1])}
            className="rounded-md bg-ink-600 px-2.5 py-1 text-xs font-medium text-ink-100 hover:bg-ink-500"
          >
            Advance →
          </button>
        )}
      </div>

      <ol className="flex items-center">
        {PIPELINE_ORDER.map((s, i) => {
          const done = i < currentIdx;
          const current = i === currentIdx;
          return (
            <li key={s} className="flex flex-1 items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ring-2 ring-offset-2 ring-offset-ink-800 ${
                    done
                      ? "bg-emerald-500 text-ink-900 ring-emerald-500"
                      : current
                        ? "bg-violet-500 text-ink-900 ring-violet-500"
                        : "bg-ink-700 text-ink-400 ring-ink-600"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </div>
                <div
                  className={`mt-1.5 whitespace-nowrap text-[11px] ${
                    current
                      ? "text-ink-100 font-medium"
                      : done
                        ? "text-ink-200"
                        : "text-ink-400"
                  }`}
                >
                  {PIPELINE_LABELS[s]}
                </div>
              </div>
              {i < PIPELINE_ORDER.length - 1 && (
                <div
                  className={`mx-2 h-px flex-1 ${
                    i < currentIdx ? "bg-emerald-500/60" : "bg-ink-600"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
