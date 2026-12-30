import { useEffect, useRef } from "react";

import { observeResize } from "~/lib/observeResize";
import { cn } from "~/lib/utils";

import { createFritBand, type FritBand } from "./fritBand";
import { usePreviewAgentPageLockStore } from "./previewAgentPageLock";

const prefersReducedMotion = (canvas: HTMLCanvasElement) =>
  canvas.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches ?? false;

/** Covers a page while the agent uses it: the dotted edge shows it, and clicks stop here. */
export function PreviewAgentLock({
  tabId,
  active,
  darkPage,
}: {
  readonly tabId: string;
  readonly active: boolean;
  readonly darkPage: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bandRef = useRef<FritBand | null>(null);
  const shownRef = useRef<boolean | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- owns the canvas painter and repaints it when the page area resizes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const band = createFritBand(canvas);
    bandRef.current = band;
    shownRef.current = null;
    const stopObserving = observeResize(canvas, () => band.redraw());
    return () => {
      stopObserving();
      band.dispose();
      bandRef.current = null;
    };
  }, []);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- starts the canvas transition when control changes hands
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || shownRef.current === active) return;
    bandRef.current?.setActive(active, shownRef.current !== null && !prefersReducedMotion(canvas));
    shownRef.current = active;
  }, [active]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the desktop webview sits outside this overlay, so it reads the lock from the store
  useEffect(() => {
    usePreviewAgentPageLockStore.getState().setLocked(tabId, active);
    return () => usePreviewAgentPageLockStore.getState().setLocked(tabId, false);
  }, [active, tabId]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- repaints the canvas when the page behind it turns light or dark
  useEffect(() => bandRef.current?.setColor(darkPage ? "white" : "black"), [darkPage]);

  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-0 z-[35] translate-z-0 touch-none",
        active ? "pointer-events-auto cursor-not-allowed" : "pointer-events-none",
      )}
      data-preview-agent-lock={active ? "" : undefined}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={() => {
        const canvas = canvasRef.current;
        if (canvas && !prefersReducedMotion(canvas)) bandRef.current?.swell();
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <canvas ref={canvasRef} className="block size-full" />
    </div>
  );
}
