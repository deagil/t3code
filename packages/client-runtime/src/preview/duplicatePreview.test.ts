import { ThreadId } from "@t3tools/contracts/baseSchemas";
import { BrowserProfileId } from "@t3tools/contracts/browserProfile";
import type { PreviewSessionSnapshot } from "@t3tools/contracts/preview";
import { describe, expect, it } from "vite-plus/test";

import { previewDuplicateOpenInput } from "./duplicatePreview.ts";

const session = (
  overrides: Partial<PreviewSessionSnapshot> & Pick<PreviewSessionSnapshot, "navStatus">,
): PreviewSessionSnapshot => ({
  threadId: "thread-a",
  tabId: "tab-1",
  canGoBack: false,
  canGoForward: false,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

describe("previewDuplicateOpenInput", () => {
  it("copies a loaded page onto another thread without revealing it", () => {
    expect(
      previewDuplicateOpenInput(
        ThreadId.make("thread-b"),
        session({
          navStatus: { _tag: "Success", url: "https://example.com/app", title: "App" },
          viewport: { _tag: "fill" },
          zoomFactor: 1.25,
          colorScheme: "dark",
          runtime: "server",
          profileId: BrowserProfileId.make("profile-1"),
        }),
      ),
    ).toEqual({
      threadId: "thread-b",
      url: "https://example.com/app",
      reveal: false,
      profileId: BrowserProfileId.make("profile-1"),
      viewport: { _tag: "fill" },
      zoomFactor: 1.25,
      colorScheme: "dark",
      runtime: "server",
    });
  });

  it("skips a blank tab", () => {
    expect(
      previewDuplicateOpenInput(
        ThreadId.make("thread-b"),
        session({ navStatus: { _tag: "Idle" } }),
      ),
    ).toBeNull();
  });
});
