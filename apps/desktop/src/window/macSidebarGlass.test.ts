import { assert, describe, it } from "@effect/vitest";

import {
  MAC_SIDEBAR_VIBRANCY,
  MAC_SIDEBAR_VISUAL_EFFECT_STATE,
  getMainWindowChromeOptions,
  macSidebarVibrancy,
  shouldUseMacSidebarGlass,
  systemPrefersReducedTransparency,
} from "./macSidebarGlass.ts";

describe("macSidebarGlass", () => {
  it("enables glass only on macOS when transparency is allowed", () => {
    assert.equal(
      shouldUseMacSidebarGlass({ platform: "darwin", prefersReducedTransparency: false }),
      true,
    );
    assert.equal(
      shouldUseMacSidebarGlass({ platform: "darwin", prefersReducedTransparency: true }),
      false,
    );
    assert.equal(
      shouldUseMacSidebarGlass({ platform: "win32", prefersReducedTransparency: false }),
      false,
    );
    assert.equal(
      shouldUseMacSidebarGlass({ platform: "linux", prefersReducedTransparency: false }),
      false,
    );
  });

  it("omits a solid background when the main window uses sidebar vibrancy", () => {
    assert.equal(macSidebarVibrancy(), MAC_SIDEBAR_VIBRANCY);
    assert.deepEqual(
      getMainWindowChromeOptions({
        platform: "darwin",
        prefersReducedTransparency: false,
        backgroundColor: "#ffffff",
        shouldUseDarkColors: false,
      }),
      { vibrancy: MAC_SIDEBAR_VIBRANCY, visualEffectState: MAC_SIDEBAR_VISUAL_EFFECT_STATE },
    );
    assert.deepEqual(
      getMainWindowChromeOptions({
        platform: "darwin",
        prefersReducedTransparency: false,
        backgroundColor: "#000000",
        shouldUseDarkColors: true,
      }),
      { vibrancy: MAC_SIDEBAR_VIBRANCY, visualEffectState: MAC_SIDEBAR_VISUAL_EFFECT_STATE },
    );
    assert.deepEqual(
      getMainWindowChromeOptions({
        platform: "darwin",
        prefersReducedTransparency: true,
        backgroundColor: "#000000",
        shouldUseDarkColors: true,
      }),
      { backgroundColor: "#000000" },
    );
    assert.deepEqual(
      getMainWindowChromeOptions({
        platform: "linux",
        prefersReducedTransparency: false,
        backgroundColor: "#ffffff",
        shouldUseDarkColors: false,
      }),
      { backgroundColor: "#ffffff" },
    );
  });

  it("treats a missing nativeTheme flag as allowing transparency", () => {
    assert.equal(systemPrefersReducedTransparency(undefined), false);
    assert.equal(systemPrefersReducedTransparency({}), false);
    assert.equal(systemPrefersReducedTransparency({ prefersReducedTransparency: true }), true);
  });
});
