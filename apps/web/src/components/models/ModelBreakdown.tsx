import {
  type ComparedModel,
  modelMetricBound,
  resolveOffer,
} from "@t3tools/client-runtime/model-comparison/catalog";
import type { RatingScales } from "@t3tools/client-runtime/model-comparison/ratings";
import { providerModelKey } from "@t3tools/client-runtime/model-ordering";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { T, useGT, useMessages } from "gt-react";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  StarIcon,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import {
  useEnvironmentModelPreferences,
  useToggleEnvironmentModelFavorite,
} from "~/hooks/useSettings";
import { cn } from "~/lib/utils";
import { Button, InlineButton } from "../ui/button";
import { Input } from "../ui/input";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { ModelRating, ModelRatingRange } from "./ModelRating";
import { ModelTableFooter } from "./ModelTableFooter";
import { effortLabel, EFFORT_TONES } from "./modelPresentation";
import { type ModelMetric, METRIC_OPTIONS } from "./modelsView";
import { useGroupedModelSearch } from "./useModelSearch";

type SortKey = "name" | ModelMetric;

const metricColumnClass = (column: ModelMetric) =>
  column === "speed" ? "hidden sm:table-cell" : undefined;

function compareModels(
  left: ComparedModel,
  right: ComparedModel,
  key: SortKey,
  ascending: boolean,
): number {
  const direction = ascending ? 1 : -1;
  if (key === "name") return direction * left.label.localeCompare(right.label);
  const leftValue = modelMetricBound(left, key);
  const rightValue = modelMetricBound(right, key);
  if (leftValue === null || rightValue === null) {
    return Number(leftValue === null) - Number(rightValue === null);
  }
  return direction * (leftValue - rightValue);
}

