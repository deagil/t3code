import type { ComparedModel } from "@t3tools/client-runtime/model-comparison/catalog";
import type { RatingScales } from "@t3tools/client-runtime/model-comparison/ratings";
import type {
  RecommendationKind,
  Recommendation,
} from "@t3tools/client-runtime/model-comparison/recommendations";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { formatUsd } from "@t3tools/shared/usageFormat";
import { T, useGT, useLocale } from "gt-react";
import type { ReactNode } from "react";

import { ModelBreakdown } from "./ModelBreakdown";
import { ModelValueChart } from "./ModelValueChart";
import { modelColors } from "./modelPresentation";
import { type ModelMetric, measure } from "./modelsView";
import { RecommendationCard } from "./RecommendationCard";

/** Recommendations, then the chart, the focused model's figures, and the breakdown. */
export function ModelsOverview({
  environmentId,
  models,
  standouts,
  frame,
  scales,
  picks,
  pickTitles,
  selected,
  providerIcon,
  disabledReason,
  onPick,
}: {
  readonly environmentId: EnvironmentId;
  readonly models: ReadonlyArray<ComparedModel>;
  readonly standouts: ReadonlyArray<ComparedModel>;
  /** Models the chart keeps room for while the provider filter hides them. */
  readonly frame: ReadonlyArray<ComparedModel>;
  readonly scales: RatingScales;
  readonly picks: ReadonlyArray<Recommendation & { readonly kind: RecommendationKind }>;
  readonly pickTitles: Record<RecommendationKind, string>;
  readonly selected: { readonly modelId: string; readonly effort: string | null } | null;
  readonly providerIcon: (model: ComparedModel, effort: string) => ReactNode;
  readonly disabledReason: (model: ComparedModel, effort: string) => string | null;
  readonly onPick: ((model: ComparedModel, effort: string) => void) | null;
}) {
  const gt = useGT();
  const locale = useLocale();
  const speedAvailable = scales.speed !== null;
  const formatMetric = (kind: ModelMetric, value: number | null) =>
    value === null
      ? gt`Unavailable`
      : kind === "intelligence"
        ? value.toFixed(1)
        : kind === "speed"
          ? gt`${{ tokens: Math.round(value) }} tok/s`
          : formatUsd(value, locale);

  const standoutIds = new Set(standouts.map(({ id }) => id));
  const colors = modelColors(models);

  const selectedModel = models.find(({ id }) => id === selected?.modelId);
  const selectedFigures = selectedModel?.efforts.find(({ effort }) => effort === selected?.effort);
  const suggestion = picks[0];
  const focus =
    selectedModel && selectedFigures
      ? { model: selectedModel, figures: selectedFigures, title: gt`Current model` }
      : suggestion
        ? {
            model: suggestion.model,
            figures: suggestion.model.efforts.find(({ effort }) => effort === suggestion.effort)!,
            title: pickTitles[suggestion.kind],
          }
        : null;
  const everyEffort = standouts.flatMap((model) => model.efforts);
  const rankOf = (kind: ModelMetric) => {
    const value = focus && measure(kind, focus.figures);
    if (value === null) return gt`Unavailable`;
    const values = everyEffort.flatMap((figures) => measure(kind, figures) ?? []);
    const better = values.filter((other) => (kind === "cost" ? other < value : other > value));
    return gt`${{ rank: better.length + 1 }} of ${{ total: Math.max(values.length, better.length + 1) }}`;
  };
  return (
    <div className="flex flex-col gap-6">
      {picks.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-foreground">
            <T>Recommended for everyday work</T>
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {picks.map((recommendation) => (
              <RecommendationCard
                key={recommendation.kind}
                title={pickTitles[recommendation.kind]}
                recommendation={recommendation}
                scales={scales}
                icon={providerIcon(recommendation.model, recommendation.effort)}
                isSelected={
                  selected?.modelId === recommendation.model.id &&
                  selected.effort === recommendation.effort
                }
                disabledReason={disabledReason(recommendation.model, recommendation.effort)}
                onPick={onPick}
              />
            ))}
          </div>
        </section>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          <T>Recommendations are unavailable until a model has both a score and a price.</T>
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-foreground">
          <T>Quality against price</T>
        </h2>
        <ModelValueChart
          models={standouts}
          frame={frame}
          colors={colors}
          scales={scales}
          selected={selected}
          onPick={onPick}
        />
      </section>

      {focus ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-foreground">{focus.title}</h2>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-1 md:grid-cols-5">
            <Figure
              label={gt`Benchmark score`}
              value={formatMetric("intelligence", focus.figures.intelligence)}
            />
            <Figure label={gt`Score rank`} value={rankOf("intelligence")} />
            <Figure
              label={gt`Speed`}
              value={
                speedAvailable
                  ? formatMetric("speed", focus.figures.tokensPerSecond)
                  : gt`Unavailable`
              }
            />
            <Figure
              label={gt`Cost per task`}
              value={formatMetric("cost", focus.figures.costPerTask)}
            />
            <Figure label={gt`Price rank, cheapest first`} value={rankOf("cost")} />
          </dl>
        </section>
      ) : null}

      {speedAvailable ? null : (
        <p role="status" className="text-sm text-muted-foreground">
          <T>Speed is unavailable. Artificial Analysis did not publish a speed for these models.</T>
        </p>
      )}
      <ModelBreakdown
        environmentId={environmentId}
        models={models}
        standoutIds={standoutIds}
        scales={scales}
        selected={selected}
        providerIcon={providerIcon}
        disabledReason={disabledReason}
        onPick={onPick}
      />
    </div>
  );
}

function Figure({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-base font-medium text-foreground tabular-nums">{value}</dd>
    </div>
  );
}
