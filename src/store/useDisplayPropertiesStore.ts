import { create } from 'zustand';

interface DisplayPropertiesStore {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export const useDisplayPropertiesStore = create<DisplayPropertiesStore>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));
