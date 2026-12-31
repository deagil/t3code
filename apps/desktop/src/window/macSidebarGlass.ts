import type * as Electron from "electron";

/** Native macOS vibrancy material for the threads sidebar. */
export const MAC_SIDEBAR_VIBRANCY = "sidebar" as const;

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
}): Pick<Electron.BrowserWindowConstructorOptions, "backgroundColor" | "vibrancy"> {
  if (shouldUseMacSidebarGlass(input)) {
    return { vibrancy: MAC_SIDEBAR_VIBRANCY };
  }
  return { backgroundColor: input.backgroundColor };
}
