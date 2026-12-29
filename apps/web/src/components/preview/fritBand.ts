const ROWS = 5;
const BAND_PX = 16;
const GAP_PX = BAND_PX / ROWS;
const ROW_DELAY_MS = 55;
const ROW_MS = 200;
const SWELL_MS = 360;
const SWELL_ROWS = 1.5;

const easeOut = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

function dotRadius(row: number, rows: number): number {
  const depth = row / (rows + 0.35);
  return depth >= 1 ? 0 : GAP_PX * (0.2 + 0.92 * (1 - depth) ** 1.25);
}

export interface FritBand {
  readonly setActive: (active: boolean, animate: boolean) => void;
  readonly swell: () => void;
  readonly setColor: (color: string) => void;
  readonly redraw: () => void;
  readonly dispose: () => void;
}

/**
 * The dotted band around a car window, on a canvas. It paints only while a row grows or shrinks,
 * so a page that stays locked costs no frames.
 */
export function createFritBand(canvas: HTMLCanvasElement): FritBand {
  const view = canvas.ownerDocument.defaultView ?? window;
  const rowCount = ROWS + Math.ceil(SWELL_ROWS);
  let color = "black";
  let active = false;
  let from: number[] = Array.from({ length: rowCount }, () => 0);
  let changedAt = Number.NEGATIVE_INFINITY;
  let swelledAt = Number.NEGATIVE_INFINITY;
  let frame: number | null = null;

  const levelAt = (row: number, now: number) => {
    const order = active ? row : ROWS - Math.min(ROWS, row);
    const progress = easeOut((now - changedAt - order * ROW_DELAY_MS) / ROW_MS);
    const start = from[row] ?? 0;
    return start + ((active ? 1 : 0) - start) * progress;
  };

  const paint = (now: number) => {
    const context = canvas.getContext("2d");
    if (!context) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    const scale = view.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    if (width < BAND_PX * 2 || height < BAND_PX * 2) return;
    const swellProgress = (now - swelledAt) / SWELL_MS;
    const swell = swellProgress < 1 ? SWELL_ROWS * Math.sin(Math.PI * swellProgress) : 0;
    const radii = Array.from(
      { length: rowCount },
      (_, row) => dotRadius(row, ROWS + swell) * levelAt(row, now),
    );
    if (radii.every((radius) => radius <= 0)) return;

    const columns = 2 * Math.round(width / (2 * GAP_PX));
    const lines = 2 * Math.round(height / (2 * GAP_PX));
    const stepX = width / columns;
    const stepY = height / lines;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = color;
    context.beginPath();
    const dot = (column: number, line: number) => {
      if ((column + line) % 2 !== 0) return;
      const row = Math.min(column, columns - column, line, lines - line);
      const radius = radii[row] ?? 0;
      if (radius <= 0) return;
      const x = column * stepX;
      const y = line * stepY;
      context.moveTo(x + radius, y);
      context.arc(x, y, radius, 0, Math.PI * 2);
    };
    for (let line = 0; line <= lines; line += 1) {
      const wholeLine = line < rowCount || line > lines - rowCount;
      for (let column = 0; column <= columns; column += 1) {
        if (!wholeLine && column === rowCount) column = Math.max(column, columns - rowCount);
        dot(column, line);
      }
    }
    context.fill();
  };

  const settledAt = () =>
    Math.max(changedAt + ROWS * ROW_DELAY_MS + ROW_MS + ROW_DELAY_MS, swelledAt + SWELL_MS);
  const cancel = () => {
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
  };
  const run = () => {
    cancel();
    const step = () => {
      const now = performance.now();
      paint(now);
      frame = now < settledAt() ? view.requestAnimationFrame(step) : null;
    };
    step();
  };

  return {
    setActive: (next, animate) => {
      const now = performance.now();
      from = from.map((_, row) => levelAt(row, now));
      active = next;
      changedAt = animate ? now : Number.NEGATIVE_INFINITY;
      run();
    },
    swell: () => {
      if (!active) return;
      swelledAt = performance.now();
      run();
    },
    setColor: (next) => {
      color = next;
      if (frame === null) paint(performance.now());
    },
    redraw: () => {
      if (frame === null) paint(performance.now());
    },
    dispose: cancel,
  };
}
