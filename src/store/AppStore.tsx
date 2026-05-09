import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import type { Bug } from "@/types/bug";
import type {
  PRQueueItem,
  PortingItem,
  ReleaseItem,
} from "@/types/release";
import { fetchWireState, type WireState } from "@/lib/fetchState";

type State = {
  bugs: Bug[];
  releaseItems: ReleaseItem[];
  porting: PortingItem[];
  prQueue: PRQueueItem[];
  hydrated: boolean;
  lastError: string | null;
};

type Action =
  | { type: "hydrate"; data: WireState }
  | { type: "hydrate/error"; message: string }
  | { type: "bug/update"; id: string; patch: Partial<Bug> }
  | { type: "release/add"; item: ReleaseItem }
  | { type: "release/update"; id: string; patch: Partial<ReleaseItem> }
  | { type: "release/remove"; id: string }
  | { type: "porting/claim"; bugId: string; assignee: string }
  | { type: "porting/advance"; bugId: string; snStatus: PortingItem["snStatus"] };

const initialState: State = {
  bugs: [],
  releaseItems: [],
  porting: [],
  prQueue: [],
  hydrated: false,
  lastError: null,
};

// Merge server bugs with existing client state, preserving client-only fields
// (diff textarea, Claude analysis) keyed by id.
function mergeBugs(incoming: Bug[], existing: Bug[]): Bug[] {
  const byId = new Map(existing.map((b) => [b.id, b]));
  return incoming.map((server) => {
    const prior = byId.get(server.id);
    if (!prior) return server;
    return {
      ...server,
      diff: prior.diff ?? server.diff,
      analysis: prior.analysis ?? server.analysis,
      stage: prior.stage ?? server.stage,
    };
  });
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return {
        ...state,
        bugs: mergeBugs(action.data.bugs, state.bugs),
        releaseItems: action.data.releaseItems,
        porting: action.data.porting,
        prQueue: action.data.prQueue,
        hydrated: true,
        lastError: null,
      };
    case "hydrate/error":
      return { ...state, lastError: action.message };
    case "bug/update":
      return {
        ...state,
        bugs: state.bugs.map((b) =>
          b.id === action.id ? { ...b, ...action.patch } : b,
        ),
      };
    case "release/add":
      return { ...state, releaseItems: [action.item, ...state.releaseItems] };
    case "release/update":
      return {
        ...state,
        releaseItems: state.releaseItems.map((r) =>
          r.id === action.id ? { ...r, ...action.patch } : r,
        ),
      };
    case "release/remove":
      return {
        ...state,
        releaseItems: state.releaseItems.filter((r) => r.id !== action.id),
      };
    case "porting/claim":
      return {
        ...state,
        porting: state.porting.map((p) =>
          p.bugId === action.bugId
            ? {
                ...p,
                snStatus: "claimed",
                assignee: action.assignee,
                portDeadlineWarning: false,
              }
            : p,
        ),
      };
    case "porting/advance":
      return {
        ...state,
        porting: state.porting.map((p) =>
          p.bugId === action.bugId ? { ...p, snStatus: action.snStatus } : p,
        ),
      };
    default:
      return state;
  }
}

type StoreValue = State & {
  updateBug: (id: string, patch: Partial<Bug>) => void;
  addReleaseItem: (item: ReleaseItem) => void;
  updateReleaseItem: (id: string, patch: Partial<ReleaseItem>) => void;
  removeReleaseItem: (id: string) => void;
  claimPorting: (bugId: string, assignee: string) => void;
  advancePorting: (bugId: string, snStatus: PortingItem["snStatus"]) => void;
  refetch: () => Promise<void>;
};

const StoreContext = createContext<StoreValue | null>(null);

const POLL_INTERVAL_MS = 4000;

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const pollRef = useRef<number | null>(null);

  const refetch = useCallback(async () => {
    try {
      const data = await fetchWireState();
      dispatch({ type: "hydrate", data });
    } catch (e) {
      dispatch({
        type: "hydrate/error",
        message: e instanceof Error ? e.message : "fetch failed",
      });
    }
  }, []);

  useEffect(() => {
    refetch();
    pollRef.current = window.setInterval(refetch, POLL_INTERVAL_MS);
    return () => {
      if (pollRef.current !== null) window.clearInterval(pollRef.current);
    };
  }, [refetch]);

  const updateBug = useCallback(
    (id: string, patch: Partial<Bug>) =>
      dispatch({ type: "bug/update", id, patch }),
    [],
  );
  const addReleaseItem = useCallback(
    (item: ReleaseItem) => dispatch({ type: "release/add", item }),
    [],
  );
  const updateReleaseItem = useCallback(
    (id: string, patch: Partial<ReleaseItem>) =>
      dispatch({ type: "release/update", id, patch }),
    [],
  );
  const removeReleaseItem = useCallback(
    (id: string) => dispatch({ type: "release/remove", id }),
    [],
  );
  const claimPorting = useCallback(
    (bugId: string, assignee: string) =>
      dispatch({ type: "porting/claim", bugId, assignee }),
    [],
  );
  const advancePorting = useCallback(
    (bugId: string, snStatus: PortingItem["snStatus"]) =>
      dispatch({ type: "porting/advance", bugId, snStatus }),
    [],
  );

  const value = useMemo<StoreValue>(
    () => ({
      ...state,
      updateBug,
      addReleaseItem,
      updateReleaseItem,
      removeReleaseItem,
      claimPorting,
      advancePorting,
      refetch,
    }),
    [
      state,
      updateBug,
      addReleaseItem,
      updateReleaseItem,
      removeReleaseItem,
      claimPorting,
      advancePorting,
      refetch,
    ],
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useAppStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppStoreProvider");
  return ctx;
}
