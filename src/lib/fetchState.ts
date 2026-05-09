import type { Bug } from "@/types/bug";
import type {
  PRQueueItem,
  PortingItem,
  ReleaseItem,
} from "@/types/release";

export type WireState = {
  bugs: Bug[];
  releaseItems: ReleaseItem[];
  porting: PortingItem[];
  prQueue: PRQueueItem[];
};

export async function fetchWireState(): Promise<WireState> {
  const res = await fetch("/api/state");
  if (!res.ok) throw new Error(`/api/state failed: ${res.status}`);
  return (await res.json()) as WireState;
}
