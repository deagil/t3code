import type { ModelBenchmark } from "@t3tools/contracts/modelBenchmarks";

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** The feed sends numbers as numbers in some fields and as strings in others. */
function firstNumber(...values: ReadonlyArray<unknown>): number | undefined {
  for (const value of values) {
    const parsed = typeof value === "string" && value.trim() ? Number(value) : value;
    if (typeof parsed === "number" && Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function firstText(...values: ReadonlyArray<unknown>): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

// `max` is not here: Alibaba has a model tier called Max, so "qwen3.8-max" is a model, not an effort.
const EFFORT_SUFFIX = /-(minimal|low|medium|high|xhigh)$/;

/** Paid tiers flatten fields the free tier nests, so each value is looked for in both places. */
function parseRow(value: unknown): ModelBenchmark | null {
  const row = record(value);
  const evaluations = record(row.evaluations);
  const performance = record(row.performance);
  const maker = record(row.model_creator);
  const slug = firstText(row.slug, row.id);
  const creator = firstText(maker.slug, maker.name, maker.id, row.model_creator);
  const intelligence = firstNumber(
    evaluations.artificial_analysis_intelligence_index,
    row.artificial_analysis_intelligence_index,
  );
  if (!slug || !creator || intelligence === undefined) return null;
  const costPerTask = firstNumber(
    record(record(row.artificial_analysis_intelligence_index_cost).cost_per_task).total_cost,
  );
  const performanceV3 = record(row.performance_v3);
  // From 10 Dec 2026 the old `performance` medians are always null. Speed now lives on
  // `performance_v3.mean_output_tokens_per_second`. Coding and agentic indices are unpublished.
  const tokensPerSecond = firstNumber(
    performanceV3.mean_output_tokens_per_second,
    row.mean_output_tokens_per_second,
    row.median_output_tokens_per_second,
    performance.median_output_tokens_per_second,
  );
  const effort = EFFORT_SUFFIX.exec(slug);
  return {
    creator,
    base: effort ? slug.slice(0, effort.index) : slug,
    effort: effort?.[1] ?? "default",
    intelligence,
    // Zero means the feed has no measurement, not a free or stalled model.
    ...(costPerTask !== undefined && costPerTask > 0 ? { costPerTask } : {}),
    ...(tokensPerSecond !== undefined && tokensPerSecond > 0 ? { tokensPerSecond } : {}),
  };
}

export interface BenchmarkPage {
  readonly benchmarks: ReadonlyArray<ModelBenchmark>;
  readonly hasMore: boolean;
}

/** Null when the body is not a page of models. A row in an unknown shape is left out. */
export function parseBenchmarkPage(body: unknown): BenchmarkPage | null {
  const { data, pagination } = record(body);
  if (!Array.isArray(data)) return null;
  return {
    benchmarks: data.flatMap((row) => parseRow(row) ?? []),
    hasMore: record(pagination).has_more === true,
  };
}
