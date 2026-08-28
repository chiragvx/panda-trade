import { create } from 'zustand';

interface LiveSubscriptionStore {
  // Keyed by contributor (e.g. 'optionChain') so multiple widgets can each own a slice of the
  // live feed's key set without one widget's effect clobbering another's on re-run — plain
  // useUpstoxBridge.syncSubscriptions(keys) is a full replace per mode, so a second, independent
  // subscribe() call would get silently wiped the next time the bridge's own inputs change.
  sources: Record<string, string[]>;
  setSourceKeys: (source: string, keys: string[]) => void;
  clearSource: (source: string) => void;
}

export const useLiveSubscriptionStore = create<LiveSubscriptionStore>((set) => ({
  sources: {},
  setSourceKeys: (source, keys) =>
    set((state) => ({ sources: { ...state.sources, [source]: keys } })),
  clearSource: (source) =>
    set((state) => {
      if (!(source in state.sources)) return state;
      const next = { ...state.sources };
      delete next[source];
      return { sources: next };
    }),
}));
