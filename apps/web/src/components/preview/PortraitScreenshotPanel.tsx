import { Flower2, ImageIcon, X } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useGT } from "gt-react";

import {
  composePortraitScreenshotPng,
  decodePortraitImage,
  DEFAULT_PORTRAIT_HUE,
  drawPortraitScreenshot,
  portraitFillColor,
  type PortraitBackground,
} from "~/browser/portraitScreenshot";
import {
  PORTRAIT_WALLPAPER_IDS,
  renderPortraitWallpaper,
  type PortraitWallpaperId,
} from "~/browser/portraitWallpapers";
import { ExpandedImageDialog } from "~/components/chat/ExpandedImageDialog";
import type { ExpandedImagePreview } from "~/components/chat/ExpandedImagePreview";
import { Button } from "~/components/ui/button";
import {
  Popover,
  PopoverClose,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "~/components/ui/popover";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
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

function paintPortraitPreview(
  canvas: HTMLCanvasElement,
  page: ImageBitmap,
  fill: PortraitBackground,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const composed = document.createElement("canvas");
  const composedCtx = composed.getContext("2d");
  if (!composedCtx) return;
  const layout = drawPortraitScreenshot(composedCtx, page, page.width, page.height, fill);
  const cssWidth = canvas.clientWidth || canvas.parentElement?.clientWidth || 320;
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(cssWidth * pixelRatio));
  canvas.height = Math.max(1, Math.round((layout.height / layout.width) * canvas.width));
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(composed, 0, 0, canvas.width, canvas.height);
}

export interface PortraitScreenshotActions {
  readonly disabled?: boolean | undefined;
  readonly capturePage: () => Promise<Uint8Array>;
  readonly save: (png: Uint8Array) => Promise<void>;
  readonly onError: (error: unknown) => void;
}

