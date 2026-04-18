import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import type { Bug } from "@/types/bug";
import type {
  PRQueueItem,
  PortingItem,
  ReleaseItem,
} from "@/types/release";
import { mockBugs } from "@/data/mockBugs";
import { mockReleaseItems } from "@/data/mockReleaseItems";
import { mockPorting } from "@/data/mockPorting";
import { mockPRQueue } from "@/data/mockPRQueue";

type State = {
  bugs: Bug[];
  releaseItems: ReleaseItem[];
  porting: PortingItem[];
  prQueue: PRQueueItem[];
};

type Action =
  | { type: "bug/update"; id: string; patch: Partial<Bug> }
  | { type: "release/add"; item: ReleaseItem }
  | { type: "release/update"; id: string; patch: Partial<ReleaseItem> }
  | { type: "release/remove"; id: string }
  | { type: "porting/claim"; bugId: string; assignee: string }
  | { type: "porting/advance"; bugId: string; snStatus: PortingItem["snStatus"] };

const initialState: State = {
  bugs: mockBugs,
  releaseItems: mockReleaseItems,
  porting: mockPorting,
  prQueue: mockPRQueue,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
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
};

const StoreContext = createContext<StoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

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
    }),
    [
      state,
      updateBug,
      addReleaseItem,
      updateReleaseItem,
      removeReleaseItem,
      claimPorting,
      advancePorting,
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
