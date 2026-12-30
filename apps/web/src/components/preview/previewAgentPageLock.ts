import { create } from "zustand";

interface PreviewAgentPageLockState {
  readonly byTabId: Readonly<Record<string, true>>;
  readonly setLocked: (tabId: string, locked: boolean) => void;
}

/** Tabs whose page the agent holds, so the desktop webview can ignore pointer input. */
export const usePreviewAgentPageLockStore = create<PreviewAgentPageLockState>()((set) => ({
  byTabId: {},
  setLocked: (tabId, locked) =>
    set((state) => {
      const already = state.byTabId[tabId] === true;
      if (already === locked) return state;
      if (!locked) {
        const { [tabId]: _removed, ...byTabId } = state.byTabId;
        return { byTabId };
      }
      return { byTabId: { ...state.byTabId, [tabId]: true } };
    }),
}));
