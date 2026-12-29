import { create } from "zustand";

interface BrowserDeviceToolbarStoreState {
  readonly openByTabId: Record<string, true>;
  readonly setOpen: (tabId: string, open: boolean) => void;
}

export const useBrowserDeviceToolbarStore = create<BrowserDeviceToolbarStoreState>()((set) => ({
  openByTabId: {},
  setOpen: (tabId, open) =>
    set((state) => {
      const isOpen = state.openByTabId[tabId] === true;
      if (isOpen === open) return state;
      const openByTabId = { ...state.openByTabId };
      if (open) openByTabId[tabId] = true;
      else delete openByTabId[tabId];
      return { openByTabId };
    }),
}));

export function setBrowserDeviceToolbarOpen(tabId: string, open: boolean): void {
  useBrowserDeviceToolbarStore.getState().setOpen(tabId, open);
}
