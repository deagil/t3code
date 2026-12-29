import { previewDuplicateOpenInput } from "@t3tools/client-runtime/preview/duplicate";
import type { AtomCommandResult } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { PreviewOpenInput, PreviewSessionSnapshot } from "@t3tools/contracts/preview";

import { readThreadPreviewState } from "~/previewStateStore";
import { openPanelInPlace, useRightPanelStore } from "~/rightPanelStore";

import { openPreviewSession } from "./openPreviewSession";

/** Copies this thread's open browser URLs onto another thread without switching the visible panel. */
export async function duplicateThreadPreviews<E>(input: {
  readonly from: ScopedThreadRef;
  readonly to: ScopedThreadRef;
  readonly openPreview: (request: {
    readonly environmentId: EnvironmentId;
    readonly input: PreviewOpenInput;
  }) => Promise<AtomCommandResult<PreviewSessionSnapshot, E>>;
}): Promise<void> {
  const sessions = Object.values(readThreadPreviewState(input.from).sessions);
  for (const session of sessions) {
    const openInput = previewDuplicateOpenInput(input.to.threadId, session);
    if (openInput === null || openInput.url === undefined) continue;
    const result = await openPreviewSession({
      openPreview: input.openPreview,
      threadRef: input.to,
      url: openInput.url,
      ...(openInput.profileId === undefined ? {} : { profileId: openInput.profileId }),
      ...(openInput.viewport === undefined ? {} : { viewport: openInput.viewport }),
      ...(openInput.zoomFactor === undefined ? {} : { zoomFactor: openInput.zoomFactor }),
      ...(openInput.colorScheme === undefined ? {} : { colorScheme: openInput.colorScheme }),
      ...(openInput.runtime === undefined ? {} : { runtime: openInput.runtime }),
      reveal: false,
    });
    if (result._tag === "Success") {
      openPanelInPlace(() =>
        useRightPanelStore.getState().openBrowser(input.to, result.value.tabId),
      );
    }
  }
}
