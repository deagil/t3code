import { create } from "zustand";

import { DEFAULT_PORTRAIT_HUE, type PortraitBackground } from "./portraitScreenshot";
import {
  PORTRAIT_WALLPAPER_IDS,
  renderPortraitWallpaper,
  type PortraitWallpaperId,
} from "./portraitWallpapers";

const STORAGE_KEY = "t3code:pretty-capture";

export type PrettyCaptureBackgroundKind = "fill" | "image";

interface PrettyCapturePersisted {
  readonly enabled: boolean;
  readonly backgroundKind: PrettyCaptureBackgroundKind;
  readonly hue: number;
  readonly wallpaperId: PortraitWallpaperId;
}

interface PrettyCaptureState extends PrettyCapturePersisted {
  readonly customImage: ImageBitmap | null;
  readonly setEnabled: (enabled: boolean) => void;
  readonly setHue: (hue: number) => void;
  readonly setBackgroundKind: (kind: PrettyCaptureBackgroundKind) => void;
  readonly selectWallpaper: (id: PortraitWallpaperId) => void;
  readonly setCustomImage: (image: ImageBitmap) => void;
}

const DEFAULT_PRETTY_CAPTURE: PrettyCapturePersisted = {
  enabled: false,
  backgroundKind: "fill",
  hue: DEFAULT_PORTRAIT_HUE,
  wallpaperId: "violet",
};

const wallpaperCanvases = new Map<PortraitWallpaperId, HTMLCanvasElement>();

function isWallpaperId(value: unknown): value is PortraitWallpaperId {
  return typeof value === "string" && (PORTRAIT_WALLPAPER_IDS as readonly string[]).includes(value);
}

function clampHue(hue: number): number {
  if (!Number.isFinite(hue)) return DEFAULT_PORTRAIT_HUE;
  return Math.max(0, Math.min(360, Math.round(hue)));
}

function readPersisted(): PrettyCapturePersisted {
  if (typeof window === "undefined") return DEFAULT_PRETTY_CAPTURE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PRETTY_CAPTURE;
    const parsed = JSON.parse(raw) as Partial<PrettyCapturePersisted>;
    return {
      enabled: parsed.enabled === true,
      backgroundKind: parsed.backgroundKind === "image" ? "image" : "fill",
      hue: typeof parsed.hue === "number" ? clampHue(parsed.hue) : DEFAULT_PORTRAIT_HUE,
      wallpaperId: isWallpaperId(parsed.wallpaperId) ? parsed.wallpaperId : "violet",
    };
  } catch {
    return DEFAULT_PRETTY_CAPTURE;
  }
}

function writePersisted(state: PrettyCapturePersisted): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        enabled: state.enabled,
        backgroundKind: state.backgroundKind,
        hue: state.hue,
        wallpaperId: state.wallpaperId,
      }),
    );
  } catch {
    // Storage can be blocked; the in-memory preference still applies for this session.
  }
}

function wallpaperCanvas(id: PortraitWallpaperId): HTMLCanvasElement {
  const cached = wallpaperCanvases.get(id);
  if (cached) return cached;
  const canvas = renderPortraitWallpaper(id);
  wallpaperCanvases.set(id, canvas);
  return canvas;
}

export const usePrettyCaptureStore = create<PrettyCaptureState>()((set, get) => ({
  ...readPersisted(),
  customImage: null,
  setEnabled: (enabled) => {
    set({ enabled });
    writePersisted(get());
  },
  setHue: (hue) => {
    set({ hue: clampHue(hue), backgroundKind: "fill" });
    writePersisted(get());
  },
  setBackgroundKind: (backgroundKind) => {
    set({ backgroundKind });
    writePersisted(get());
  },
  selectWallpaper: (wallpaperId) => {
    set({ wallpaperId, customImage: null, backgroundKind: "image" });
    writePersisted(get());
  },
  setCustomImage: (customImage) => {
    set({ customImage, backgroundKind: "image" });
    writePersisted(get());
  },
}));

export function resolvePrettyCaptureBackground(
  state: Pick<
    PrettyCaptureState,
    "backgroundKind" | "hue" | "wallpaperId" | "customImage"
  > = usePrettyCaptureStore.getState(),
): PortraitBackground {
  if (state.backgroundKind === "fill") return { kind: "fill", hue: state.hue };
  if (state.customImage) return { kind: "image", image: state.customImage };
  return { kind: "image", image: wallpaperCanvas(state.wallpaperId) };
}
