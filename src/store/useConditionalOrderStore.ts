import { create } from 'zustand';

export interface ConditionalOrderPrefill {
  ticker: string;
  instrumentKey: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  product: 'I' | 'D';
  ltp: number;
}

interface ConditionalOrderStore {
  isOpen: boolean;
  prefill: ConditionalOrderPrefill | null;
  open: (prefill: ConditionalOrderPrefill) => void;
  close: () => void;
}

// Separate from useLayoutStore's order modal so the Command Palette (and, later, the GTT list
// widget's "New Rule" action) can launch the conditional-order builder directly without first
// needing to route through the quick MARKET/LIMIT order flow.
export const useConditionalOrderStore = create<ConditionalOrderStore>((set) => ({
  isOpen: false,
  prefill: null,
  open: (prefill) => set({ isOpen: true, prefill }),
  close: () => set({ isOpen: false }),
}));
