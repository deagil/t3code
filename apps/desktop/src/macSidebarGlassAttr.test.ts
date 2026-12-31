import { assert, describe, it } from "@effect/vitest";

import {
  DESKTOP_SIDEBAR_GLASS_ATTRIBUTE,
  applyDesktopSidebarGlassAttribute,
  installDesktopSidebarGlassAttribute,
  shouldEnableDesktopSidebarGlass,
} from "./macSidebarGlassAttr.ts";

const makeRoot = () => {
  const attributes = new Set<string>();
  return {
    attributes,
    toggleAttribute(name: string, force?: boolean) {
      if (force) attributes.add(name);
      else attributes.delete(name);
      return force === true;
    },
  };
};

describe("macSidebarGlassAttr", () => {
  it("enables glass on the main window unless transparency is reduced", () => {
    assert.equal(
      shouldEnableDesktopSidebarGlass({
        isThreadPopoutWindow: false,
        prefersReducedTransparency: false,
      }),
      true,
    );
    assert.equal(
      shouldEnableDesktopSidebarGlass({
        isThreadPopoutWindow: true,
        prefersReducedTransparency: false,
      }),
      false,
    );
    assert.equal(
      shouldEnableDesktopSidebarGlass({
        isThreadPopoutWindow: false,
        prefersReducedTransparency: true,
      }),
      false,
    );
  });

  it("does not throw when preload runs before the document root exists", () => {
    assert.equal(applyDesktopSidebarGlassAttribute(null, true), false);
  });

  it("sets the glass attribute once the document root exists", () => {
    const root = makeRoot();
    let documentElement: ReturnType<typeof makeRoot> | null = null;
    const readyListeners: Array<() => void> = [];
    let onRoot: (() => void) | undefined;

    installDesktopSidebarGlassAttribute({
      document: {
        get documentElement() {
          return documentElement;
        },
        addEventListener(_type, listener) {
          readyListeners.push(listener);
        },
      },
      window: {
        addEventListener() {},
      },
      enabled: () => true,
      observeRoot(callback) {
        onRoot = callback;
      },
    });

    assert.equal(root.attributes.has(DESKTOP_SIDEBAR_GLASS_ATTRIBUTE), false);
    documentElement = root;
    onRoot?.();
    assert.equal(root.attributes.has(DESKTOP_SIDEBAR_GLASS_ATTRIBUTE), true);

    documentElement = makeRoot();
    readyListeners[0]?.();
    assert.equal(documentElement.attributes.has(DESKTOP_SIDEBAR_GLASS_ATTRIBUTE), true);
  });
});
