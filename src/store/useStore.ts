import { create } from 'zustand';
import { SymbolData } from '../types';

interface SelectionStore {
  selectedSymbol: SymbolData | null;
  setSelectedSymbol: (symbol: SymbolData) => void;
}

export const useSelectionStore = create<SelectionStore>((set) => ({
  selectedSymbol: null, // Start null, will be populated on first selection
  setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol }),
}));

export type DetailsItemType = 'order' | 'position' | 'holding';
export interface DetailsItem { type: DetailsItemType; data: any; }

export interface OrderPrefill { quantity?: number; product?: 'I' | 'D'; }

interface LayoutStore {
  pinnedTabsets: Record<string, boolean>;
  activeTabsetId: string | null;
  orderMode: 'BUY' | 'SELL';
  editingOrder: any | null;
  detailsItem: DetailsItem | null;
  togglePin: (tabsetId: string) => void;
  setActiveTabsetId: (id: string | null) => void;
  /** What a Buy or Exit button wants filled in; `n` changes on every click so repeats still apply. */
  orderPrefill: OrderPrefill & { n: number; key?: string };
  openOrderModal: (mode: 'BUY' | 'SELL', prefill?: OrderPrefill) => void;
  openModifyModal: (order: any) => void;
  openOrderDetails: (order: any) => void;
  openHoldingDetails: (holding: any) => void;
  openPositionDetails: (position: any) => void;
  setDetailsItem: (item: DetailsItem | null) => void;
  closeOrderModal: () => void;
}

// Order entry lives in the docked OrderEntryWidget (flexlayout tab), not a floating modal —
// these actions focus/open that tab (via window.targetWidget) and seed its mode/editingOrder;
// there is no isOrderModalOpen flag because nothing modal-shaped is being toggled.
export const useLayoutStore = create<LayoutStore>((set) => ({
  pinnedTabsets: {},
  activeTabsetId: null,
  togglePin: (tabsetId) => set((state) => ({
    pinnedTabsets: {
      ...state.pinnedTabsets,
      [tabsetId]: !state.pinnedTabsets[tabsetId]
    }
  })),
  setActiveTabsetId: (id) => set({ activeTabsetId: id }),
  orderMode: 'BUY',
  editingOrder: null,
  detailsItem: null,
  setDetailsItem: (item) => {
    set({ detailsItem: item });
    if (item) (window as any).targetWidget?.('details', 'Details');
  },
  openPositionDetails: (position) => {
    set({ detailsItem: { type: 'position', data: position } });
    (window as any).targetWidget?.('details', 'Details');
  },
  orderPrefill: { n: 0 },
  openOrderModal: (mode, prefill = {}) => {
    set((s) => ({ orderMode: mode, editingOrder: null, orderPrefill: { ...prefill, key: useSelectionStore.getState().selectedSymbol?.instrument_key, n: s.orderPrefill.n + 1 } }));
    (window as any).targetWidget?.('orderEntry');
  },
  openModifyModal: (order) => {
    set({ orderMode: order.side, editingOrder: order });
    (window as any).targetWidget?.('orderEntry');
  },
  openOrderDetails: (order) => {
    set({ detailsItem: { type: 'order', data: order } });
    (window as any).targetWidget?.('details', 'Details');
  },
  openHoldingDetails: (holding) => {
    set({ detailsItem: { type: 'holding', data: holding } });
    (window as any).targetWidget?.('details', 'Details');
  },
  closeOrderModal: () => set({ editingOrder: null }),
}));

import { persist } from 'zustand/middleware';

export interface Watchlist {
  id: string;
  name: string;
  keys: string[];
}

interface WatchlistStore {
  watchlists: Watchlist[];
  activeWatchlistId: string;
  visibleColumns: string[];
  
  // Actions
  setActiveWatchlist: (id: string) => void;
  createWatchlist: (name: string) => void;
  deleteWatchlist: (id: string) => void;
  renameWatchlist: (id: string, name: string) => void;
  addKeyToActive: (key: string) => void;
  removeKeyFromActive: (key: string) => void;
  toggleColumn: (col: string) => void;
}

export const useWatchlistStore = create<WatchlistStore>()(
  persist(
    (set) => ({
      watchlists: [
        {
          id: 'default',
          name: 'Watchlist 1',
          keys: [
            'NSE_INDEX|Nifty 50',
            'NSE_INDEX|Nifty Bank',
            'NSE_INDEX|Nifty Fin Service',
            'NSE_INDEX|India VIX',
            'BSE_INDEX|SENSEX',
          ],
        }
      ],
      activeWatchlistId: 'default',
      visibleColumns: ['SYMBOL', 'LTP', 'CHG', '%CHG', 'BID', 'ASK', 'VOLUME', 'DELIVERY%'],

      setActiveWatchlist: (id) => set({ activeWatchlistId: id }),
      createWatchlist: (name) => set((state) => ({
        watchlists: [...state.watchlists, { id: Date.now().toString(), name, keys: [] }]
      })),
      deleteWatchlist: (id) => set((state) => ({
        watchlists: state.watchlists.filter(w => w.id !== id),
        activeWatchlistId: state.activeWatchlistId === id ? (state.watchlists.find(w => w.id !== id)?.id || '') : state.activeWatchlistId
      })),
      renameWatchlist: (id, name) => set((state) => ({
        watchlists: state.watchlists.map(w => w.id === id ? { ...w, name } : w)
      })),
      addKeyToActive: (key) => set((state) => ({
        watchlists: state.watchlists.map(w =>
          w.id === state.activeWatchlistId
            ? { ...w, keys: w.keys.includes(key) ? w.keys : [...w.keys, key] }
            : w
        )
      })),
      removeKeyFromActive: (key) => set((state) => ({
        watchlists: state.watchlists.map(w =>
          w.id === state.activeWatchlistId
            ? { ...w, keys: w.keys.filter(k => k !== key) }
            : w
        )
      })),
      toggleColumn: (col) => set((state) => ({
        visibleColumns: state.visibleColumns.includes(col)
          ? state.visibleColumns.filter(c => c !== col)
          : [...state.visibleColumns, col]
      })),
    }),
    { name: 'watchlist-storage-v2' }
  )
);
