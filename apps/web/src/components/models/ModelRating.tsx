import type { MeasuredEffort } from "@t3tools/client-runtime/model-comparison/catalog";
import {
  type RatingKind,
  type RatingMark,
  type RatingScales,
  rate,
  ratingRangeMarks,
} from "@t3tools/client-runtime/model-comparison/ratings";
import { formatUsd } from "@t3tools/shared/usageFormat";
import { T, useGT, useLocale } from "gt-react";
import { BrainIcon, DollarSignIcon, ZapIcon } from "lucide-react";

import { cn } from "~/lib/utils";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { measure } from "./modelsView";

const ICONS = { intelligence: BrainIcon, speed: ZapIcon, cost: DollarSignIcon };

function markTone(kind: RatingKind, rating: number): string {
  if (kind !== "cost") return "text-foreground";
  if (rating === 1) return "text-success-foreground";
  if (rating === 4) return "text-warning-foreground";
  return rating === 5 ? "text-destructive-foreground" : "text-foreground";
}

/** Five marks filled by how the figure compares with every benchmarked model. */
export function ModelRating({
  kind,
  figures,
  scales,
}: {
  readonly kind: RatingKind;
  readonly figures: MeasuredEffort;
  readonly scales: RatingScales;
}) {
  const gt = useGT();
  const locale = useLocale();
  const value = measure(kind, figures);
  if (value === null) {
    return (
      <span className="text-xs text-muted-foreground">
        {kind === "speed" ? <T>Unavailable</T> : <T>Not rated</T>}
      </span>
    );
  }
  const rating = rate(kind, value, scales);
  const detail =
    kind === "intelligence"
      ? gt`Benchmark score ${{ score: value.toFixed(1) }}`
      : kind === "speed"
        ? gt`${{ tokens: Math.round(value) }} tokens per second`
        : gt`${{ cost: formatUsd(value, locale) }} per task`;
  const Icon = ICONS[kind];
  return (
    <SharedTooltipTrigger
      label={detail}
      render={
        <span
          role="img"
          aria-label={gt`${{ rating }} of 5. ${{ detail }}`}
          className="inline-flex items-center gap-px"
        />
      }
    >
      {[1, 2, 3, 4, 5].map((mark) => (
        <Icon
          key={mark}
          aria-hidden
          className={cn(
            "size-3",
            mark <= rating ? markTone(kind, rating) : "text-muted-foreground/25",
          )}
        />
      ))}
    </SharedTooltipTrigger>
  );
}

function rangeMarkClass(kind: RatingKind, mark: number, state: RatingMark): string {
  if (state === "off") return "text-muted-foreground/25";
  return cn(markTone(kind, mark), state === "dim" && "opacity-40");
}

/** Range marks for a model whose efforts disagree, with the raw figures on hover. */
export function ModelRatingRange({
  kind,
  efforts,
  scales,
}: {
  readonly kind: RatingKind;
  readonly efforts: ReadonlyArray<MeasuredEffort>;
  readonly scales: RatingScales;
}) {
  const gt = useGT();
  const locale = useLocale();
  if (efforts.length <= 1) {
    return efforts[0] ? (
      <ModelRating kind={kind} figures={efforts[0]} scales={scales} />
    ) : (
      <span className="text-xs text-muted-foreground">
        {kind === "speed" ? <T>Unavailable</T> : <T>Not rated</T>}
      </span>
    );
  }
  const values = efforts.flatMap((figures) => measure(kind, figures) ?? []);
  if (values.length === 0) {
    return (
      <span className="text-xs text-muted-foreground">
        {kind === "speed" ? <T>Unavailable</T> : <T>Not rated</T>}
      </span>
    );
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const marks = ratingRangeMarks(values.map((value) => rate(kind, value, scales)));
  const detail =
    kind === "intelligence"
      ? min === max
        ? gt`Benchmark score ${{ score: min.toFixed(1) }}`
        : gt`Benchmark score ${{ low: min.toFixed(1) }}–${{ high: max.toFixed(1) }}`
      : kind === "speed"
        ? min === max
          ? gt`${{ tokens: Math.round(min) }} tokens per second`
          : gt`${{ low: Math.round(min) }}–${{ high: Math.round(max) }} tokens per second`
        : min === max
          ? gt`${{ cost: formatUsd(min, locale) }} per task`
          : gt`${{ low: formatUsd(min, locale) }}–${{ high: formatUsd(max, locale) }} per task`;
  const Icon = ICONS[kind];
  return (
    <SharedTooltipTrigger
      label={detail}
      render={<span role="img" aria-label={detail} className="inline-flex items-center gap-px" />}
    >
      {[1, 2, 3, 4, 5].map((mark) => (
        <Icon
          key={mark}
          aria-hidden
          className={cn("size-3", rangeMarkClass(kind, mark, marks[mark - 1] ?? "off"))}
        />
      ))}
    </SharedTooltipTrigger>
  );
}

export function ModelRatingRows({
  figures,
  scales,
}: {
  readonly figures: MeasuredEffort;
  readonly scales: RatingScales;
}) {
  const row = "flex items-center justify-between gap-3";
  return (
    <span className="flex w-full flex-col gap-1 text-xs text-muted-foreground">
      <span className={row}>
        <T>Intelligence</T>
        <ModelRating kind="intelligence" figures={figures} scales={scales} />
      </span>
      <span className={row}>
        <T>Speed</T>
        <ModelRating kind="speed" figures={figures} scales={scales} />
      </span>
      <span className={row}>
        <T>Cost</T>
        <ModelRating kind="cost" figures={figures} scales={scales} />
      </span>
    </span>
  );
}
