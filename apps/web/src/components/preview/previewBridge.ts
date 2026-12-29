import { PROVIDER_SEND_TURN_MAX_FILE_BYTES } from "@t3tools/contracts/chatAttachment";
import {
  PreviewCaptureFailure,
  type PreviewCaptureFailureEncoded,
} from "@t3tools/contracts/previewCapture";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const decodeCaptureFailure = Schema.decodeUnknownOption(PreviewCaptureFailure);

// Decode here because contextBridge strips custom properties from rejected Errors.
function unwrapPreviewCaptureResult<A>(result: A | PreviewCaptureFailureEncoded): A {
  const failure = decodeCaptureFailure(result);
  if (Option.isSome(failure)) throw failure.value;
  return result as A;
}

const nativePreviewBridge =
  typeof window === "undefined" ? null : (window.desktopBridge?.preview ?? null);

/** Per tab: replaces a lost guest and returns true. Only loading an address or reloading asks. */
export const guestRequests = new Map<string, (url?: string) => boolean>();

export const previewBridge = nativePreviewBridge
  ? {
      ...nativePreviewBridge,
      navigate: async (tabId: string, url: string) => {
        await nativePreviewBridge.navigate(tabId, url);
        guestRequests.get(tabId)?.(url);
      },
      refresh: async (tabId: string) => {
        if (!guestRequests.get(tabId)?.()) await nativePreviewBridge.refresh(tabId);
      },
      hardReload: async (tabId: string) => {
        if (!guestRequests.get(tabId)?.()) await nativePreviewBridge.hardReload(tabId);
      },
      captureScreenshot: async (tabId: string) =>
        unwrapPreviewCaptureResult(await nativePreviewBridge.captureScreenshot(tabId)),
      captureScreenshotPng: async (tabId: string) => {
        // Installed desktop builds still expose only the saving screenshot call.
        if (typeof nativePreviewBridge.captureScreenshotPng !== "function") {
          const artifact = unwrapPreviewCaptureResult(
            await nativePreviewBridge.captureScreenshot(tabId),
          );
          return nativePreviewBridge.readArtifact(
            artifact.id,
            Math.max(1, Math.min(artifact.sizeBytes, PROVIDER_SEND_TURN_MAX_FILE_BYTES)),
          );
        }
        return unwrapPreviewCaptureResult(await nativePreviewBridge.captureScreenshotPng(tabId));
      },
      canSaveUserCapture: typeof nativePreviewBridge.saveScreenshot === "function",
      saveScreenshot: async (tabId: string, data: Uint8Array, threadTitle?: string) => {
        if (typeof nativePreviewBridge.saveScreenshot === "function") {
          return nativePreviewBridge.saveScreenshot(tabId, data, threadTitle);
        }
        // Older desktop builds can persist renderer bytes only through recording.save.
        const saved = await nativePreviewBridge.recording.save(
          tabId,
          "image/png",
          data,
          threadTitle,
        );
        return {
          id: saved.id,
          tabId: saved.tabId,
          path: saved.path,
          mimeType: "image/png" as const,
          sizeBytes: saved.sizeBytes,
          createdAt: saved.createdAt,
        };
      },
      recording: {
        ...nativePreviewBridge.recording,
        startScreencast: async (tabId: string) =>
          unwrapPreviewCaptureResult(await nativePreviewBridge.recording.startScreencast(tabId)),
      },
    }
  : null;
