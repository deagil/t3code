export const PORTRAIT_WALLPAPER_IDS = ["violet", "ridge", "grove", "bloom", "sunset"] as const;

export type PortraitWallpaperId = (typeof PORTRAIT_WALLPAPER_IDS)[number];

const WALLPAPER_WIDTH = 1600;
const WALLPAPER_HEIGHT = 1000;

type Stop = readonly [number, string];
type Point = readonly [number, number];

function clampByte(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function fillVertical(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  stops: ReadonlyArray<Stop>,
) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function fillLinear(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: ReadonlyArray<Stop>,
) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgb(0 0 0 / 0%)");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function at(points: ReadonlyArray<Point>, index: number): Point {
  const clamped = Math.max(0, Math.min(points.length - 1, index));
  return points[clamped] ?? [0, 0];
}

function traceCrest(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  crest: ReadonlyArray<Point>,
  move: boolean,
) {
  if (crest.length === 0) return;
  const start = at(crest, 0);
  if (move) ctx.moveTo(start[0] * width, start[1] * height);
  else ctx.lineTo(start[0] * width, start[1] * height);
  for (let i = 0; i < crest.length - 1; i++) {
    const p0 = at(crest, i - 1);
    const p1 = at(crest, i);
    const p2 = at(crest, i + 1);
    const p3 = at(crest, i + 2);
    ctx.bezierCurveTo(
      (p1[0] + (p2[0] - p0[0]) / 6) * width,
      (p1[1] + (p2[1] - p0[1]) / 6) * height,
      (p2[0] - (p3[0] - p1[0]) / 6) * width,
      (p2[1] - (p3[1] - p1[1]) / 6) * height,
      p2[0] * width,
      p2[1] * height,
    );
  }
}

function waveBand(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  crest: ReadonlyArray<Point>,
  fill: string | CanvasGradient,
) {
  if (crest.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, at(crest, 0)[1] * height);
  traceCrest(ctx, width, height, crest, false);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function hillPath(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ridge: ReadonlyArray<Point>,
  side: "left" | "right",
) {
  if (ridge.length === 0) return;
  const start = at(ridge, 0);
  const end = at(ridge, ridge.length - 1);
  ctx.beginPath();
  if (side === "left") {
    ctx.moveTo(0, height);
    ctx.lineTo(0, start[1] * height);
    traceCrest(ctx, width, height, ridge, false);
    ctx.lineTo(end[0] * width, height);
  } else {
    ctx.moveTo(width, height);
    ctx.lineTo(start[0] * width, height);
    traceCrest(ctx, width, height, ridge, false);
    ctx.lineTo(width, end[1] * height);
  }
  ctx.closePath();
}

function hill(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ridge: ReadonlyArray<Point>,
  side: "left" | "right",
  fill: string | CanvasGradient,
) {
  hillPath(ctx, width, height, ridge, side);
  ctx.fillStyle = fill;
  ctx.fill();
}

function clipHill(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ridge: ReadonlyArray<Point>,
  side: "left" | "right",
) {
  hillPath(ctx, width, height, ridge, side);
  ctx.clip();
}

function fillLoop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  loop: ReadonlyArray<Point>,
  fill: string | CanvasGradient,
) {
  if (loop.length < 3) return;
  ctx.beginPath();
  traceCrest(ctx, width, height, [...loop, at(loop, 0), at(loop, 1)], true);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function noise(x: number, y: number, seed: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function addGrain(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number) {
  const image = ctx.getImageData(0, 0, width, height);
  const data = image.data;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const delta = (noise(x, y, 17) - 0.5) * amount;
      data[i] = clampByte((data[i] ?? 0) + delta);
      data[i + 1] = clampByte((data[i + 1] ?? 0) + delta);
      data[i + 2] = clampByte((data[i + 2] ?? 0) + delta);
    }
  }
  ctx.putImageData(image, 0, 0);
}

