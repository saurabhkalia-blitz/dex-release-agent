export type Chain = "blackhole" | "supernova";

export type BugStatus = "open" | "fix-ready" | "in-qa" | "done";

export type PipelineStage =
  | "filed"
  | "dev-fixed"
  | "qa-1"
  | "qa-2"
  | "pr-raised";

export const PIPELINE_ORDER: PipelineStage[] = [
  "filed",
  "dev-fixed",
  "qa-1",
  "qa-2",
  "pr-raised",
];

export const PIPELINE_LABELS: Record<PipelineStage, string> = {
  filed: "Bug filed",
  "dev-fixed": "Dev fixed",
  "qa-1": "QA 1",
  "qa-2": "QA 2",
  "pr-raised": "PR raised",
};

export type AIAnalysis = {
  rootCause: string;
  edgeCases: string[];
  suggestedFix: {
    summary: string;
    language: string;
    code: string;
  };
  qaChecklist?: string[];
  prDescription?: {
    title: string;
    body: string;
  };
};

export type Bug = {
  id: string;
  title: string;
  chain: Chain;
  status: BugStatus;
  stage: PipelineStage;
  reporter: string;
  assignee?: string;
  branchName?: string;
  openedAt: string; // ISO
  slackThreadTs?: string;
  slackChannel?: string;
  description?: string;
  diff?: string;
  analysis?: AIAnalysis;
};
