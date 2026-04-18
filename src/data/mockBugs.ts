import type { Bug } from "@/types/bug";

export const mockBugs: Bug[] = [
  {
    id: "BUG-482",
    title: "Swap quote stale after chain switch",
    chain: "blackhole",
    status: "fix-ready",
    stage: "dev-fixed",
    reporter: "priya.qa",
    assignee: "rohan.dev",
    branchName: "fix/swap-quote-stale-482",
    openedAt: "2026-04-17T09:12:00Z",
    description:
      "After switching network from Avalanche to Fuji testnet, the swap quote panel keeps showing the previous chain's token pair prices for ~8 seconds.",
    diff: `diff --git a/src/hooks/useSwapQuote.ts b/src/hooks/useSwapQuote.ts
@@
-  const { data } = useQuery({
-    queryKey: ["swapQuote", tokenIn, tokenOut],
-    queryFn: () => fetchQuote(tokenIn, tokenOut),
-  });
+  const chainId = useChainId();
+  const { data } = useQuery({
+    queryKey: ["swapQuote", chainId, tokenIn, tokenOut],
+    queryFn: () => fetchQuote(chainId, tokenIn, tokenOut),
+  });
`,
  },
  {
    id: "BUG-485",
    title: "Add-liquidity modal: slippage resets to 0.5%",
    chain: "supernova",
    status: "open",
    stage: "filed",
    reporter: "ishaan.qa",
    openedAt: "2026-04-18T02:40:00Z",
    description:
      "Slippage input resets every time the modal re-renders from price tick updates.",
  },
  {
    id: "BUG-478",
    title: "Router approval sent to wrong spender on v2 pools",
    chain: "blackhole",
    status: "in-qa",
    stage: "qa-1",
    reporter: "priya.qa",
    assignee: "meera.dev",
    branchName: "fix/router-approval-spender-478",
    openedAt: "2026-04-15T14:05:00Z",
  },
  {
    id: "BUG-471",
    title: "Gas estimate crashes when pool has zero reserves",
    chain: "supernova",
    status: "done",
    stage: "pr-raised",
    reporter: "ishaan.qa",
    assignee: "rohan.dev",
    branchName: "fix/gas-estimate-zero-reserves-471",
    openedAt: "2026-04-12T11:20:00Z",
  },
  {
    id: "BUG-490",
    title: "Wallet connect button stuck in loading after reject",
    chain: "supernova",
    status: "open",
    stage: "filed",
    reporter: "ishaan.qa",
    openedAt: "2026-04-18T08:01:00Z",
  },
];
