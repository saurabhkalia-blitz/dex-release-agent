import { useState } from "react";
import type { AIAnalysis, Bug, PipelineStage } from "@/types/bug";
import { MetadataPanel } from "@/components/bugs/MetadataPanel";
import { PipelineTracker } from "@/components/bugs/PipelineTracker";
import { DiffViewer } from "@/components/bugs/DiffViewer";
import { AIAnalysisPanel } from "@/components/bugs/AIAnalysisPanel";
import { ActionBar } from "@/components/bugs/ActionBar";
import { analyzeDiff } from "@/lib/ai/analyzeDiff";

type Props = {
  bug: Bug;
  onUpdate: (patch: Partial<Bug>) => void;
};

export function MainPanel({ bug, onUpdate }: Props) {
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    if (!bug.diff?.trim()) return;
    setAnalyzing(true);
    setError(null);
    try {
      const analysis: AIAnalysis = await analyzeDiff({
        diff: bug.diff,
        chain: bug.chain,
        bugTitle: bug.title,
        bugDescription: bug.description,
      });
      onUpdate({ analysis });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to analyze diff.");
    } finally {
      setAnalyzing(false);
    }
  }

  function handleAdvance(next: PipelineStage) {
    onUpdate({ stage: next });
  }

  return (
    <main className="flex-1 overflow-y-auto bg-ink-900">
      <div className="mx-auto max-w-5xl space-y-4 px-6 py-6">
        <MetadataPanel bug={bug} />
        <PipelineTracker stage={bug.stage} onAdvance={handleAdvance} />
        <ActionBar
          bug={bug}
          onMarkFixReady={() =>
            onUpdate({ status: "fix-ready", stage: "dev-fixed" })
          }
          onGenerateChecklist={() => {
            /* wired in step 2 */
          }}
          onGeneratePR={() => {
            /* wired in step 2 */
          }}
        />
        <DiffViewer
          value={bug.diff ?? ""}
          onChange={(next) => onUpdate({ diff: next })}
          onAnalyze={handleAnalyze}
          analyzing={analyzing}
        />
        <AIAnalysisPanel
          analysis={bug.analysis}
          analyzing={analyzing}
          error={error}
        />
      </div>
    </main>
  );
}
