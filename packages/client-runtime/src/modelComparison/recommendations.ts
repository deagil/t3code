import type { ComparedModel } from "./catalog.ts";
import { type PricedPoint, nonDominated, pricedPoints } from "./scatter.ts";

export interface Recommendation extends PricedPoint {
  readonly model: ComparedModel;
}

export type RecommendationKind = "capable" | "balanced" | "efficient";

/** Shares of the best score: the middle efforts of the leading models, not their dearest peaks. */
const PRACTICAL_FROM = 0.71;
const PRACTICAL_TO = 0.805;

/**
 * The scores an everyday pick should land in. Measured from the best benchmarked model, not the
 * best on offer, or someone without the leading model would be steered to weak ones.
 */
export function practicalBand(bestIntelligence: number) {
  return { min: bestIntelligence * PRACTICAL_FROM, max: bestIntelligence * PRACTICAL_TO };
}

/**
 * The bend in the curve: nearest to costing nothing and scoring everything. Not score per dollar,
 * which always crowns the cheapest model.
 */
function knee(points: ReadonlyArray<Recommendation>): Recommendation | undefined {
  const costs = points.map((point) => Math.log(point.cost));
  const scores = points.map((point) => point.intelligence);
  const share = (value: number, values: ReadonlyArray<number>) => {
    const low = Math.min(...values);
    const range = Math.max(...values) - low;
    return range === 0 ? 0 : (value - low) / range;
  };
  return points
    .map((point) => ({
      point,
      distance: Math.hypot(
        scores.length > 1 ? 1 - share(point.intelligence, scores) : 0,
        share(Math.log(point.cost), costs),
      ),
    }))
    .sort((left, right) => left.distance - right.distance)[0]?.point;
}

/**
 * Up to three efforts nothing else beats on both price and score, on different models when
 * possible. Never the same effort twice.
 */
export function recommendModels(
  models: ReadonlyArray<ComparedModel>,
  bestIntelligence: number,
): ReadonlyArray<Recommendation & { readonly kind: RecommendationKind }> {
  const band = practicalBand(bestIntelligence);
  const points = models.flatMap((model) =>
    pricedPoints(model).map((point) => ({ ...point, model })),
  );
  const above = points.filter((point) => point.intelligence >= band.min);
  const inBand = above.filter((point) => point.intelligence <= band.max);
  const pool = [inBand, above, points].find((candidates) => candidates.length > 0) ?? [];
  const frontier = [...nonDominated(pool)].sort((left, right) => left.cost - right.cost);
  const without = (...taken: ReadonlyArray<Recommendation>) => {
    const others = frontier.filter((point) => taken.every(({ model }) => model !== point.model));
    return others.length > 0 ? others : frontier.filter((point) => !taken.includes(point));
  };
  const capable = frontier.at(-1);
  if (!capable) return [];
  const efficient = without(capable)[0];
  const balanced = efficient && knee(without(capable, efficient));
  return [
    { ...capable, kind: "capable" as const },
    ...(balanced ? [{ ...balanced, kind: "balanced" as const }] : []),
    ...(efficient ? [{ ...efficient, kind: "efficient" as const }] : []),
  ];
}
