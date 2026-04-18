export type ClassifiedCategory = "bug" | "feature" | "fix" | "noise";

export type ClassifyMessageInput = {
  text: string;
  author?: string;
  channel?: string;
  threadContext?: string[];
};

export type ClassifyMessageOutput = {
  category: ClassifiedCategory;
  confidence: number;
  bug?: {
    title: string;
    chainGuess: "blackhole" | "supernova" | "unknown";
    suspectedComponent?: string;
    severityGuess?: "low" | "medium" | "high" | "critical";
  };
  releaseTitle?: string;
  reasoning: string;
};

export async function classifyMessage(
  input: ClassifyMessageInput,
): Promise<ClassifyMessageOutput> {
  const res = await fetch("/api/classify-message", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`classify-message failed: ${res.status}`);
  return (await res.json()) as ClassifyMessageOutput;
}