export function PortraitScreenshotButton({
  disabled,
  capturePage,
  save,
  onError,
}: PortraitScreenshotActions) {
  const gt = useGT();
  const [open, setOpen] = useState(false);
  const [hue, setHue] = useState(DEFAULT_PORTRAIT_HUE);
  const [backgroundKind, setBackgroundKind] = useState<"fill" | "image">("fill");
  const [page, setPage] = useState<ImageBitmap | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<ImageBitmap | null>(null);
  const [wallpaperId, setWallpaperId] = useState<PortraitWallpaperId | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openingPreview, setOpeningPreview] = useState(false);
  const [expandedPreview, setExpandedPreview] = useState<ExpandedImagePreview | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const lightboxOpenRef = useRef(false);
  const expandedSrcRef = useRef<string | null>(null);
  const previewRequestRef = useRef(0);
  const panelOpen = open && expandedPreview === null;
  const replacePage = (next: ImageBitmap | null) => {
    setPage(next);
  };

  const replaceBackgroundImage = (next: ImageBitmap | null) => {
    setBackgroundImage(next);
  };

  const selectWallpaper = async (id: PortraitWallpaperId) => {
    try {
      replaceBackgroundImage(await createImageBitmap(renderPortraitWallpaper(id)));
      setWallpaperId(id);
      setBackgroundKind("image");
    } catch (error) {
      onError(error);
    }
  };

  const loadPage = async () => {
    setLoading(true);
    try {
      replacePage(await decodePortraitImage(await capturePage()));
    } catch (error) {
      replacePage(null);
      onError(error);
    } finally {
      setLoading(false);
    }
  };

  const background = (): PortraitBackground | null => {
    if (backgroundKind === "image") {
      return backgroundImage ? { kind: "image", image: backgroundImage } : null;
    }
    return { kind: "fill", hue };
  };

  const previewFill =
    backgroundKind === "image"
      ? backgroundImage
        ? ({ kind: "image", image: backgroundImage } as const)
        : null
      : ({ kind: "fill", hue } as const);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- paints the composed portrait onto the preview canvas after the page bitmap or background changes
  useEffect(() => {
    const canvas = previewRef.current;
    if (!panelOpen || !canvas || !page || !previewFill) return;
    paintPortraitPreview(canvas, page, previewFill);
  }, [page, previewFill, panelOpen]);

  const capture = async () => {
    const fill = background();
    if (!fill || saving) return;
    setSaving(true);
    try {
      const png = await composePortraitScreenshotPng(await capturePage(), fill);
      await save(png);
      setOpen(false);
    } catch (error) {
      onError(error);
    } finally {
      setSaving(false);
    }
  };

  const closeExpandedPreview = () => {
    const src = expandedSrcRef.current;
    expandedSrcRef.current = null;
    lightboxOpenRef.current = false;
    setExpandedPreview(null);
    if (src) URL.revokeObjectURL(src);
  };

  const openExpandedPreview = async () => {
    const fill = background();
    if (!page || !fill || openingPreview) return;
    setOpeningPreview(true);
    const request = previewRequestRef.current;
    try {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      drawPortraitScreenshot(ctx, page, page.width, page.height, fill);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (value) => (value ? resolve(value) : reject(new Error("PNG encode failed"))),
          "image/png",
        );
      });
      if (request !== previewRequestRef.current) return;
      const src = URL.createObjectURL(blob);
      if (expandedSrcRef.current) URL.revokeObjectURL(expandedSrcRef.current);
      expandedSrcRef.current = src;
      lightboxOpenRef.current = true;
      setExpandedPreview({
        images: [
          {
            src,
            name: "Portrait screenshot.png",
            mimeType: "image/png",
            ownsSrc: true,
          },
        ],
        index: 0,
      });
    } catch (error) {
      onError(error);
    } finally {
      setOpeningPreview(false);
    }
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- revokes the lightbox blob URL if the portrait button unmounts while the preview is open
  useEffect(() => {
    return () => {
      if (expandedSrcRef.current) URL.revokeObjectURL(expandedSrcRef.current);
    };
  }, []);

  const portraitLabel = gt`Portrait screenshot`;

  return (
    <>
      <Popover
        open={panelOpen}
        onOpenChange={(next) => {
          if (!next && lightboxOpenRef.current) return;
          if (!next) previewRequestRef.current += 1;
          setOpen(next);
          if (next) void loadPage();
        }}
      >
        <SharedTooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  variant={open ? "secondary" : "ghost"}
                  size="icon-xs"
                  aria-label={gt`Capture portrait screenshot`}
                  type="button"
                  disabled={disabled}
                />
              }
            />
          }
          label={gt`Portrait screenshot`}
        >
          <Flower2 className={cn(open && "text-primary")} />
        </SharedTooltipTrigger>
        <PopoverPopup align="end" className="w-80" padding="compact" width="auto">
          <div className="flex flex-col gap-2">
            <PopoverTitle className="sr-only">{gt`Capture in Portrait Mode`}</PopoverTitle>
            <Button
              className="w-full"
              disabled={disabled || loading || saving || !page || background() === null}
              onClick={() => void capture()}
              size="compact"
              type="button"
            >
              {gt`Capture in Portrait Mode`}
            </Button>
            <div
              className="flex min-h-40 items-center justify-center overflow-hidden rounded-lg"
              style={{
                background:
                  backgroundKind === "fill"
                    ? portraitFillColor(hue)
                    : backgroundImage
                      ? undefined
                      : "var(--color-muted)",
              }}
            >
              {page && (backgroundKind === "fill" || backgroundImage) ? (
                <button
                  aria-label={gt`Preview ${{ label: portraitLabel }}`}
                  className="block w-full cursor-zoom-in"
                  disabled={openingPreview}
                  onClick={() => void openExpandedPreview()}
                  type="button"
                >
                  <canvas
                    className="w-full"
                    ref={(node) => {
                      previewRef.current = node;
                      if (node && page && previewFill)
                        paintPortraitPreview(node, page, previewFill);
                    }}
                  />
                </button>
              ) : (
                <p className="px-3 text-center text-muted-foreground text-xs">
                  {loading
                    ? gt`Capturing preview…`
                    : backgroundKind === "image"
                      ? gt`Choose an image background`
                      : gt`Could not capture this page`}
                </p>
              )}
            </div>
            <ToggleGroup
              aria-label={gt`Portrait background`}
              className="w-full"
              value={[backgroundKind]}
              variant="segmented"
              onValueChange={(values) => {
                const next = values[0];
                if (next === "fill" || next === "image") {
                  setBackgroundKind(next);
                  if (next === "image" && !backgroundImage) void selectWallpaper("violet");
                }
              }}
            >
              <Toggle className="flex-1" value="fill">
                {gt({ context: "portrait background type, solid color" })`Fill`}
              </Toggle>
              <Toggle className="flex-1" value="image">
                {gt({ context: "portrait background type, picture" })`Image`}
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
                  void decodePortraitImage(file).then(
                    (bitmap) => {
                      replaceBackgroundImage(bitmap);
                      setWallpaperId(null);
                      setBackgroundKind("image");
                    },
                    (error) => onError(error),
                  );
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
                    const selected = wallpaperId === id;
                    return (
                      <button
                        aria-label={wallpaperLabel(id, gt)}
                        aria-selected={selected}
                        className={cn(
                          "h-7 min-w-0 flex-1 overflow-hidden rounded-md border",
                          selected ? "border-primary ring-1 ring-primary" : "border-border/70",
                        )}
                        key={id}
                        onClick={() => void selectWallpaper(id)}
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
              <PopoverClose
                render={
                  <Button
                    aria-label={gt`Close portrait screenshot`}
                    size="icon-xs"
                    type="button"
                    variant="ghost"
                  />
                }
              >
                <X />
              </PopoverClose>
            </div>
          </div>
        </PopoverPopup>
      </Popover>
      {expandedPreview ? (
        <ExpandedImageDialog preview={expandedPreview} onClose={closeExpandedPreview} />
      ) : null}
    </>
  );
}
