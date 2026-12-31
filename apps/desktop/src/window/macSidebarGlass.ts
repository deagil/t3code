import type * as Electron from "electron";

/** Native macOS vibrancy material for the threads sidebar. */
export const MAC_SIDEBAR_VIBRANCY = "sidebar" as const;

/** Keep the glass lit when the window is in the background. */
export const MAC_SIDEBAR_VISUAL_EFFECT_STATE = "active" as const;

export function macSidebarVibrancy(): typeof MAC_SIDEBAR_VIBRANCY {
  return MAC_SIDEBAR_VIBRANCY;
}

/**
 * Fully transparent so a later appearance sync can clear a solid fallback colour
 * without leaving an opaque layer over the visual-effect view.
 */
export const MAC_SIDEBAR_GLASS_BACKGROUND = "#00000000";

export function systemPrefersReducedTransparency(
  nativeTheme: { readonly prefersReducedTransparency?: boolean } | undefined,
): boolean {
  return nativeTheme?.prefersReducedTransparency === true;
}

export function shouldUseMacSidebarGlass(input: {
  readonly platform: NodeJS.Platform;
  readonly prefersReducedTransparency: boolean;
}): boolean {
  return input.platform === "darwin" && !input.prefersReducedTransparency;
}

/**
 * Darwin glass windows omit `backgroundColor` at creation so Electron leaves the
 * window clear behind the vibrancy view. `transparent: true` is not used: it
 * drops the native shadow and has resize issues.
 */
export function getMainWindowChromeOptions(input: {
  readonly platform: NodeJS.Platform;
  readonly prefersReducedTransparency: boolean;
  readonly backgroundColor: string;
  readonly shouldUseDarkColors: boolean;
}): Pick<
  Electron.BrowserWindowConstructorOptions,
  "backgroundColor" | "vibrancy" | "visualEffectState"
> {
  if (shouldUseMacSidebarGlass(input)) {
    return {
      vibrancy: macSidebarVibrancy(),
      visualEffectState: MAC_SIDEBAR_VISUAL_EFFECT_STATE,
    };
  }
  return { backgroundColor: input.backgroundColor };
}