export function ModelBreakdown({
  environmentId,
  models,
  standoutIds,
  scales,
  selected,
  providerIcon,
  disabledReason,
  onPick,
}: {
  readonly environmentId: EnvironmentId;
  readonly models: ReadonlyArray<ComparedModel>;
  readonly standoutIds: ReadonlySet<string>;
  readonly scales: RatingScales;
  readonly selected: { readonly modelId: string; readonly effort: string | null } | null;
  readonly providerIcon: (model: ComparedModel, effort: string) => ReactNode;
  readonly disabledReason: (model: ComparedModel, effort: string) => string | null;
  readonly onPick: ((model: ComparedModel, effort: string) => void) | null;
}) {
  const gt = useGT();
  const { favorites } = useEnvironmentModelPreferences(environmentId);
  const toggleFavorite = useToggleEnvironmentModelFavorite(environmentId);
  const favoriteKeys = new Set(
    favorites.map((favorite) => providerModelKey(favorite.provider, favorite.model)),
  );
  const [sort, setSort] = useState<{ key: SortKey; ascending: boolean }>({
    key: "intelligence",
    ascending: false,
  });
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const search = useGroupedModelSearch(models, standoutIds, (left, right) =>
    compareModels(left, right, sort.key, sort.ascending),
  );
  const metricOptions =
    scales.speed === null
      ? METRIC_OPTIONS.filter((option) => option.value !== "speed")
      : METRIC_OPTIONS;
  const columns = [
    { key: "name" as const, label: gt`Model`, bestAscending: true },
    ...metricOptions.map((option) => ({
      key: option.value,
      label: option.label,
      bestAscending: option.value === "cost",
    })),
  ];
  const m = useMessages();

  const toggle = (id: string) => {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-foreground">
          <T>Breakdown</T>
        </h2>
        <div className="w-56 max-w-full">
          <Input
            type="search"
            size="sm"
            value={search.term}
            onChange={(event) => search.setTerm(event.target.value)}
            placeholder={gt`Search all models`}
            aria-label={gt`Search all models`}
            spellCheck={false}
          />
        </div>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs text-muted-foreground">
            <th className="py-2 pr-3 pl-2 text-left font-normal">#</th>
            {columns.map((column) => {
              const active = sort.key === column.key;
              const SortIcon = sort.ascending ? ChevronUpIcon : ChevronDownIcon;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={active ? (sort.ascending ? "ascending" : "descending") : "none"}
                  className={cn(
                    "py-2 font-normal",
                    column.key === "name" ? "w-full text-left" : "pl-3 last:pr-2 sm:pl-6",
                    column.key !== "name" && metricColumnClass(column.key),
                  )}
                >
                  <InlineButton
                    tone="muted"
                    onClick={() =>
                      setSort({
                        key: column.key,
                        ascending: active ? !sort.ascending : column.bestAscending,
                      })
                    }
                  >
                    {typeof column.label === "string" ? column.label : m(column.label)}
                    {active ? <SortIcon className="size-3" aria-hidden /> : null}
                  </InlineButton>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {search.rows.map((model, index) => {
            const expandable = model.efforts.length > 1;
            const isOpen = expandable && open.has(model.id);
            const selectedHere = selected?.modelId === model.id;
            const firstEffort = model.efforts[0]!.effort;
            const favoriteOffer =
              resolveOffer(model, firstEffort)?.offer ?? model.offers[0] ?? null;
            const isFavorite =
              favoriteOffer !== null &&
              favoriteKeys.has(providerModelKey(favoriteOffer.instanceId, favoriteOffer.slug));
            return (
              <ModelGroup
                key={model.id}
                index={index}
                model={model}
                expandable={expandable}
                isOpen={isOpen}
                selectedHere={selectedHere}
                selectedEffort={selectedHere ? selected.effort : null}
                scales={scales}
                metricOptions={metricOptions}
                providerIcon={providerIcon(model, firstEffort)}
                disabledReason={disabledReason}
                isFavorite={isFavorite}
                onToggleFavorite={
                  favoriteOffer
                    ? () => {
                        void toggleFavorite(favoriteOffer.instanceId, favoriteOffer.slug);
                      }
                    : null
                }
                onPick={onPick}
                onToggle={() => toggle(model.id)}
              />
            );
          })}
        </tbody>
      </table>
      <ModelTableFooter search={search} />
    </section>
  );
}

function ModelGroup({
  index,
  model,
  expandable,
  isOpen,
  selectedHere,
  selectedEffort,
  scales,
  metricOptions,
  providerIcon,
  disabledReason,
  isFavorite,
  onToggleFavorite,
  onPick,
  onToggle,
}: {
  readonly index: number;
  readonly model: ComparedModel;
  readonly expandable: boolean;
  readonly isOpen: boolean;
  readonly selectedHere: boolean;
  readonly selectedEffort: string | null;
  readonly scales: RatingScales;
  readonly metricOptions: ReadonlyArray<(typeof METRIC_OPTIONS)[number]>;
  readonly providerIcon: ReactNode;
  readonly disabledReason: (model: ComparedModel, effort: string) => string | null;
  readonly isFavorite: boolean;
  readonly onToggleFavorite: (() => void) | null;
  readonly onPick: ((model: ComparedModel, effort: string) => void) | null;
  readonly onToggle: () => void;
}) {
  const gt = useGT();
  const m = useMessages();
  const onlyEffort = expandable ? null : model.efforts[0]!;
  const onlyReason = onlyEffort ? disabledReason(model, onlyEffort.effort) : null;
  const onlySelected = onlyEffort !== null && selectedEffort === onlyEffort.effort;
  return (
    <>
      <tr
        data-model-row={model.id}
        aria-current={selectedHere || undefined}
        className={cn(
          "group border-b border-border/50 whitespace-nowrap text-muted-foreground",
          selectedHere && "bg-muted/50",
          expandable && "cursor-pointer hover:bg-muted/50",
          onlyEffort &&
            onPick &&
            !onlyReason &&
            !onlySelected &&
            "cursor-pointer hover:bg-muted/50",
        )}
        onClick={
          expandable
            ? onToggle
            : onPick && onlyEffort && !onlyReason && !onlySelected
              ? () => onPick(model, onlyEffort.effort)
              : undefined
        }
      >
        <td className="py-2.5 pr-3 pl-2 text-left text-xs">{index + 1}</td>
        <td className="max-w-0 py-2.5 text-left">
          <span className="flex items-center gap-2">
            {providerIcon}
            {onlyEffort && onlyReason ? (
              <SharedTooltipTrigger
                label={onlyReason}
                render={<span className="min-w-0 opacity-50" />}
              >
                <span className="font-medium text-foreground">{model.label}</span>
              </SharedTooltipTrigger>
            ) : (
              <span className="min-w-0 truncate font-medium text-foreground">{model.label}</span>
            )}
            {onlySelected ? (
              <CheckIcon className="size-3.5 shrink-0 text-foreground" aria-label={gt`Selected`} />
            ) : null}
            {expandable ? (
              <button
                type="button"
                aria-expanded={isOpen}
                aria-label={isOpen ? gt`Hide efforts` : gt`Show efforts`}
                className="text-muted-foreground"
                onClick={(event) => {
                  event.stopPropagation();
                  onToggle();
                }}
              >
                <ChevronRightIcon
                  className={cn("size-3.5 transition-transform", isOpen && "rotate-90")}
                  aria-hidden
                />
              </button>
            ) : null}
            {onToggleFavorite ? (
              <SharedTooltipTrigger
                render={
                  <Button
                    size="icon-xs"
                    variant="ghost-muted"
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleFavorite();
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "Escape") event.stopPropagation();
                    }}
                    aria-label={isFavorite ? gt`Remove from favorites` : gt`Add to favorites`}
                  >
                    <StarIcon
                      className={cn(
                        "size-3.5 sm:size-3",
                        isFavorite && "fill-current text-warning",
                        !isFavorite &&
                          "opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 pointer-coarse:opacity-100",
                      )}
                    />
                  </Button>
                }
                label={isFavorite ? gt`Remove from favorites` : gt`Add to favorites`}
                align="center"
              />
            ) : null}
          </span>
        </td>
        {metricOptions.map(({ value: column }) => (
          <td
            key={column}
            className={cn("py-2.5 pl-3 last:pr-2 sm:pl-6", metricColumnClass(column))}
            onClick={(event) => event.stopPropagation()}
          >
            {expandable ? (
              <ModelRatingRange kind={column} efforts={model.efforts} scales={scales} />
            ) : (
              <ModelRating kind={column} figures={onlyEffort!} scales={scales} />
            )}
          </td>
        ))}
      </tr>
      {isOpen
        ? model.efforts.map((figures) => {
            const isSelected = selectedEffort === figures.effort;
            const reason = disabledReason(model, figures.effort);
            const pick =
              onPick && !isSelected && !reason ? () => onPick(model, figures.effort) : null;
            const effortName = effortLabel(figures.effort);
            return (
              <tr
                key={`${model.id}:${figures.effort}`}
                data-model-row={`${model.id}:${figures.effort}`}
                aria-current={isSelected || undefined}
                className={cn(
                  "border-b border-border/50 whitespace-nowrap text-muted-foreground",
                  isSelected && "bg-muted/50",
                  pick && "cursor-pointer hover:bg-muted/50",
                  reason && "opacity-50",
                )}
                onClick={pick ?? undefined}
              >
                <td className="py-2 pr-3 pl-2" />
                <td className="max-w-0 py-2 pl-6 text-left">
                  <span className="flex items-center gap-2">
                    {reason ? (
                      <SharedTooltipTrigger label={reason} render={<span className="min-w-0" />}>
                        <EffortLabel
                          effort={figures.effort}
                          name={effortName ? m(effortName) : figures.effort}
                        />
                      </SharedTooltipTrigger>
                    ) : (
                      <EffortLabel
                        effort={figures.effort}
                        name={effortName ? m(effortName) : figures.effort}
                      />
                    )}
                    {isSelected ? (
                      <CheckIcon
                        className="size-3.5 shrink-0 text-foreground"
                        aria-label={gt`Selected`}
                      />
                    ) : null}
                  </span>
                </td>
                {metricOptions.map(({ value: column }) => (
                  <td
                    key={column}
                    className={cn("py-2 pl-3 last:pr-2 sm:pl-6", metricColumnClass(column))}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ModelRating kind={column} figures={figures} scales={scales} />
                  </td>
                ))}
              </tr>
            );
          })
        : null}
    </>
  );
}

function EffortLabel({ effort, name }: { readonly effort: string; readonly name: string }) {
  return (
    <span className={cn("min-w-0 truncate", EFFORT_TONES[effort] ?? "text-muted-foreground")}>
      {name}
    </span>
  );
}
