import { previewPageChrome } from "@t3tools/shared/previewPageColor";
import type { CSSProperties } from "react";

export function previewPageTabChromeStyle(color: string): CSSProperties {
  const chrome = previewPageChrome(color);
  return {
    "--seam-surface": chrome.background,
    "--seam-text-active": chrome.foreground,
    "--seam-border": chrome.border,
  } as CSSProperties;
}

export function previewPageToolbarChromeStyle(color: string): CSSProperties {
  const chrome = previewPageChrome(color);
  return {
    "--background": chrome.background,
    "--foreground": chrome.foreground,
    "--muted-foreground": chrome.muted,
    "--contrast-foreground": chrome.foreground,
    "--contrast-muted-foreground": chrome.muted,
    "--accent": chrome.accent,
    "--muted": chrome.accent,
    "--border": chrome.border,
    "--right-panel-surface": chrome.background,
    backgroundColor: chrome.background,
    color: chrome.foreground,
  } as CSSProperties;
}
