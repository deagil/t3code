import {
  FILL_PREVIEW_VIEWPORT,
  type PreviewViewportPresetId,
  type PreviewViewportSetting,
  PREVIEW_VIEWPORT_PRESET_IDS,
} from "@t3tools/contracts/preview";
import type { PreviewAutomationResizeInput } from "@t3tools/contracts/previewAutomation";

/** Added after the last shipped desktop/server schema; older peers reject these ids. */
const LEGACY_INCOMPATIBLE_PREVIEW_VIEWPORT_PRESET_IDS = new Set<string>(["macbook-air", "uhd-4k"]);

export interface PreviewViewportPreset {
  readonly id: PreviewViewportPresetId;
  readonly label: string;
  readonly category: "Desktop" | "Tablet" | "Phone";
  readonly detail: string;
  readonly width: number;
  readonly height: number;
}

type PreviewViewportPresetDefinition = Omit<PreviewViewportPreset, "id">;

// Chromium EmulatedDevices.ts CSS viewport sizes in Chrome DevTools default-device order.
const PREVIEW_VIEWPORT_PRESET_DEFINITIONS = {
  "iphone-se": {
    label: "iPhone SE",
    category: "Phone",
    detail: "375 × 667",
    width: 375,
    height: 667,
  },
  "iphone-xr": {
    label: "iPhone XR",
    category: "Phone",
    detail: "414 × 896",
    width: 414,
    height: 896,
  },
  "iphone-12-pro": {
    label: "iPhone 12 Pro",
    category: "Phone",
    detail: "390 × 844",
    width: 390,
    height: 844,
  },
  "iphone-14-pro-max": {
    label: "iPhone 14 Pro Max",
    category: "Phone",
    detail: "430 × 932",
    width: 430,
    height: 932,
  },
  "pixel-7": {
    label: "Pixel 7",
    category: "Phone",
    detail: "412 × 915",
    width: 412,
    height: 915,
  },
  "samsung-galaxy-s8-plus": {
    label: "Samsung Galaxy S8+",
    category: "Phone",
    detail: "360 × 740",
    width: 360,
    height: 740,
  },
  "samsung-galaxy-s20-ultra": {
    label: "Samsung Galaxy S20 Ultra",
    category: "Phone",
    detail: "412 × 915",
    width: 412,
    height: 915,
  },
  "ipad-mini": {
    label: "iPad Mini",
    category: "Tablet",
    detail: "768 × 1024",
    width: 768,
    height: 1024,
  },
  "ipad-air": {
    label: "iPad Air",
    category: "Tablet",
    detail: "820 × 1180",
    width: 820,
    height: 1180,
  },
  "ipad-pro": {
    label: "iPad Pro",
    category: "Tablet",
    detail: "1024 × 1366",
    width: 1024,
    height: 1366,
  },
  "surface-pro-7": {
    label: "Surface Pro 7",
    category: "Tablet",
    detail: "912 × 1368",
    width: 912,
    height: 1368,
  },
  "surface-duo": {
    label: "Surface Duo",
    category: "Phone",
    detail: "540 × 720",
    width: 540,
    height: 720,
  },
  "galaxy-z-fold-5": {
    label: "Galaxy Z Fold 5",
    category: "Phone",
    detail: "344 × 882",
    width: 344,
    height: 882,
  },
  "asus-zenbook-fold": {
    label: "Asus Zenbook Fold",
    category: "Tablet",
    detail: "853 × 1280",
    width: 853,
    height: 1280,
  },
  "samsung-galaxy-a51-71": {
    label: "Samsung Galaxy A51/71",
    category: "Phone",
    detail: "412 × 914",
    width: 412,
    height: 914,
  },
  "nest-hub": {
    label: "Nest Hub",
    category: "Tablet",
    detail: "1024 × 600",
    width: 1024,
    height: 600,
  },
  "nest-hub-max": {
    label: "Nest Hub Max",
    category: "Tablet",
    detail: "1280 × 800",
    width: 1280,
    height: 800,
  },
  "macbook-air": {
    label: "MacBook Air",
    category: "Desktop",
    detail: "1470 × 956",
    width: 1470,
    height: 956,
  },
  "uhd-4k": {
    label: "4K",
    category: "Desktop",
    detail: "3840 × 2160",
    width: 3840,
    height: 2160,
  },
} as const satisfies Record<PreviewViewportPresetId, PreviewViewportPresetDefinition>;

export const PREVIEW_VIEWPORT_PRESETS: ReadonlyArray<PreviewViewportPreset> =
  PREVIEW_VIEWPORT_PRESET_IDS.map((id) => ({
    id,
    ...PREVIEW_VIEWPORT_PRESET_DEFINITIONS[id],
  }));

