import type { ComparedModel } from "@t3tools/client-runtime/model-comparison/catalog";
import type { RatingScales } from "@t3tools/client-runtime/model-comparison/ratings";
import { practicalBand } from "@t3tools/client-runtime/model-comparison/recommendations";
import {
  SCATTER_PADDING,
  layoutScatter,
  placeScatterLabels,
} from "@t3tools/client-runtime/model-comparison/scatter";
import { formatUsd } from "@t3tools/shared/usageFormat";
import { T, useGT, useLocale, Var } from "gt-react";
import { type PointerEvent, useLayoutEffect, useRef, useState } from "react";

import { observeResize } from "~/lib/observeResize";
import { cn } from "~/lib/utils";
import { curvePath, smoothCurve } from "../usage/UsageProviderChart";
import { ModelEffortName } from "./ModelEffortName";
import { ModelRatingRows } from "./ModelRating";

const HEIGHT = 320;
/** Names would cover the points below this width, so a legend lists them instead. */
const MIN_LABELED_WIDTH = 460;
/** How near the pointer must be to a point to read or pick it. */
const REACH = 40;
const TOOLTIP_WIDTH = 224;
const TOOLTIP_HEIGHT = 168;

interface Hover {
  readonly modelId: string;
  readonly effort: string;
  readonly x: number;
  readonly y: number;
}

