import type { UsageTokenTotals } from "@t3tools/contracts/usage";
import {
  isModelCostUnknown,
  splitOutputTokens,
  type CategoryCost,
  type ModelTotals,
  type SpeedCost,
} from "@t3tools/shared/usageMerge";
import { formatDateTimeShort, formatHourShort } from "@t3tools/shared/usageFormat";

import { msg } from "gt-react";

import type { ShareSegment } from "./UsageShareBar";

// A 24-hour window across spring-forward opens and closes on the same wall hour; date those two rows.
export function breakdownHourLabel(
  hourStart: string,
  hours: readonly string[],
  timeZone: string,
  hour12: boolean,
  locale?: string,
) {
  const label = (hour: string) => formatHourShort(hour, timeZone, hour12, locale);
  const first = hours[0];
  const last = hours.at(-1);
  const endsCollide =
    first !== undefined && last !== undefined && first !== last && label(first) === label(last);
  return endsCollide && (hourStart === first || hourStart === last)
    ? formatDateTimeShort(hourStart, timeZone, hour12, locale)
    : label(hourStart);
}

export function sortModelsByTokens(models: readonly ModelTotals[]) {
  return models.toSorted(
    (left, right) => right.totalTokens - left.totalTokens || right.costUsd - left.costUsd,
  );
}

/** Unknown cost yields null cost share; unpriced models still have token shares. */
export function modelShare(model: ModelTotals, metric: "cost" | "tokens"): number | null {
  if (metric === "tokens") return model.tokenShare;
  return isModelCostUnknown(model) ? null : model.costShare;
}

/** Returns null without input; cache writes count as misses because input was fully processed. */
export function cacheHitRate({ tokens }: ModelTotals): number | null {
  const input = tokens.uncachedInputTokens + tokens.cachedInputTokens + tokens.cacheCreationTokens;
  return input === 0 ? null : tokens.cachedInputTokens / input;
}

/** Effective USD per million priced tokens, or `null` when none were priced. */
export function costPerMillionTokens(model: ModelTotals): number | null {
  const pricedTokens = model.totalTokens - model.unpricedTokens;
  return pricedTokens <= 0 || isModelCostUnknown(model)
    ? null
    : (model.costUsd / pricedTokens) * 1_000_000;
}

const ink = (percent: number) =>
  `color-mix(in oklab, var(--foreground) ${percent}%, var(--background))`;

const TYPE_COLORS = {
  input: ink(60),
  cacheRead: ink(30),
  cacheWrite: ink(72),
  output: ink(100),
  other: ink(44),
};

const COLORFUL_TYPE_COLORS = {
  input: "#0ea5e9",
  cacheRead: "#8b5cf6",
  cacheWrite: "#14b8a6",
  output: "#f59e0b",
  other: "#f43f5e",
};

const SPEED_COLORS = {
  standard: ink(34),
  fast: ink(66),
  ultrafast: ink(100),
};

const COLORFUL_SPEED_COLORS = {
  standard: "#0ea5e9",
  fast: "#8b5cf6",
  ultrafast: "#f59e0b",
};

export function costTypeSegments(
  cost: CategoryCost,
  palette: "default" | "colorful" = "default",
): readonly ShareSegment[] {
  const colors = palette === "colorful" ? COLORFUL_TYPE_COLORS : TYPE_COLORS;
  return [
    {
      label: msg({ context: "input tokens" })`Input`,
      value: cost.input,
      color: colors.input,
    },
    { label: msg("Cache read"), value: cost.cacheRead, color: colors.cacheRead },
    { label: msg("Cache write"), value: cost.cacheWrite, color: colors.cacheWrite },
    { label: msg("Output"), value: cost.output, color: colors.output },
    {
      label: msg("Other"),
      value: cost.unsplit >= 0.005 ? cost.unsplit : 0,
      color: colors.other,
    },
  ];
}

export function tokenTypeSegments(
  tokens: UsageTokenTotals,
  palette: "default" | "colorful" = "default",
): readonly ShareSegment[] {
  const colors = palette === "colorful" ? COLORFUL_TYPE_COLORS : TYPE_COLORS;
  const { thinking, otherOutput } = splitOutputTokens(tokens);
  return [
    {
      label: msg({ context: "input tokens" })`Input`,
      value: tokens.uncachedInputTokens,
      color: colors.input,
    },
    { label: msg("Cache read"), value: tokens.cachedInputTokens, color: colors.cacheRead },
    { label: msg("Cache write"), value: tokens.cacheCreationTokens, color: colors.cacheWrite },
    { label: msg("Thinking"), value: thinking, color: colors.other },
    {
      label: thinking > 0 ? msg("Other output") : msg("Output"),
      value: otherOutput,
      color: colors.output,
    },
  ];
}

export function speedCostSegments(
  cost: SpeedCost,
  palette: "default" | "colorful" = "default",
): readonly ShareSegment[] {
  const colors = palette === "colorful" ? COLORFUL_SPEED_COLORS : SPEED_COLORS;
  return [
    { label: msg("Standard"), value: cost.standard, color: colors.standard },
    { label: msg("Fast"), value: cost.fast, color: colors.fast },
    { label: msg("Ultrafast"), value: cost.ultrafast, color: colors.ultrafast },
  ];
}
