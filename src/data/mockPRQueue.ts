import type { PRQueueItem } from "@/types/release";

export const mockPRQueue: PRQueueItem[] = [
  {
    bugId: "BUG-471",
    title: "Gas estimate crashes when pool has zero reserves",
    chain: "supernova",
    branchName: "fix/gas-estimate-zero-reserves-471",
    readyAt: "2026-04-14T09:55:00Z",
    draft: {
      title: "BUG-471 — Guard gas estimation against zero-reserve pools",
      body: `### Root cause\n\`estimateGas\` divided by pool reserves without checking for zero, throwing \`DivisionByZero\` on freshly-created pools.\n\n### Fix approach\nReturn a fallback estimate of \`21000\` when either reserve is zero. Added a unit test for the zero-reserve path.\n\n### Chain\nSupernova (Ethereum)\n\n### Testing performed\n- Swap UI on a freshly-created pair → estimate no longer crashes\n- Existing non-zero pools unchanged\n- Unit test added in \`useSwapGas.test.ts\``,
    },
  },
];