function soften(canvas: HTMLCanvasElement, px: number) {
  if (px < 0.4) return;
  const copy = document.createElement("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  const copyCtx = copy.getContext("2d");
  const ctx = canvas.getContext("2d");
  if (!copyCtx || !ctx) return;
  copyCtx.drawImage(canvas, 0, 0);
  ctx.filter = `blur(${px}px)`;
  ctx.drawImage(copy, 0, 0);
  ctx.filter = "none";
}

function drawViolet(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = fillLinear(ctx, width * 0.42, 0, width * 0.62, height * 0.7, [
    [0, "#d2c2d6"],
    [0.28, "#e6c8d6"],
    [1, "#e4a4c4"],
  ]);
  ctx.fillRect(0, 0, width, height);
  glow(ctx, width * 0.52, height * 0.48, width * 0.2, "rgb(232 164 196 / 42%)");

  const farHill: ReadonlyArray<Point> = [
    [0.66, 1.04],
    [0.58, 0.82],
    [0.54, 0.64],
    [0.56, 0.46],
    [0.64, 0.28],
    [0.76, 0.12],
    [0.9, 0.02],
    [1.04, -0.04],
  ];
  hill(
    ctx,
    width,
    height,
    farHill,
    "right",
    fillLinear(ctx, width * 0.56, height * 0.04, width, height * 0.7, [
      [0, "#f4bdd8"],
      [0.5, "#eca4cc"],
      [1, "#e08ec4"],
    ]),
  );
  ctx.save();
  clipHill(ctx, width, height, farHill, "right");
  waveBand(
    ctx,
    width,
    height,
    [
      [0.58, 0.28],
      [0.68, 0.18],
      [0.8, 0.12],
      [0.92, 0.1],
      [1.04, 0.14],
    ],
    fillLinear(ctx, width * 0.7, height * 0.08, width, height * 0.42, [
      [0, "#f8cce0"],
      [1, "#f0b0d4"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [0.56, 0.48],
      [0.66, 0.36],
      [0.8, 0.28],
      [0.94, 0.26],
      [1.04, 0.3],
    ],
    fillLinear(ctx, width * 0.62, height * 0.26, width, height * 0.58, [
      [0, "#f2b4d4"],
      [1, "#e698c8"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [0.56, 0.68],
      [0.68, 0.56],
      [0.82, 0.48],
      [0.96, 0.46],
      [1.04, 0.5],
    ],
    fillLinear(ctx, width * 0.58, height * 0.46, width, height * 0.78, [
      [0, "#ea9ccc"],
      [1, "#dc80c0"],
    ]),
  );
  ctx.restore();

  const nearHill: ReadonlyArray<Point> = [
    [-0.02, 0.02],
    [0.14, 0.08],
    [0.28, 0.2],
    [0.4, 0.36],
    [0.5, 0.54],
    [0.56, 0.72],
    [0.54, 0.88],
    [0.46, 1.04],
  ];
  hill(
    ctx,
    width,
    height,
    nearHill,
    "left",
    fillLinear(ctx, 0, 0, width * 0.46, height * 0.5, [
      [0, "#d82eae"],
      [1, "#c424b0"],
    ]),
  );
  ctx.save();
  clipHill(ctx, width, height, nearHill, "left");
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.14],
      [0.12, 0.22],
      [0.26, 0.36],
      [0.38, 0.52],
      [0.48, 0.7],
      [0.54, 0.88],
    ],
    fillLinear(ctx, 0, height * 0.14, width * 0.42, height * 0.58, [
      [0, "#b81cbe"],
      [1, "#a616c4"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.3],
      [0.12, 0.4],
      [0.26, 0.54],
      [0.38, 0.7],
      [0.48, 0.88],
      [0.5, 1.04],
    ],
    fillLinear(ctx, 0, height * 0.3, width * 0.4, height * 0.74, [
      [0, "#9016c8"],
      [1, "#7c14cc"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.48],
      [0.12, 0.56],
      [0.26, 0.7],
      [0.38, 0.84],
      [0.44, 1.04],
    ],
    fillLinear(ctx, 0, height * 0.48, width * 0.36, height, [
      [0, "#6812c4"],
      [1, "#5610c8"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.66],
      [0.14, 0.72],
      [0.28, 0.84],
      [0.38, 1.04],
    ],
    fillLinear(ctx, 0, height * 0.66, width * 0.32, height, [
      [0, "#4810b4"],
      [1, "#3c10bc"],
    ]),
  );
  ctx.restore();

  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.86],
      [0.2, 0.9],
      [0.44, 0.94],
      [0.68, 0.88],
      [1.02, 0.82],
    ],
    fillLinear(ctx, 0, height * 0.82, width, height, [
      [0, "#2a0c76"],
      [0.5, "#380c96"],
      [1, "#4a08c0"],
    ]),
  );
}

function drawRidge(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = fillLinear(ctx, 0, 0, width, height * 0.42, [
    [0, "#9ad4f4"],
    [0.45, "#62aee0"],
    [1, "#2f72b4"],
  ]);
  ctx.fillRect(0, 0, width, height);
  waveBand(
    ctx,
    width,
    height,
    [
      [0.34, 0.26],
      [0.52, 0.2],
      [0.72, 0.24],
      [0.9, 0.22],
      [1.02, 0.26],
    ],
    fillLinear(ctx, width * 0.45, height * 0.18, width, height * 0.4, [
      [0, "#7eb6e0"],
      [1, "#3d78b4"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [0.42, 0.34],
      [0.6, 0.28],
      [0.78, 0.32],
      [1.02, 0.3],
    ],
    fillLinear(ctx, width * 0.5, height * 0.26, width, height * 0.46, [
      [0, "#5a9ad0"],
      [1, "#2f6aa8"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [0.32, 0.42],
      [0.5, 0.36],
      [0.68, 0.4],
      [0.86, 0.37],
      [1.02, 0.42],
    ],
    fillLinear(ctx, width * 0.4, height * 0.34, width, height * 0.52, [
      [0, "rgb(244 248 252 / 92%)"],
      [0.55, "rgb(228 238 246 / 88%)"],
      [1, "rgb(208 224 238 / 80%)"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.22],
      [0.18, 0.24],
      [0.38, 0.34],
      [0.58, 0.46],
      [0.78, 0.52],
      [1.02, 0.5],
    ],
    fillLinear(ctx, 0, height * 0.22, width * 0.85, height * 0.7, [
      [0, "#e45662"],
      [0.35, "#ef6a48"],
      [0.7, "#f08a42"],
      [1, "#eea24c"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [0.62, 0.56],
      [0.76, 0.5],
      [0.9, 0.48],
      [1.02, 0.52],
    ],
    fillLinear(ctx, width * 0.64, height * 0.46, width, height * 0.66, [
      [0, "#f0a44e"],
      [1, "#f2c462"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.5],
      [0.22, 0.54],
      [0.46, 0.62],
      [0.72, 0.58],
      [1.02, 0.64],
    ],
    fillLinear(ctx, 0, height * 0.5, width * 0.4, height * 0.84, [
      [0, "#c43a78"],
      [0.5, "#b43888"],
      [1, "#8a3a92"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.76],
      [0.28, 0.8],
      [0.58, 0.74],
      [1.02, 0.8],
    ],
    fillLinear(ctx, 0, height * 0.74, 0, height, [
      [0, "#2c5288"],
      [1, "#1a3a68"],
    ]),
  );
}

function drawGrove(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = fillLinear(ctx, 0, 0, width, height * 0.42, [
    [0, "#f0a4ac"],
    [0.38, "#c0b0f4"],
    [1, "#6a7cf4"],
  ]);
  ctx.fillRect(0, 0, width, height);
  hill(
    ctx,
    width,
    height,
    [
      [0.4, 1.04],
      [0.52, 0.3],
      [0.66, 0.12],
      [0.82, 0.04],
      [0.96, 0.02],
      [1.04, 0.06],
    ],
    "right",
    fillLinear(ctx, width * 0.5, 0, width, height * 0.38, [
      [0, "#d4cafc"],
      [1, "#8c98f8"],
    ]),
  );
  hill(
    ctx,
    width,
    height,
    [
      [0.5, 1.04],
      [0.62, 0.24],
      [0.78, 0.12],
      [0.94, 0.1],
      [1.04, 0.16],
    ],
    "right",
    fillLinear(ctx, width * 0.55, 0, width, height * 0.42, [
      [0, "#c0b8fc"],
      [1, "#7486f4"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.1],
      [0.2, 0.16],
      [0.42, 0.28],
      [0.64, 0.42],
      [0.84, 0.5],
      [1.02, 0.46],
    ],
    fillLinear(ctx, 0, height * 0.1, width, height * 0.55, [
      [0, "#f58a58"],
      [0.5, "#ee6a5c"],
      [1, "#e08aa4"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.3],
      [0.22, 0.36],
      [0.46, 0.48],
      [0.7, 0.54],
      [1.02, 0.5],
    ],
    fillLinear(ctx, 0, height * 0.3, width, height * 0.72, [
      [0, "#1a5a2c"],
      [0.55, "#286632"],
      [1, "#1c5228"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.52],
      [0.22, 0.5],
      [0.46, 0.6],
      [0.7, 0.56],
      [1.02, 0.62],
    ],
    fillLinear(ctx, 0, height * 0.5, width, height, [
      [0, "#b6d44e"],
      [0.45, "#7aa23a"],
      [1, "#3e702c"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.72],
      [0.18, 0.66],
      [0.36, 0.76],
      [0.56, 0.72],
      [0.8, 0.82],
      [1.02, 0.76],
    ],
    fillLinear(ctx, 0, height * 0.66, width * 0.5, height, [
      [0, "#c8e064"],
      [1, "#90b446"],
    ]),
  );
}

function drawBloom(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = fillLinear(ctx, 0, 0, width, height, [
    [0, "#9ed6f2"],
    [0.5, "#4e98d4"],
    [1, "#245088"],
  ]);
  ctx.fillRect(0, 0, width, height);
  glow(ctx, width * 0.18, 0, width * 0.4, "rgb(220 240 250 / 62%)");

  fillLoop(
    ctx,
    width,
    height,
    [
      [-0.08, 0.22],
      [0.08, 0.16],
      [0.24, 0.24],
      [0.34, 0.46],
      [0.26, 0.74],
      [0.08, 1.02],
      [-0.1, 0.86],
      [-0.08, 0.5],
    ],
    fillLinear(ctx, 0, height * 0.16, width * 0.32, height * 0.95, [
      [0, "#f8d56c"],
      [1, "#ef9a42"],
    ]),
  );
  fillLoop(
    ctx,
    width,
    height,
    [
      [0.16, 0.02],
      [0.36, -0.06],
      [0.58, 0.04],
      [0.68, 0.26],
      [0.6, 0.52],
      [0.4, 0.64],
      [0.2, 0.5],
      [0.12, 0.22],
    ],
    fillLinear(ctx, width * 0.28, 0, width * 0.56, height * 0.58, [
      [0, "#fde486"],
      [0.4, "#f6b650"],
      [1, "#ee9640"],
    ]),
  );
  fillLoop(
    ctx,
    width,
    height,
    [
      [0.58, 0.04],
      [0.8, -0.04],
      [1.06, 0.08],
      [1.08, 0.4],
      [0.94, 0.7],
      [0.72, 0.74],
      [0.58, 0.5],
      [0.54, 0.22],
    ],
    fillLinear(ctx, width * 0.64, height * 0.04, width, height * 0.68, [
      [0, "#f8c058"],
      [1, "#e6863a"],
    ]),
  );
  fillLoop(
    ctx,
    width,
    height,
    [
      [-0.08, 0.58],
      [0.12, 0.48],
      [0.32, 0.6],
      [0.38, 0.86],
      [0.24, 1.08],
      [-0.06, 1.06],
      [-0.1, 0.8],
    ],
    fillLinear(ctx, 0, height * 0.5, width * 0.34, height, [
      [0, "#f4c258"],
      [1, "#de8838"],
    ]),
  );
  fillLoop(
    ctx,
    width,
    height,
    [
      [0.3, 0.4],
      [0.48, 0.32],
      [0.66, 0.46],
      [0.7, 0.74],
      [0.56, 1.08],
      [0.3, 1.08],
      [0.24, 0.78],
      [0.26, 0.54],
    ],
    fillLinear(ctx, width * 0.34, height * 0.34, width * 0.6, height, [
      [0, "#f0a646"],
      [0.45, "#de6c30"],
      [1, "#c24424"],
    ]),
  );
  fillLoop(
    ctx,
    width,
    height,
    [
      [0.58, 0.54],
      [0.78, 0.46],
      [1.06, 0.58],
      [1.08, 0.9],
      [0.92, 1.08],
      [0.62, 1.06],
      [0.54, 0.8],
    ],
    fillLinear(ctx, width * 0.6, height * 0.5, width, height, [
      [0, "#ee9640"],
      [1, "#c64e28"],
    ]),
  );
  glow(ctx, width * 0.48, height * 0.62, width * 0.14, "rgb(168 56 32 / 32%)");
}

function drawSunset(ctx: CanvasRenderingContext2D, width: number, height: number) {
  fillVertical(ctx, width, height, [
    [0, "#ffd4b4"],
    [0.16, "#ffbc7c"],
    [0.36, "#f88c4c"],
    [0.54, "#e85c32"],
    [0.7, "#c43c3a"],
    [1, "#10141c"],
  ]);
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.08],
      [0.22, 0.12],
      [0.48, 0.07],
      [0.74, 0.11],
      [1.02, 0.08],
    ],
    "#ffd0ae",
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.2],
      [0.2, 0.24],
      [0.46, 0.18],
      [0.72, 0.23],
      [1.02, 0.2],
    ],
    fillLinear(ctx, 0, height * 0.18, 0, height * 0.36, [
      [0, "#ffb270"],
      [1, "#fe9a4c"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.34],
      [0.22, 0.38],
      [0.48, 0.33],
      [0.74, 0.39],
      [1.02, 0.35],
    ],
    fillLinear(ctx, 0, height * 0.32, 0, height * 0.5, [
      [0, "#f87c3c"],
      [1, "#f0944a"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.48],
      [0.2, 0.52],
      [0.46, 0.46],
      [0.72, 0.52],
      [1.02, 0.48],
    ],
    fillLinear(ctx, 0, height * 0.46, 0, height * 0.62, [
      [0, "#e44e2a"],
      [1, "#d43e2e"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.62],
      [0.22, 0.66],
      [0.48, 0.6],
      [0.74, 0.66],
      [1.02, 0.62],
    ],
    fillLinear(ctx, 0, height * 0.6, width, height * 0.74, [
      [0, "#7c5aac"],
      [1, "#6656b6"],
    ]),
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.72],
      [0.24, 0.76],
      [0.5, 0.71],
      [0.76, 0.76],
      [1.02, 0.72],
    ],
    "#5c4aa6",
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.82],
      [0.26, 0.8],
      [0.54, 0.84],
      [1.02, 0.81],
    ],
    "#3c3070",
  );
  waveBand(
    ctx,
    width,
    height,
    [
      [-0.02, 0.9],
      [0.3, 0.88],
      [0.62, 0.92],
      [1.02, 0.89],
    ],
    "#10141c",
  );
}

export function drawPortraitWallpaper(
  ctx: CanvasRenderingContext2D,
  id: PortraitWallpaperId,
  width: number,
  height: number,
) {
  switch (id) {
    case "violet":
      drawViolet(ctx, width, height);
      return;
    case "ridge":
      drawRidge(ctx, width, height);
      return;
    case "grove":
      drawGrove(ctx, width, height);
      return;
    case "bloom":
      drawBloom(ctx, width, height);
      return;
    case "sunset":
      drawSunset(ctx, width, height);
      return;
    default: {
      const exhaustive: never = id;
      return exhaustive;
    }
  }
}

export function renderPortraitWallpaper(
  id: PortraitWallpaperId,
  width = WALLPAPER_WIDTH,
  height = WALLPAPER_HEIGHT,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  drawPortraitWallpaper(ctx, id, width, height);
  soften(canvas, Math.max(0.5, width / 1200));
  addGrain(ctx, width, height, width < 200 ? 10 : 16);
  return canvas;
}
