import { T } from "gt-react";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "../components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "../components/ui/empty";
import { useOwnerWindow } from "../lib/ownerWindow";
import { useReturnToMainWindow } from "../threadPopoutActions";

import { connectBrowserSurfaceFocus } from "./browserSurfaceFocus";
import {
  acquireBrowserSurface,
  browserSurfaceElementId,
  type BrowserSurfaceCornerRadius,
  useBrowserSurfaceStore,
} from "./browserSurfaceStore";
import { observeResize } from "../lib/observeResize";

interface BrowserSurfaceSlotProps {
  readonly tabId: string;
  readonly visible: boolean;
  readonly cornerRadius?: BrowserSurfaceCornerRadius;
  readonly zIndex?: number;
  readonly layoutVersion?: string | number;
  readonly className?: string;
  readonly fitSourceContent?: boolean;
  /** Page overlays (find bar, agent cursor, agent lock) that must paint above the webview. */
  readonly children?: ReactNode;
}

/**
 * Where a desktop-hosted browser page shows. The page is a webview in the main window, and
 * Electron destroys a webview that moves to another document, so a thread pop-out offers the
 * way back to it instead. Only that explicit action moves the thread.
 */
export function BrowserSurfaceSlot(props: BrowserSurfaceSlotProps) {
  return useOwnerWindow() === window ? (
    <MainWindowBrowserSurfaceSlot {...props} />
  ) : (
    <BrowserInMainWindow className={props.className} />
  );
}

function BrowserInMainWindow({ className }: { readonly className?: string | undefined }) {
  const returnToMainWindow = useReturnToMainWindow();
  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyTitle>
          <T>This browser tab is in the main window</T>
        </EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm" variant="outline" onClick={() => returnToMainWindow?.()}>
          <T>Return to main window to view browser</T>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function MainWindowBrowserSurfaceSlot(props: BrowserSurfaceSlotProps) {
  const {
    tabId,
    visible,
    cornerRadius = 0,
    zIndex = 30,
    layoutVersion,
    className,
    fitSourceContent = false,
    children,
  } = props;
  const presentationRef = useRef({ visible, cornerRadius, zIndex });
  const updateRef = useRef<(() => void) | null>(null);
  const [lifted, setLifted] = useState<{ zIndex: number; container: Element } | null>(null);
  const [overlayContainer, setOverlayContainer] = useState<Element | null>(null);
  const overlayRect = useBrowserSurfaceStore((state) =>
    children && visible ? (state.byTabId[tabId]?.rect ?? null) : null,
  );
  const overlayZIndex = useBrowserSurfaceStore(
    (state) => (state.byTabId[tabId]?.zIndex ?? zIndex) + 1,
  );

  // The lease lives as long as this element for one tab, so the ref callback owns it.
  const attachSurface = (element: HTMLDivElement) => {
    let lease = acquireBrowserSurface(tabId, fitSourceContent);
    // The webview lives in a fixed layer outside the slot, so a sheet's stacking context would cover
    // it. Lift it above the sheet, and its overlays with it, since they cannot leave the sheet's context.
    const sheet = element.closest('[data-slot="sheet-viewport"]');
    const minZIndex = sheet ? Number(getComputedStyle(sheet).zIndex) + 1 || 0 : 0;
    if (sheet?.parentElement && minZIndex > 0) {
      setLifted({ zIndex: minZIndex, container: sheet.parentElement });
      setOverlayContainer(sheet.parentElement);
    } else {
      setOverlayContainer(element.ownerDocument.body);
    }
    const insetSurface = element.closest(
      '[data-preview-panel-mode="inline"] [data-right-panel-surface-content]',
    );
    const update = () => {
      const rect = element.getBoundingClientRect();
      const presentation = presentationRef.current;
      const zIndex = Math.max(presentation.zIndex, minZIndex);
      const effectiveCornerRadius =
        presentation.cornerRadius === 0 && insetSurface !== null
          ? "0 0 11px 11px"
          : presentation.cornerRadius;
      const presented = lease.present(
        {
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          width: Math.max(1, Math.round(rect.width)),
          height: Math.max(1, Math.round(rect.height)),
        },
        presentation.visible && rect.width > 0 && rect.height > 0,
        effectiveCornerRadius,
        zIndex,
      );
      if (presentation.visible && !presented) {
        lease.release();
        lease = acquireBrowserSurface(tabId, fitSourceContent);
        lease.present(
          {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.max(1, Math.round(rect.width)),
            height: Math.max(1, Math.round(rect.height)),
          },
          rect.width > 0 && rect.height > 0,
          effectiveCornerRadius,
          zIndex,
        );
      }
    };
    updateRef.current = update;
    update();
    const observed: Element[] = [element];
    // Inline shells animate without resizing the slot, so observe the shell too.
    const panel = element.closest('[data-preview-panel-mode="inline"]');
    if (panel) observed.push(panel);
    // Sidebar width changes move the slot without changing its size or column offset.
    observed.push(...document.querySelectorAll('[data-slot="sidebar-gap"]'));
    const stopObserving = observeResize(observed, update);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    // A sheet slides in with a transform, which moves the slot without resizing anything.
    sheet?.addEventListener("transitionend", update);
    const disconnectFocus = connectBrowserSurfaceFocus(element, tabId);
    return () => {
      stopObserving();
      disconnectFocus();
      sheet?.removeEventListener("transitionend", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      if (updateRef.current === update) updateRef.current = null;
      lease.release();
    };
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- pushes visibility, radius and stacking to the desktop browser surface after layout
  useLayoutEffect(() => {
    presentationRef.current = { visible, cornerRadius, zIndex };
    updateRef.current?.();
  }, [
    cornerRadius,
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- A layoutVersion bump means the slot moved without resizing, so it re-presents at the new position.
    layoutVersion,
    visible,
    zIndex,
  ]);

  return (
    <>
      <div
        ref={attachSurface}
        className={className}
        data-browser-surface-slot={tabId}
        data-browser-surface-visible={visible ? "" : undefined}
        // A modal sheet aria-hides the webview's fixed layer, so the slot adopts it in the
        // accessibility tree; the webview cannot move into the sheet without losing its guest.
        aria-owns={lifted !== null && visible ? browserSurfaceElementId(tabId) : undefined}
      />
      {children &&
      overlayRect &&
      overlayContainer &&
      overlayRect.width > 0 &&
      overlayRect.height > 0
        ? createPortal(
            // Fixed above the webview. In a sheet this stays in the sheet portal so the dialog
            // keeps treating it as its own content for focus, outside presses and aria-hidden.
            <div
              className="pointer-events-none fixed overflow-hidden"
              style={{
                left: overlayRect.x,
                top: overlayRect.y,
                width: overlayRect.width,
                height: overlayRect.height,
                zIndex: overlayZIndex,
              }}
              data-browser-surface-overlay={tabId}
              {...(lifted ? { "data-base-ui-portal": "" } : {})}
            >
              {children}
            </div>,
            overlayContainer,
          )
        : null}
    </>
  );
}
