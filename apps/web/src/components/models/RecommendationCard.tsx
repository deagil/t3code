import type { ComparedModel } from "@t3tools/client-runtime/model-comparison/catalog";
import type { RatingScales } from "@t3tools/client-runtime/model-comparison/ratings";
import type { Recommendation } from "@t3tools/client-runtime/model-comparison/recommendations";
import { formatUsd } from "@t3tools/shared/usageFormat";
import { T, useLocale, Var } from "gt-react";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";
import { ModelEffortName } from "./ModelEffortName";
import { ModelRatingRows } from "./ModelRating";

export function RecommendationCard({
  title,
  recommendation,
  scales,
  icon,
  isSelected,
  disabledReason,
  onPick,
}: {
  readonly title: string;
  readonly recommendation: Recommendation;
  readonly scales: RatingScales;
  readonly icon: ReactNode;
  readonly isSelected: boolean;
  readonly disabledReason: string | null;
  readonly onPick: ((model: ComparedModel, effort: string) => void) | null;
}) {
  const locale = useLocale();
  const { model, effort, cost, intelligence } = recommendation;
  const figures = model.efforts.find((point) => point.effort === effort)!;
  const canPick = onPick !== null && !isSelected && disabledReason === null;
  return (
    <button
      type="button"
      disabled={!canPick}
      onClick={() => onPick?.(model, effort)}
      className={cn(
        "flex min-w-0 flex-col items-start gap-1.5 rounded-xl border p-4 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        isSelected && "bg-accent",
        canPick && "cursor-pointer hover:bg-accent/50",
        disabledReason && "opacity-50",
      )}
    >
      <span className="text-xs text-muted-foreground">
        {title}
        {isSelected ? (
          <>
            {" · "}
            <T>Selected</T>
          </>
        ) : null}
      </span>
      <span className="flex w-full min-w-0 items-center gap-2">
        {icon}
        <ModelEffortName label={model.label} effort={effort} />
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">
        <T>
          <Var>{formatUsd(cost, locale)}</Var> per task, score <Var>{intelligence.toFixed(1)}</Var>
        </T>
      </span>
      <ModelRatingRows figures={figures} scales={scales} />
      {disabledReason ? (
        <span className="text-xs text-muted-foreground">{disabledReason}</span>
      ) : null}
    </button>
  );
}
