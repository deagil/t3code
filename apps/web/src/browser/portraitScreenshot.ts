export const DEFAULT_PORTRAIT_HUE = 52;

/** Matches the in-IDE browser inset (`rounded-xl` / seam `surfaceRadius`). */
const PREVIEW_INSET_RADIUS = 12;
const PREVIEW_INSET_BORDER = 6;

export type PortraitBackground =
  | { readonly kind: "fill"; readonly hue: number }
  | { readonly kind: "image"; readonly image: CanvasImageSource };

export function portraitFillColor(hue: number): string {
  return `hsl(${Math.round(((hue % 360) + 360) % 360)} 78% 64%)`;
}

function portraitPixelRatio() {
  return typeof window === "undefined" ? 1 : Math.max(1, window.devicePixelRatio || 1);
}

export function portraitCanvasSize(pageWidth: number, pageHeight: number) {
  const scale = Math.max(1, pageWidth / 1280);
  const padding = Math.round(56 * scale);
  return {
    width: pageWidth + padding * 2,
    height: pageHeight + padding * 2,
    padding,
    border: Math.round(PREVIEW_INSET_BORDER * portraitPixelRatio() * scale),
    radius: Math.round(PREVIEW_INSET_RADIUS * portraitPixelRatio() * scale),
    scale,
  };
}

function imageSize(image: CanvasImageSource): { width: number; height: number } {
  if ("videoWidth" in image) {
    return { width: image.videoWidth, height: image.videoHeight };
  }
  if ("naturalWidth" in image) {
    return { width: image.naturalWidth, height: image.naturalHeight };
  }
  if ("width" in image && "height" in image) {
    return { width: Number(image.width), height: Number(image.height) };
  }
  return { width: 0, height: 0 };
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  width: number,
  height: number,
) {
  const source = imageSize(image);
  if (source.width <= 0 || source.height <= 0) return;
  const scale = Math.max(width / source.width, height / source.height);
  const drawWidth = source.width * scale;
  const drawHeight = source.height * scale;
  ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

export function drawPortraitScreenshot(
  ctx: CanvasRenderingContext2D,
  page: CanvasImageSource,
  pageWidth: number,
  pageHeight: number,
  background: PortraitBackground,
) {
  const layout = portraitCanvasSize(pageWidth, pageHeight);
  const { width, height, padding, border, radius, scale } = layout;
  // Recording locks the encoded size on the first frame; resizing later would clear the stream canvas.
  if (ctx.canvas.width !== width || ctx.canvas.height !== height) {
    ctx.canvas.width = width;
    ctx.canvas.height = height;
  }

  if (background.kind === "fill") {
    ctx.fillStyle = portraitFillColor(background.hue);
    ctx.fillRect(0, 0, width, height);
  } else {
    drawCover(ctx, background.image, width, height);
  }

  const x = padding;
  const y = padding;

  ctx.save();
  ctx.shadowColor = "rgb(0 0 0 / 18%)";
  ctx.shadowBlur = 16 * scale;
  ctx.shadowOffsetY = 4 * scale;
  ctx.fillStyle = "rgb(255 255 255 / 28%)";
  roundedRectPath(ctx, x, y, pageWidth, pageHeight, radius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundedRectPath(ctx, x, y, pageWidth, pageHeight, radius);
  ctx.clip();
  ctx.drawImage(page, x, y, pageWidth, pageHeight);
  ctx.restore();

  ctx.save();
  // Keep the stroke outside the page so a thicker frame does not cover content.
  const outset = border / 2;
  roundedRectPath(
    ctx,
    x - outset,
    y - outset,
    pageWidth + border,
    pageHeight + border,
    radius + outset,
  );
  ctx.strokeStyle = "rgb(255 255 255 / 88%)";
  ctx.lineWidth = border;
  ctx.stroke();
  ctx.restore();

  return layout;
}

export async function decodePortraitImage(source: Blob | Uint8Array): Promise<ImageBitmap> {
  if (source instanceof Blob) return createImageBitmap(source);
  const copy = new Uint8Array(source.byteLength);
  copy.set(source);
  return createImageBitmap(new Blob([copy], { type: "image/png" }));
}

export async function composePortraitScreenshotPng(
  pagePng: Uint8Array,
  background: PortraitBackground,
): Promise<Uint8Array> {
  const page = await decodePortraitImage(pagePng);
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    drawPortraitScreenshot(ctx, page, page.width, page.height, background);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (value) => (value ? resolve(value) : reject(new Error("PNG encode failed"))),
        "image/png",
      );
    });
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    page.close();
  }
}
