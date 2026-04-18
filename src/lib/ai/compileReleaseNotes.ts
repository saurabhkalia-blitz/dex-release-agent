export type ReleaseItemForNotes = {
  title: string;
  type: "bug" | "feature" | "hotfix";
  chain: "blackhole" | "supernova" | "both";
  status: "in-progress" | "in-qa" | "merged" | "shipped" | "known-issue";
  assignee?: string;
};

export type CompileReleaseNotesInput = {
  weekOf: string;
  items: ReleaseItemForNotes[];
};

export type CompileReleaseNotesOutput = { markdown: string };

export async function compileReleaseNotes(
  input: CompileReleaseNotesInput,
): Promise<CompileReleaseNotesOutput> {
  const res = await fetch("/api/compile-release-notes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(`compile-release-notes failed: ${res.status}`);
  return (await res.json()) as CompileReleaseNotesOutput;
}
