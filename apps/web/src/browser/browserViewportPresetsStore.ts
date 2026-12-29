import {
  PREVIEW_VIEWPORT_DEVICE_PRESET_IDS,
  isPreviewViewportDevicePresetId,
  type PreviewViewportDevicePresetId,
} from "@t3tools/shared/previewViewport";
import { create } from "zustand";

const STORAGE_KEY = "t3code:browser-viewport-presets";

interface BrowserViewportPresetsState {
  readonly enabledIds: ReadonlyArray<PreviewViewportDevicePresetId>;
  readonly setEnabled: (id: PreviewViewportDevicePresetId, enabled: boolean) => void;
}

const DEFAULT_ENABLED_IDS: ReadonlyArray<PreviewViewportDevicePresetId> =
  PREVIEW_VIEWPORT_DEVICE_PRESET_IDS;

function readEnabledIds(): ReadonlyArray<PreviewViewportDevicePresetId> {
  if (typeof window === "undefined") return DEFAULT_ENABLED_IDS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ENABLED_IDS;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_ENABLED_IDS;
    const enabled = new Set(parsed.filter(isPreviewViewportDevicePresetId));
    return PREVIEW_VIEWPORT_DEVICE_PRESET_IDS.filter((id) => enabled.has(id));
  } catch {
    return DEFAULT_ENABLED_IDS;
  }
}

function writeEnabledIds(enabledIds: ReadonlyArray<PreviewViewportDevicePresetId>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(enabledIds));
  } catch {
    // Storage can be blocked; the in-memory preference still applies for this session.
  }
}

export const useBrowserViewportPresetsStore = create<BrowserViewportPresetsState>()((set, get) => ({
  enabledIds: readEnabledIds(),
  setEnabled: (id, enabled) => {
    const current = new Set(get().enabledIds);
    if (enabled) current.add(id);
    else current.delete(id);
    const enabledIds = PREVIEW_VIEWPORT_DEVICE_PRESET_IDS.filter((presetId) =>
      current.has(presetId),
    );
    set({ enabledIds });
    writeEnabledIds(enabledIds);
  },
}));