/** Score against price per task, drawn like the Usage chart. Only the data moves a point. */
export function ModelValueChart({
  models,
  frame,
  colors,
  scales,
  selected,
  onPick,
}: {
  readonly models: ReadonlyArray<ComparedModel>;
  readonly frame: ReadonlyArray<ComparedModel>;
  readonly colors: ReadonlyMap<string, string>;
  readonly scales: RatingScales;
  readonly selected: { readonly modelId: string; readonly effort: string | null } | null;
  readonly onPick: ((model: ComparedModel, effort: string) => void) | null;
}) {
  const gt = useGT();
  const locale = useLocale();
  const plotRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<Hover | null>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the plot is laid out in real pixels, so it needs its measured width
  useLayoutEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;
    const measureWidth = () => setWidth(plot.clientWidth);
    measureWidth();
    return observeResize(plot, measureWidth);
  }, []);

  const layout =
    width > 0
      ? layoutScatter({
          models,
          frame,
          width,
          height: HEIGHT,
          band: practicalBand(scales.bestIntelligence),
        })
      : null;
  const isLabeled = width >= MIN_LABELED_WIDTH;
  const points = (layout?.series ?? []).flatMap(({ model, points: placed }) =>
    placed.map((point) => ({ ...point, model })),
  );
  const hoveredSeries = layout?.series.find(({ model }) => model.id === hover?.modelId);
  const hoveredPoint = hoveredSeries?.points.find(({ effort }) => effort === hover?.effort);
  const ringed = points.find(
    ({ model, effort }) => model.id === selected?.modelId && effort === selected.effort,
  );
  const right = width - SCATTER_PADDING.right;
  const bottom = HEIGHT - SCATTER_PADDING.bottom;

  const nearest = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const point = points
      .map((candidate) => ({
        candidate,
        distance: Math.hypot(candidate.x - x, candidate.y - y),
      }))
      .filter(({ distance }) => distance <= REACH)
      .toSorted((left, next) => left.distance - next.distance)[0]?.candidate;
    return point ? { modelId: point.model.id, effort: point.effort, x, y } : null;
  };

  return (
    <div className="flex flex-col gap-1">
      <div
        ref={plotRef}
        className={cn("relative w-full", hover && onPick && "cursor-pointer")}
        style={{ height: HEIGHT }}
        onPointerMove={(event) => setHover(nearest(event))}
        onPointerLeave={() => setHover(null)}
        onPointerUp={(event) => {
          const next = event.button === 0 ? nearest(event) : null;
          if (!next) return;
          const model = points.find(
            ({ model, effort }) => model.id === next.modelId && effort === next.effort,
          )?.model;
          if (model) onPick?.(model, next.effort);
        }}
      >
        {layout ? (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={gt`Benchmark score against cost per task. The table below lists the same figures.`}
            className="block"
          >
            {layout.scoreTicks.map(({ score, y }) => (
              <g key={score}>
                <line
                  x1={SCATTER_PADDING.left}
                  x2={right}
                  y1={y}
                  y2={y}
                  className="stroke-border"
                />
                <text
                  x={SCATTER_PADDING.left - 8}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-muted-foreground text-3xs tabular-nums"
                >
                  {score}
                </text>
              </g>
            ))}
            {layout.costTicks.map(({ cost, x }) => (
              <text
                key={cost}
                x={x}
                y={bottom + 16}
                textAnchor="middle"
                className="fill-muted-foreground text-3xs tabular-nums"
              >
                {formatUsd(cost, locale)}
              </text>
            ))}
            <text
              x={(SCATTER_PADDING.left + right) / 2}
              y={HEIGHT - 8}
              textAnchor="middle"
              className="fill-muted-foreground text-3xs"
            >
              {gt`Cost per task (log scale), cheaper to the right`}
            </text>
            {layout.series.map(({ model, points: placed }) => (
              <g
                key={model.id}
                className={cn(
                  "transition-opacity",
                  hover && hover.modelId !== model.id && "opacity-30",
                )}
              >
                <path
                  d={curvePath(smoothCurve(placed))}
                  fill="none"
                  stroke={colors.get(model.id)}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
                {placed.map((point) => (
                  <circle
                    key={point.effort}
                    data-model-point={`${model.id}:${point.effort}`}
                    cx={point.x}
                    cy={point.y}
                    r={3.5}
                    fill={colors.get(model.id)}
                  />
                ))}
              </g>
            ))}
            {ringed ? (
              <circle
                cx={ringed.x}
                cy={ringed.y}
                r={5.5}
                fill={colors.get(ringed.model.id)}
                strokeWidth={2.5}
                className="pointer-events-none stroke-foreground"
              />
            ) : null}
            {isLabeled
              ? placeScatterLabels(layout, width).map(({ model, x, y, anchor }) => (
                  <text
                    key={model.id}
                    x={x}
                    y={y}
                    textAnchor={anchor}
                    strokeWidth={4}
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    className="pointer-events-none fill-muted-foreground stroke-background text-3xs"
                  >
                    {model.label}
                  </text>
                ))
              : null}
          </svg>
        ) : width > 0 ? (
          <p className="flex h-full items-center text-sm text-muted-foreground">
            <T>The chart is unavailable until a model has both a score and a price.</T>
          </p>
        ) : null}
        {hover && hoveredSeries && hoveredPoint ? (
          <div
            className="surface-glass pointer-events-none absolute z-10 flex flex-col gap-1.5 rounded-xl border border-border/50 px-2.5 py-2 text-xs shadow-lg"
            style={tooltipPosition(hover, width)}
          >
            <ModelEffortName label={hoveredSeries.model.label} effort={hoveredPoint.effort} />
            <span className="text-muted-foreground tabular-nums">
              <T>
                <Var>{formatUsd(hoveredPoint.cost, locale)}</Var> per task, score{" "}
                <Var>{hoveredPoint.intelligence.toFixed(1)}</Var>
              </T>
            </span>
            <ModelRatingRows
              figures={hoveredSeries.model.efforts.find(
                ({ effort }) => effort === hoveredPoint.effort,
              )!}
              scales={scales}
            />
            {hoveredPoint.isBestBuy ? (
              <span className="text-muted-foreground">
                <T>Nothing here is both cheaper and better.</T>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
      {layout && !isLabeled ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {layout.series.map(({ model }) => (
            <li key={model.id} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2 rounded-xs"
                style={{ backgroundColor: colors.get(model.id) }}
              />
              {model.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Up and to the right of the pointer, so the line under it stays visible, unless that is cut off. */
function tooltipPosition({ x, y }: Hover, width: number) {
  const gap = 10;
  return {
    width: TOOLTIP_WIDTH,
    left: x + gap + TOOLTIP_WIDTH > width ? Math.max(0, x - gap - TOOLTIP_WIDTH) : x + gap,
    ...(y - gap - TOOLTIP_HEIGHT < 0
      ? { top: y + gap }
      : { top: y - gap, transform: "translateY(-100%)" }),
  };
}
