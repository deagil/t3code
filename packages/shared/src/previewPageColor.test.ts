import { describe, expect, it } from "vite-plus/test";

import {
  normalizePreviewPageColor,
  previewPageChrome,
  samplePreviewPageColor,
} from "./previewPageColor.ts";

describe("normalizePreviewPageColor", () => {
  it("keeps opaque hex and rgb, and drops transparent colors", () => {
    expect(normalizePreviewPageColor("#4A154B")).toBe("#4a154b");
    expect(normalizePreviewPageColor("rgb(74, 21, 75)")).toBe("#4a154b");
    expect(normalizePreviewPageColor("rgba(74, 21, 75, 0.2)")).toBeNull();
    expect(normalizePreviewPageColor("transparent")).toBeNull();
  });
});

describe("previewPageChrome", () => {
  it("uses light ink on a dark page color", () => {
    expect(previewPageChrome("#4a154b")).toMatchObject({
      background: "#4a154b",
      foreground: "#ffffff",
      hover: "color-mix(in srgb, #4a154b 78%, black)",
      dark: true,
    });
    expect(previewPageChrome("#d5dde3").dark).toBe(false);
  });
});

describe("samplePreviewPageColor", () => {
  it("prefers theme-color, then the background under the top of the page", () => {
    const document = {
      querySelectorAll: () => [
        { getAttribute: (name: string) => (name === "content" ? "#4a154b" : null) },
      ],
      createElement: () => {
        const style = { color: "", display: "" };
        return {
          style,
          ownerDocument: {
            defaultView: { getComputedStyle: () => ({ color: "rgb(74, 21, 75)" }) },
          },
          remove() {},
        };
      },
      documentElement: { append() {} },
      elementFromPoint: () => null,
      elementsFromPoint: () => [],
      body: null,
    } as unknown as Document;
    const view = {
      innerWidth: 800,
      matchMedia: () => ({ matches: true }),
    } as unknown as Window;
    expect(samplePreviewPageColor(document, view)).toBe("#4a154b");
  });

  it("reads the painted background behind a transparent header", () => {
    const painted = {
      ownerDocument: {
        defaultView: { getComputedStyle: () => ({ backgroundColor: "rgb(74, 0, 57)" }) },
      },
    };
    const header = {
      ownerDocument: {
        defaultView: { getComputedStyle: () => ({ backgroundColor: "rgba(0, 0, 0, 0)" }) },
      },
      parentElement: null,
    };
    const document = {
      querySelectorAll: () => [],
      createElement: () => ({ getContext: () => null, style: {}, remove() {} }),
      documentElement: { append() {}, ownerDocument: { defaultView: null } },
      elementsFromPoint: () => [header, painted],
      elementFromPoint: () => header,
      body: null,
    } as unknown as Document;
    const view = { innerWidth: 800, matchMedia: () => ({ matches: true }) } as unknown as Window;
    expect(samplePreviewPageColor(document, view)).toBe("#4a0039");
  });
});
