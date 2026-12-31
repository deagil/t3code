/** Marks the main renderer so CSS can leave the native sidebar vibrancy visible. */
export const DESKTOP_SIDEBAR_GLASS_ATTRIBUTE = "data-desktop-sidebar-glass";

export type DesktopSidebarGlassRoot = {
  toggleAttribute(qualifiedName: string, force?: boolean): boolean;
};

export type DesktopSidebarGlassDocument = {
  readonly documentElement: DesktopSidebarGlassRoot | null;
  addEventListener(type: "readystatechange", listener: () => void): void;
};

export type DesktopSidebarGlassWindow = {
  addEventListener(
    type: "DOMContentLoaded",
    listener: () => void,
    options?: { readonly once?: boolean },
  ): void;
};

export function shouldEnableDesktopSidebarGlass(input: {
  readonly isThreadPopoutWindow: boolean;
  readonly prefersReducedTransparency: boolean;
}): boolean {
  return !input.isThreadPopoutWindow && !input.prefersReducedTransparency;
}

/** Returns false when the document has no root yet, which is normal during preload. */
export function applyDesktopSidebarGlassAttribute(
  root: DesktopSidebarGlassRoot | null | undefined,
  enabled: boolean,
): boolean {
  if (root == null) return false;
  root.toggleAttribute(DESKTOP_SIDEBAR_GLASS_ATTRIBUTE, enabled);
  return true;
}

/**
 * Preload runs before the parser creates `<html>`. Apply as soon as the root
 * exists so the boot script and theme chrome sync can see the attribute.
 */
export function installDesktopSidebarGlassAttribute(options: {
  readonly document: DesktopSidebarGlassDocument;
  readonly window: DesktopSidebarGlassWindow;
  readonly enabled: () => boolean;
  readonly observeRoot?: (onRoot: () => void) => (() => void) | void;
}): void {
  const apply = () =>
    applyDesktopSidebarGlassAttribute(options.document.documentElement, options.enabled());

  if (!apply()) {
    const observeRoot =
      options.observeRoot ??
      ((onRoot) => {
        const observer = new MutationObserver(() => {
          onRoot();
        });
        observer.observe(options.document as unknown as Node, { childList: true });
        return () => observer.disconnect();
      });
    let stopObserving: (() => void) | undefined;
    const stop = observeRoot(() => {
      if (apply()) stopObserving?.();
    });
    stopObserving = typeof stop === "function" ? stop : undefined;
  }

  options.document.addEventListener("readystatechange", () => {
    apply();
  });
  options.window.addEventListener(
    "DOMContentLoaded",
    () => {
      apply();
    },
    { once: true },
  );
}
