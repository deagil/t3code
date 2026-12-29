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
      saveScreenshot: async (tabId: string, data: Uint8Array) => {
        if (typeof nativePreviewBridge.saveScreenshot === "function") {
          return nativePreviewBridge.saveScreenshot(tabId, data);
        }
        const copy = new Uint8Array(data.byteLength);
        copy.set(data);
        const blob = new Blob([copy], { type: "image/png" });
        const picker = (
          window as Window & {
            showSaveFilePicker?: (options: {
              suggestedName: string;
              startIn: "desktop";
              types: Array<{ description: string; accept: Record<string, Array<string>> }>;
            }) => Promise<{
              createWritable: () => Promise<{
                write: (data: Blob) => Promise<void>;
                close: () => Promise<void>;
              }>;
            }>;
          }
        ).showSaveFilePicker;
        if (picker) {
          const handle = await picker({
            suggestedName: "Portrait screenshot.png",
            startIn: "desktop",
            types: [{ description: "PNG", accept: { "image/png": [".png"] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
        } else {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = "Portrait screenshot.png";
          link.click();
          URL.revokeObjectURL(url);
        }
        return {
          id: "portrait-desktop",
          tabId,
          path: "",
          mimeType: "image/png" as const,
          sizeBytes: data.byteLength,
          createdAt: new Date().toISOString(),
        };
      },
      recording: {
        ...nativePreviewBridge.recording,
        startScreencast: async (tabId: string) =>
          unwrapPreviewCaptureResult(await nativePreviewBridge.recording.startScreencast(tabId)),
      },
    }
  : null;
