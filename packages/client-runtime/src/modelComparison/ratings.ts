import type { ModelBenchmark } from "@t3tools/contracts/modelBenchmarks";

export type RatingKind = "intelligence" | "speed" | "cost";

interface Scale {
  /** One mark at or below `low`, three at `mid`, five at or above `high`. */
  readonly low: number;
  readonly mid: number;
  readonly high: number;
}

export interface RatingScales {
  readonly bestIntelligence: number;
  readonly speed: Scale | null;
  readonly cost: Scale | null;
}

/** Shares of the best score that earn five, four, three and two marks. */
const INTELLIGENCE_SHARES = [0.85, 0.74, 0.6, 0.4];

function quantile(sorted: ReadonlyArray<number>, share: number): number {
  const position = (sorted.length - 1) * share;
  const lower = sorted[Math.floor(position)] ?? 0;
  const upper = sorted[Math.ceil(position)] ?? lower;
  return lower + (upper - lower) * (position % 1);
}

function scaleOf(values: ReadonlyArray<number>): Scale | null {
  const sorted = [...values].sort((left, right) => left - right);
  const scale = {
    low: quantile(sorted, 0.1),
    mid: quantile(sorted, 0.5),
    high: quantile(sorted, 0.9),
  };
  return scale.low > 0 && scale.mid > scale.low && scale.high > scale.mid ? scale : null;
}

/** Models this far below the best are old or small, and would drag what "typical" means. */
const TYPICAL_SHARE = 0.4;

/**
 * Read from every benchmarked model, not only the user's, so adding a provider or filtering the
 * page never changes a rating.
 */
export function ratingScales(benchmarks: ReadonlyArray<ModelBenchmark>): RatingScales {
  const bestIntelligence = benchmarks.reduce((best, row) => Math.max(best, row.intelligence), 0);
  const typical = benchmarks.filter((row) => row.intelligence >= bestIntelligence * TYPICAL_SHARE);
  return {
    bestIntelligence,
    speed: scaleOf(typical.flatMap((row) => row.tokensPerSecond ?? [])),
    cost: scaleOf(typical.flatMap((row) => row.costPerTask ?? [])),
  };
}

/** Speed and cost span orders of magnitude, so marks are evenly spaced on a log scale. */
function logRating(value: number, scale: Scale | null): number {
  if (!scale) return 3;
  const { low, mid, high } = scale;
  const clamped = Math.min(high, Math.max(low, value));
  const position =
    clamped <= mid
      ? Math.log(clamped / low) / Math.log(mid / low)
      : 1 + Math.log(clamped / mid) / Math.log(high / mid);
  return Math.round(1 + position * 2);
}

/** One to five. More is smarter and faster, but also dearer. */
export function rate(kind: RatingKind, value: number, scales: RatingScales): number {
  if (kind !== "intelligence") return logRating(value, scales[kind]);
  const share = scales.bestIntelligence > 0 ? value / scales.bestIntelligence : 0;
  const passed = INTELLIGENCE_SHARES.findIndex((threshold) => share >= threshold);
  return passed === -1 ? 1 : 5 - passed;
}

export type RatingMark = "off" | "dim" | "full";

/**
 * Parent-row marks for a model's efforts. A locked rating lights only its own icon. Ratings that
 * show up more than once stay full; a one-off at either end of the range is dim; a gap inside the
 * range is dim even when no effort landed there.
 */
export function ratingRangeMarks(ratings: ReadonlyArray<number>): ReadonlyArray<RatingMark> {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const rating of ratings) {
    if (rating >= 1 && rating <= 5) counts[rating] = (counts[rating] ?? 0) + 1;
  }
  const present = [1, 2, 3, 4, 5].filter((mark) => counts[mark]! > 0);
  if (present.length === 0) return ["off", "off", "off", "off", "off"];
  const locked = present.length === 1;
  const min = present[0]!;
  const max = present[present.length - 1]!;
  return [1, 2, 3, 4, 5].map((mark) => {
    const count = counts[mark]!;
    if (locked) return count > 0 ? "full" : "off";
    if (count >= 2) return "full";
    if (count === 1 && mark !== min && mark !== max) return "full";
    if (count === 1) return "dim";
    if (mark > min && mark < max) return "dim";
    return "off";
  });
}
