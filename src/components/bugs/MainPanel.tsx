import { useState } from "react";
import type { AIAnalysis, Bug, PipelineStage } from "@/types/bug";
import { MetadataPanel } from "@/components/bugs/MetadataPanel";
import { PipelineTracker } from "@/components/bugs/PipelineTracker";
import { DiffViewer } from "@/components/bugs/DiffViewer";
import { AIAnalysisPanel } from "@/components/bugs/AIAnalysisPanel";
import { ActionBar } from "@/components/bugs/ActionBar";
import { analyzeDiff } from "@/lib/ai/analyzeDiff";
import { generateQAChecklist } from "@/lib/ai/generateQAChecklist";
import { generatePRDescription } from "@/lib/ai/generatePRDescription";

type Props = {
  bug: Bug;
  onUpdate: (patch: Partial<Bug>) => void;
};

export function MainPanel({ bug, onUpdate }: Props) {
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    if (!bug.branchName?.trim()) return;
    setAnalyzing(true);
    setError(null);
    try {
      const analysis: AIAnalysis = await analyzeDiff({
        branchName: bug.branchName,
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

  async function handleMarkFixReady() {
    setError(null);
    try {
      const res = await fetch("/api/bugs/mark-fix-ready", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          bugId: bug.id,
          title: bug.title,
          channel: bug.slackChannel,
          threadTs: bug.slackThreadTs,
        }),
      });
      if (!res.ok) {
        throw new Error(`/api/bugs/mark-fix-ready failed: ${res.status}`);
      }
      onUpdate({ status: "fix-ready", stage: "dev-fixed" });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to notify Slack for fix-ready.",
      );
    }
  }

  async function handleGenerateChecklist() {
    if (!bug.branchName?.trim()) {
      setError("Add a fix branch name first.");
      return;
    }
    setError(null);
    try {
      const out = await generateQAChecklist({
        bugTitle: bug.title,
        bugDescription: bug.description,
        chain: bug.chain,
        branchName: bug.branchName,
        rootCause: bug.analysis?.rootCause,
      });
      onUpdate({
        analysis: {
          rootCause:
            bug.analysis?.rootCause ??
            "Generated checklist without root-cause analysis.",
          edgeCases: bug.analysis?.edgeCases ?? [],
          suggestedFix: bug.analysis?.suggestedFix ?? {
            summary: "Run Analyze with Claude to include suggested code changes.",
            language: "text",
            code: "",
          },
          qaChecklist: out.items,
          prDescription: bug.analysis?.prDescription,
        },
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to generate QA checklist.",
      );
    }
  }

  async function handleGeneratePR() {
    if (!bug.branchName?.trim()) {
      setError("Add a fix branch name first.");
      return;
    }
    setError(null);
    try {
      const out = await generatePRDescription({
        bugId: bug.id,
        bugTitle: bug.title,
        bugDescription: bug.description,
        chain: bug.chain,
        branchName: bug.branchName,
        rootCause: bug.analysis?.rootCause,
        qaTestSummary: bug.analysis?.qaChecklist?.join("\n"),
      });
      onUpdate({
        analysis: {
          rootCause:
            bug.analysis?.rootCause ??
            "Generated PR draft without root-cause analysis.",
          edgeCases: bug.analysis?.edgeCases ?? [],
          suggestedFix: bug.analysis?.suggestedFix ?? {
            summary: "Run Analyze with Claude to include suggested code changes.",
            language: "text",
            code: "",
          },
          qaChecklist: bug.analysis?.qaChecklist,
          prDescription: out,
        },
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to draft PR description.",
      );
    }
  }

  return (
    <main className="flex-1 overflow-y-auto bg-ink-900">
      <div className="mx-auto max-w-5xl space-y-4 px-6 py-6">
        <MetadataPanel bug={bug} />
        <PipelineTracker stage={bug.stage} onAdvance={handleAdvance} />
        <ActionBar
          bug={bug}
          onMarkFixReady={handleMarkFixReady}
          onGenerateChecklist={handleGenerateChecklist}
          onGeneratePR={handleGeneratePR}
        />
        <DiffViewer
          branchName={bug.branchName}
          onBranchNameChange={(next) => onUpdate({ branchName: next })}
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
