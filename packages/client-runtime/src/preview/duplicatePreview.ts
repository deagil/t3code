import type { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { PreviewOpenInput, PreviewSessionSnapshot } from "@t3tools/contracts/preview";

/** The URL a duplicate tab should load; blank tabs have none. */
export function previewSessionUrl(session: PreviewSessionSnapshot): string | null {
  return session.navStatus._tag === "Idle" ? null : session.navStatus.url;
}

/**
 * Opens a copy of `session` on another thread. `reveal: false` leaves the current
 * thread's panel alone; the new thread still owns the tab when it is opened later.
 */
export function previewDuplicateOpenInput(
  threadId: ThreadId,
  session: PreviewSessionSnapshot,
): PreviewOpenInput | null {
  const url = previewSessionUrl(session);
  if (url === null) return null;
  return {
    threadId,
    url,
    reveal: false,
    ...(session.profileId === undefined ? {} : { profileId: session.profileId }),
    ...(session.viewport === undefined ? {} : { viewport: session.viewport }),
    ...(session.zoomFactor === undefined ? {} : { zoomFactor: session.zoomFactor }),
    ...(session.colorScheme === undefined ? {} : { colorScheme: session.colorScheme }),
    ...(session.runtime === undefined ? {} : { runtime: session.runtime }),
  };
}
