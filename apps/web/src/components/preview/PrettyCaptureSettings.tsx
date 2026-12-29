import { ImageIcon } from "lucide-react";
import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import { useGT } from "gt-react";

import {
  resolvePrettyCaptureBackground,
  usePrettyCaptureStore,
} from "~/browser/prettyCaptureStore";
import {
  decodePortraitImage,
  drawPortraitScreenshot,
  portraitFillColor,
  type PortraitBackground,
} from "~/browser/portraitScreenshot";
import {
  PORTRAIT_WALLPAPER_IDS,
  renderPortraitWallpaper,
  type PortraitWallpaperId,
} from "~/browser/portraitWallpapers";
import { Button } from "~/components/ui/button";
import { Toggle, ToggleGroup } from "~/components/ui/toggle-group";
import { cn } from "~/lib/utils";

function wallpaperLabel(id: PortraitWallpaperId, gt: ReturnType<typeof useGT>): string {
  switch (id) {
    case "violet":
      return gt`Violet wallpaper`;
    case "ridge":
      return gt`Ridge wallpaper`;
    case "grove":
      return gt`Grove wallpaper`;
    case "bloom":
      return gt`Bloom wallpaper`;
    case "sunset":
      return gt`Sunset wallpaper`;
    default: {
      const exhaustive: never = id;
      return exhaustive;
    }
  }
}

function paintWallpaperThumb(canvas: HTMLCanvasElement, id: PortraitWallpaperId) {
  const cssWidth = canvas.clientWidth || 44;
  const cssHeight = canvas.clientHeight || 28;
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(cssWidth * pixelRatio));
  canvas.height = Math.max(1, Math.round(cssHeight * pixelRatio));
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const wallpaper = renderPortraitWallpaper(id, canvas.width, canvas.height);
  ctx.drawImage(wallpaper, 0, 0);
}

function paintPrettyPreview(
  canvas: HTMLCanvasElement,
  page: ImageBitmap,
  background: PortraitBackground,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const composed = document.createElement("canvas");
  const composedCtx = composed.getContext("2d");
  if (!composedCtx) return;
  const layout = drawPortraitScreenshot(composedCtx, page, page.width, page.height, background);
  const cssWidth = canvas.clientWidth || canvas.parentElement?.clientWidth || 320;
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(cssWidth * pixelRatio));
  canvas.height = Math.max(1, Math.round((layout.height / layout.width) * canvas.width));
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(composed, 0, 0, canvas.width, canvas.height);
}

export function PrettyCaptureSettings({
  capturePage,
  onError,
}: {
  readonly capturePage: () => Promise<Uint8Array>;
  readonly onError: (error: unknown) => void;
}) {
  const gt = useGT();
  const backgroundKind = usePrettyCaptureStore((state) => state.backgroundKind);
  const hue = usePrettyCaptureStore((state) => state.hue);
  const wallpaperId = usePrettyCaptureStore((state) => state.wallpaperId);
  const customImage = usePrettyCaptureStore((state) => state.customImage);
  const setHue = usePrettyCaptureStore((state) => state.setHue);
  const setBackgroundKind = usePrettyCaptureStore((state) => state.setBackgroundKind);
  const selectWallpaper = usePrettyCaptureStore((state) => state.selectWallpaper);
  const setCustomImage = usePrettyCaptureStore((state) => state.setCustomImage);
  const [page, setPage] = useState<ImageBitmap | null>(null);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const background = resolvePrettyCaptureBackground({
    backgroundKind,
    hue,
    wallpaperId,
    customImage,
  });
  const loadPage = useEffectEvent(() => capturePage().then(decodePortraitImage));
  const reportError = useEffectEvent(onError);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- captures the current page when the settings flyout opens
  useEffect(() => {
    let cancelled = false;
    let bitmap: ImageBitmap | null = null;
    void loadPage()
      .then((next) => {
        if (cancelled) {
          next.close();
          return;
        }
        bitmap = next;
        setPage(next);
      })
      .catch((error: unknown) => {
        if (!cancelled) reportError(error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      bitmap?.close();
    };
  }, []);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- paints the framed preview after the page bitmap or background changes
  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !page) return;
    paintPrettyPreview(canvas, page, background);
  }, [page, background]);

  return (
    <div
      className="flex w-72 flex-col gap-2"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
    >
      <div
        className="flex min-h-40 items-center justify-center overflow-hidden rounded-lg"
        style={{
          background: background.kind === "fill" ? portraitFillColor(background.hue) : undefined,
        }}
      >
        {page ? (
          <canvas
            className="w-full"
            ref={(node) => {
              previewRef.current = node;
              if (node && page) paintPrettyPreview(node, page, background);
            }}
          />
        ) : (
          <p className="px-3 text-center text-muted-foreground text-xs">
            {loading ? gt`Capturing preview…` : gt`Could not capture this page`}
          </p>
        )}
      </div>
      <ToggleGroup
        aria-label={gt`Pretty Capture background`}
        className="w-full"
        value={[backgroundKind]}
        variant="segmented"
        onValueChange={(values) => {
          const next = values[0];
          if (next === "fill" || next === "image") setBackgroundKind(next);
        }}
      >
        <Toggle className="flex-1" value="fill">
          {gt({ context: "pretty capture background type, solid color" })`Fill`}
        </Toggle>
        <Toggle className="flex-1" value="image">
          {gt({ context: "pretty capture background type, picture" })`Image`}
        </Toggle>
      </ToggleGroup>
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!file) return;
            void decodePortraitImage(file).then(setCustomImage, (error) => onError(error));
          }}
          type="file"
        />
        <Button
          aria-label={gt`Choose image background`}
          onClick={() => fileInputRef.current?.click()}
          size="icon-xs"
          type="button"
          variant="ghost"
        >
          <ImageIcon />
        </Button>
        {backgroundKind === "fill" ? (
          <input
            aria-label={gt`Background hue`}
            className="portrait-hue-slider min-w-0 flex-1"
            max={360}
            min={0}
            onChange={(event) => setHue(Number(event.currentTarget.value))}
            style={
              {
                "--portrait-hue-track":
                  "linear-gradient(to right, #f0f, #f00, #ff0, #0f0, #0ff, #00f, #f0f)",
              } as CSSProperties
            }
            type="range"
            value={hue}
          />
        ) : (
          <div
            aria-label={gt`Wallpapers`}
            className="flex min-w-0 flex-1 gap-1.5 py-0.5"
            role="listbox"
          >
            {PORTRAIT_WALLPAPER_IDS.map((id) => {
              const selected = customImage === null && wallpaperId === id;
              return (
                <button
                  aria-label={wallpaperLabel(id, gt)}
                  aria-selected={selected}
                  className={cn(
                    "h-7 min-w-0 flex-1 overflow-hidden rounded-md border",
                    selected ? "border-primary ring-1 ring-primary" : "border-border/70",
                  )}
                  key={id}
                  onClick={() => selectWallpaper(id)}
                  role="option"
                  type="button"
                >
                  <canvas
                    className="block size-full"
                    ref={(node) => {
                      if (node) paintWallpaperThumb(node, id);
                    }}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