const freeformViewport = (width: number, height: number): PreviewViewportSetting => ({
  _tag: "freeform",
  width,
  height,
});

/** CSS viewports: iPhone 18 Pro, 11-inch iPad, MacBook Air, and 4K. */
export const PREVIEW_VIEWPORT_DEVICE_PRESETS = [
  { id: "phone", width: 402, height: 874, setting: freeformViewport(402, 874) },
  { id: "tablet", width: 820, height: 1180, setting: freeformViewport(820, 1180) },
  { id: "laptop", width: 1470, height: 956, setting: freeformViewport(1470, 956) },
  { id: "4k", width: 3840, height: 2160, setting: freeformViewport(3840, 2160) },
] as const;

export type PreviewViewportDevicePresetId = (typeof PREVIEW_VIEWPORT_DEVICE_PRESETS)[number]["id"];

export const PREVIEW_VIEWPORT_DEVICE_PRESET_IDS: ReadonlyArray<PreviewViewportDevicePresetId> =
  PREVIEW_VIEWPORT_DEVICE_PRESETS.map((preset) => preset.id);

export const PREVIEW_VIEWPORT_QUICK_SIZES = [
  { id: "fill", setting: FILL_PREVIEW_VIEWPORT },
  ...PREVIEW_VIEWPORT_DEVICE_PRESETS,
] as const;

export type PreviewViewportQuickSizeId = (typeof PREVIEW_VIEWPORT_QUICK_SIZES)[number]["id"];

const viewportMatchesPresetSize = (
  setting: Exclude<PreviewViewportSetting, { readonly _tag: "fill" }>,
  preset: { readonly width: number; readonly height: number },
): boolean =>
  (setting.width === preset.width && setting.height === preset.height) ||
  (setting.width === preset.height && setting.height === preset.width);

/** Older servers and desktop shells only accept the preset ids they shipped with. */
export function previewViewportForLegacyWire(
  setting: PreviewViewportSetting,
): PreviewViewportSetting {
  if (
    setting._tag === "preset" &&
    LEGACY_INCOMPATIBLE_PREVIEW_VIEWPORT_PRESET_IDS.has(setting.presetId)
  ) {
    return { _tag: "freeform", width: setting.width, height: setting.height };
  }
  return setting;
}

export function previewViewportSelectedPresetId(
  setting: PreviewViewportSetting,
): PreviewViewportPresetId | null {
  if (setting._tag === "fill") return null;
  if (setting._tag === "preset") {
    const known = PREVIEW_VIEWPORT_PRESETS.find((preset) => preset.id === setting.presetId);
    if (known) return known.id;
  }
  const matched = PREVIEW_VIEWPORT_PRESETS.find(
    (preset) =>
      LEGACY_INCOMPATIBLE_PREVIEW_VIEWPORT_PRESET_IDS.has(preset.id) &&
      viewportMatchesPresetSize(setting, preset),
  );
  return matched?.id ?? null;
}

export function previewViewportQuickSizeId(
  setting: PreviewViewportSetting,
): PreviewViewportQuickSizeId | null {
  if (setting._tag === "fill") return "fill";
  const match = PREVIEW_VIEWPORT_DEVICE_PRESETS.find((preset) =>
    viewportMatchesPresetSize(setting, preset),
  );
  return match?.id ?? null;
}

export function isPreviewViewportDevicePresetId(
  value: unknown,
): value is PreviewViewportDevicePresetId {
  return (
    typeof value === "string" &&
    (PREVIEW_VIEWPORT_DEVICE_PRESET_IDS as readonly string[]).includes(value)
  );
}

export function resolvePreviewViewport(
  input: PreviewAutomationResizeInput,
): PreviewViewportSetting {
  if (input.mode === "fill") return { _tag: "fill" };
  if (input.mode === "preset" && input.preset !== undefined) {
    const preset = PREVIEW_VIEWPORT_PRESETS.find((candidate) => candidate.id === input.preset);
    if (!preset) throw new Error(`Unknown preview viewport preset: ${input.preset}`);
    const landscape = input.orientation === "landscape";
    const portrait = input.orientation === "portrait";
    const nativePortrait = preset.height >= preset.width;
    const shouldSwap = (landscape && nativePortrait) || (portrait && !nativePortrait);
    return {
      _tag: "preset",
      width: shouldSwap ? preset.height : preset.width,
      height: shouldSwap ? preset.width : preset.height,
      presetId: preset.id,
    };
  }
  if (input.width === undefined || input.height === undefined) {
    throw new Error("Custom preview viewport requires width and height");
  }
  return {
    _tag: "freeform",
    width: input.width,
    height: input.height,
  };
}
