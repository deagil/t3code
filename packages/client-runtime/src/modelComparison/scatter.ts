import type { ComparedModel } from "./catalog.ts";

export const SCATTER_PADDING = { top: 20, right: 24, bottom: 46, left: 44 };

/** Score lines the plot always reaches, so it does not rescale with every small change. */
const LOW_SCORE = 35;
const HIGH_SCORE = 60;

export interface PricedPoint {
  readonly effort: string;
  readonly cost: number;
  readonly intelligence: number;
}

export interface ScatterPoint extends PricedPoint {
  readonly x: number;
  readonly y: number;
  /** Nothing else on the plot is both cheaper and at least as strong. */
  readonly isBestBuy: boolean;
}

export interface ScatterSeries {
  readonly model: ComparedModel;
  /** One per effort, left to right. */
  readonly points: ReadonlyArray<ScatterPoint>;
  readonly peak: ScatterPoint;
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ScatterLayout {
  readonly series: ReadonlyArray<ScatterSeries>;
  readonly bestBuys: ReadonlyArray<ScatterPoint>;
  /** Drawn around the points in the practical band. */
  readonly band: Box | null;
  readonly costTicks: ReadonlyArray<{ readonly cost: number; readonly x: number }>;
  readonly scoreTicks: ReadonlyArray<{ readonly score: number; readonly y: number }>;
}

/** The efforts with both a score and a price, which are the ones a plot or a pick can use. */
export function pricedPoints(model: ComparedModel): ReadonlyArray<PricedPoint> {
  return model.efforts.flatMap(({ effort, intelligence, costPerTask }) =>
    intelligence === null || costPerTask === null
      ? []
      : [{ effort, intelligence, cost: costPerTask }],
  );
}

/** The points no other point beats on both price and score. */
export function nonDominated<Point extends PricedPoint>(
  points: ReadonlyArray<Point>,
): ReadonlyArray<Point> {
  return points.filter(
    (point) =>
      !points.some(
        (other) =>
          other.cost <= point.cost &&
          other.intelligence >= point.intelligence &&
          (other.cost < point.cost || other.intelligence > point.intelligence),
      ),
  );
}

/** $0.10, $0.50, $1, $5: powers of ten alone leave a log axis mostly unmarked. */
function logTicks(low: number, high: number): ReadonlyArray<number> {
  const ticks: number[] = [];
  for (let power = Math.floor(low); power <= Math.ceil(high); power += 1) {
    for (const factor of [1, 5]) {
      const position = power + Math.log10(factor);
      if (position >= low && position <= high) ticks.push(factor * 10 ** power);
    }
  }
  return ticks;
}

/** Cost falls to the right, so the strong and cheap models sit in the top right corner. */
export function layoutScatter(input: {
  readonly models: ReadonlyArray<ComparedModel>;
  /** Models the axes always make room for, so hiding some never moves the rest. */
  readonly frame: ReadonlyArray<ComparedModel>;
  readonly width: number;
  readonly height: number;
  readonly band: { readonly min: number; readonly max: number };
}): ScatterLayout | null {
  const drawn = input.models.flatMap((model) => {
    const points = pricedPoints(model);
    return points.length > 0 ? [{ model, points }] : [];
  });
  if (drawn.length === 0) return null;
  const points = drawn.flatMap((entry) => entry.points);
  const framed = [...points, ...input.frame.flatMap(pricedPoints)];
  const costs = framed.map((point) => Math.log10(point.cost));
  const scores = framed.map((point) => point.intelligence);
  const cheapest = Math.min(...costs) - 0.12;
  const dearest = Math.max(...costs) + 0.12;
  const margin = Math.max(Math.max(...scores) - Math.min(...scores), 1) * 0.12;
  const lowScore = Math.min(Math.min(...scores) - margin, LOW_SCORE);
  const highScore = Math.max(Math.max(...scores) + margin, HIGH_SCORE);
  const innerWidth = Math.max(input.width - SCATTER_PADDING.left - SCATTER_PADDING.right, 1);
  const innerHeight = Math.max(input.height - SCATTER_PADDING.top - SCATTER_PADDING.bottom, 1);
  const toX = (logCost: number) =>
    SCATTER_PADDING.left + ((dearest - logCost) / (dearest - cheapest)) * innerWidth;
  const toY = (score: number) =>
    SCATTER_PADDING.top + ((highScore - score) / (highScore - lowScore)) * innerHeight;

  const bestBuys = new Set(nonDominated(points));
  const series = drawn.map((entry) => {
    const placed = entry.points
      .map((point) => ({
        ...point,
        x: toX(Math.log10(point.cost)),
        y: toY(point.intelligence),
        isBestBuy: bestBuys.has(point),
      }))
      .sort((left, right) => left.x - right.x);
    return {
      model: entry.model,
      points: placed,
      peak: placed.reduce((best, point) => (point.y < best.y ? point : best)),
    };
  });

  const placed = series.flatMap((entry) => entry.points);
  const inBand = placed.filter(
    (point) => point.intelligence >= input.band.min && point.intelligence <= input.band.max,
  );
  const boxMargin = 10;
  const left = Math.min(...inBand.map((point) => point.x)) - boxMargin;
  const top = Math.min(...inBand.map((point) => point.y)) - boxMargin;
  const scoreTicks: number[] = [];
  for (let score = Math.ceil(lowScore / 5) * 5; score <= highScore; score += 5) {
    scoreTicks.push(score);
  }
  return {
    series,
    bestBuys: placed.filter((point) => point.isBestBuy).sort((first, second) => first.x - second.x),
    band:
      inBand.length === 0
        ? null
        : {
            x: left,
            y: top,
            width: Math.max(...inBand.map((point) => point.x)) + boxMargin - left,
            height: Math.max(...inBand.map((point) => point.y)) + boxMargin - top,
          },
    costTicks: logTicks(cheapest, dearest).map((cost) => ({ cost, x: toX(Math.log10(cost)) })),
    scoreTicks: scoreTicks.map((score) => ({ score, y: toY(score) })),
  };
}

export interface ScatterLabel {
  readonly model: ComparedModel;
  readonly x: number;
  readonly y: number;
  readonly anchor: "start" | "end";
}

/** Points along every line, close enough together that no label fits between two. */
const tracePoints = (layout: ScatterLayout) =>
  layout.series.flatMap(({ points }) =>
    points.flatMap((point, index) => {
      const next = points[index + 1];
      if (!next) return [{ x: point.x, y: point.y }];
      const steps = Math.max(1, Math.ceil(Math.hypot(next.x - point.x, next.y - point.y) / 6));
      return Array.from({ length: steps }, (_, step) => ({
        x: point.x + ((next.x - point.x) * step) / steps,
        y: point.y + ((next.y - point.y) * step) / steps,
      }));
    }),
  );

/**
 * Names each line at its strongest point, clear of the lines where there is room. A label that
 * would cover another is left out.
 */
export function placeScatterLabels(
  layout: ScatterLayout,
  width: number,
): ReadonlyArray<ScatterLabel> {
  const characterWidth = 6.1;
  const traces = tracePoints(layout);
  const placed: { left: number; right: number; y: number }[] = [];
  return [...layout.series]
    .sort((first, second) => first.peak.y - second.peak.y)
    .flatMap(({ model, peak }) => {
      const labelWidth = model.label.length * characterWidth;
      const candidates = [-8, 13, -20, 25]
        .flatMap((offset) =>
          (["start", "end"] as const).map((anchor) => {
            const x = peak.x + (anchor === "start" ? 9 : -9);
            const left = anchor === "start" ? x : x - labelWidth;
            return { anchor, x, y: peak.y + offset, left, right: left + labelWidth };
          }),
        )
        .filter(
          ({ left, right, y }) =>
            left >= SCATTER_PADDING.left &&
            right <= width &&
            !placed.some(
              (other) =>
                Math.abs(other.y - y) < 12 && left < other.right + 6 && other.left < right + 6,
            ),
        )
        .map((candidate) => ({
          ...candidate,
          // The text sits on y, so it reaches about ten pixels above it.
          covered: traces.filter(
            ({ x, y }) =>
              x > candidate.left - 5 &&
              x < candidate.right + 5 &&
              y > candidate.y - 14 &&
              y < candidate.y + 6,
          ).length,
        }))
        .sort((first, second) => first.covered - second.covered);
      const best = candidates[0];
      if (!best) return [];
      placed.push(best);
      return [{ model, x: best.x, y: best.y, anchor: best.anchor }];
    });
}
