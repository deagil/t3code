import { isDarkThemeColor } from "./mobileTheme.ts";

const HEX_COLOR = /^#[\da-f]{6}$/i;
const RGB_COLOR = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?\s*\)$/i;

export function normalizePreviewPageColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (HEX_COLOR.test(trimmed)) return trimmed.toLowerCase();
  const rgb = RGB_COLOR.exec(trimmed);
  if (!rgb) return null;
  const alpha =
    rgb[4] === undefined
      ? 1
      : rgb[4].endsWith("%")
        ? Number(rgb[4].slice(0, -1)) / 100
        : Number(rgb[4]);
  if (!Number.isFinite(alpha) || alpha < 0.5) return null;
  const channel = (raw: string) =>
    Math.max(0, Math.min(255, Number(raw)))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(rgb[1]!)}${channel(rgb[2]!)}${channel(rgb[3]!)}`;
}

export function previewPageChrome(color: string): {
  readonly background: string;
  readonly foreground: string;
  readonly muted: string;
  readonly accent: string;
  readonly hover: string;
  readonly border: string;
  readonly dark: boolean;
} {
  const dark = isDarkThemeColor(color);
  return {
    background: color,
    foreground: dark ? "#ffffff" : "#111111",
    muted: dark ? "rgb(255 255 255 / 0.72)" : "rgb(17 17 17 / 0.64)",
    accent: dark ? "rgb(255 255 255 / 0.14)" : "rgb(0 0 0 / 0.08)",
    hover: dark
      ? `color-mix(in srgb, ${color} 78%, black)`
      : `color-mix(in srgb, ${color} 90%, black)`,
    border: dark ? "rgb(255 255 255 / 0.2)" : "rgb(0 0 0 / 0.12)",
    dark,
  };
}

function opaqueCssColor(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (
    trimmed.length === 0 ||
    trimmed === "transparent" ||
    trimmed === "rgba(0, 0, 0, 0)" ||
    trimmed === "rgba(0 0 0 / 0)"
  ) {
    return null;
  }
  const rgb = RGB_COLOR.exec(trimmed);
  if (rgb?.[4] !== undefined) {
    const alpha = rgb[4].endsWith("%") ? Number(rgb[4].slice(0, -1)) / 100 : Number(rgb[4]);
    if (!Number.isFinite(alpha) || alpha < 0.5) return null;
  }
  return trimmed;
}

function cssColorToHex(document: Document, value: string): string | null {
  const normalized = normalizePreviewPageColor(value);
  if (normalized) return normalized;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext?.("2d") ?? null;
  if (context) {
    context.fillStyle = "#000000";
    context.fillStyle = value;
    const filled = normalizePreviewPageColor(context.fillStyle);
    if (filled) return filled;
  }
  const probe = document.createElement("div");
  probe.style.color = "";
  probe.style.color = value;
  if (!probe.style.color) return null;
  probe.style.display = "none";
  document.documentElement.append(probe);
  const computed = probe.ownerDocument.defaultView?.getComputedStyle(probe).color ?? "";
  probe.remove();
  return normalizePreviewPageColor(computed);
}

function themeColorFromMeta(document: Document, view: Window): string | null {
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  let fallback: string | null = null;
  for (const meta of metas) {
    const content = meta.getAttribute("content");
    if (!content) continue;
    const media = meta.getAttribute("media");
    if (media && media !== "all") {
      try {
        if (!view.matchMedia(media).matches) continue;
      } catch {
        continue;
      }
    }
    const hex = cssColorToHex(document, content);
    if (!hex) continue;
    if (!media || media === "all") return hex;
    fallback = hex;
  }
  return fallback;
}

function backgroundFromElement(element: Element | null): string | null {
  let current: Element | null = element;
  while (current) {
    const view = current.ownerDocument.defaultView;
    if (!view) return null;
    const color = opaqueCssColor(view.getComputedStyle(current).backgroundColor);
    if (color) return color;
    current = current.parentElement;
  }
  return null;
}

function backgroundFromPoint(document: Document, x: number, y: number): string | null {
  if (typeof document.elementsFromPoint === "function") {
    for (const element of document.elementsFromPoint(x, y)) {
      const view = element.ownerDocument.defaultView;
      if (!view) continue;
      const color = opaqueCssColor(view.getComputedStyle(element).backgroundColor);
      if (color) return color;
    }
  }
  const top =
    typeof document.elementFromPoint === "function" ? document.elementFromPoint(x, y) : null;
  return backgroundFromElement(top);
}

/** What Safari tints its compact chrome with: theme-color, else the content under the bar. */
export function samplePreviewPageColor(document: Document, view: Window): string | null {
  const theme = themeColorFromMeta(document, view);
  if (theme) return theme;
  const x = Math.max(0, Math.floor(view.innerWidth / 2));
  const sampled =
    backgroundFromPoint(document, x, 1) ??
    backgroundFromElement(document.body) ??
    backgroundFromElement(document.documentElement);
  return sampled ? cssColorToHex(document, sampled) : null;
}
