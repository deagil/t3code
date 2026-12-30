import { buildActivityGrid, type ActivityDay } from "@t3tools/client-runtime/godu-usage-activity";
import { T, useGT, useLocale, Var } from "gt-react";

import { cn } from "../../lib/utils";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { Skeleton } from "../ui/skeleton";

const LEVEL_CLASSES = [
  "bg-foreground/[0.06] dark:bg-foreground/[0.08]",
  "bg-emerald-500/25 dark:bg-emerald-400/25",
  "bg-emerald-500/45 dark:bg-emerald-400/45",
  "bg-emerald-500/70 dark:bg-emerald-400/70",
  "bg-emerald-500 dark:bg-emerald-400",
] as const;

function levelClass(level: number): string {
  return LEVEL_CLASSES[Math.max(0, Math.min(4, level))] ?? LEVEL_CLASSES[0];
}

function utcDayMs(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  return Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function UsageActivityCard({
  todayKey,
  daily,
  loading,
  formatValue,
}: {
  readonly todayKey: string;
  readonly daily: readonly { readonly day: string; readonly value: number }[];
  readonly loading: boolean;
  readonly formatValue: (value: number) => string;
}) {
  const gt = useGT();
  const locale = useLocale();
  const grid = buildActivityGrid(todayKey, daily);
  const sinceDate = new Intl.DateTimeFormat(locale, {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDayMs(grid.startedAtDay));

  return (
    <section className="flex shrink-0 flex-col gap-2">
      <h2 className="px-4 text-xs font-medium text-muted-foreground">
        <T>Activity</T>
      </h2>
      <div className="grid gap-6 rounded-xl bg-card px-5 py-4 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:items-end">
        <div className="flex flex-col gap-1">
          <div className="text-sm text-muted-foreground">
            <T>
              Since <Var>{sinceDate}</Var>
            </T>
          </div>
          <div className="text-3xl font-medium tracking-tight text-balance tabular-nums">
            {loading ? (
              <Skeleton className="inline-block h-7 w-10 align-baseline" />
            ) : (
              grid.activeDayCount
            )}{" "}
            <span className="text-lg font-medium text-muted-foreground">
              {grid.activeDayCount === 1 ? <T>active day</T> : <T>active days</T>}
            </span>
          </div>
        </div>

        <ActivityGrid
          days={grid.days}
          activeDayCount={grid.activeDayCount}
          formatValue={formatValue}
          gt={gt}
          locale={locale}
        />
      </div>
    </section>
  );
}

function ActivityGrid({
  days,
  activeDayCount,
  formatValue,
  gt,
  locale,
}: {
  readonly days: readonly ActivityDay[];
  readonly activeDayCount: number;
  readonly formatValue: (value: number) => string;
  readonly gt: ReturnType<typeof useGT>;
  readonly locale: string;
}) {
  const weeks = days.length / 7;
  const monthFormat = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const dayFormat = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <div
        className="grid gap-0.5"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: weeks }, (_, week) => {
          const date = days[week * 7]?.date ?? "";
          const previous = week === 0 ? null : (days[(week - 1) * 7]?.date ?? "");
          const label =
            date && (!previous || previous.slice(0, 7) !== date.slice(0, 7))
              ? monthFormat.format(utcDayMs(date))
              : "";
          return (
            <span key={date || week} className="truncate text-3xs leading-4 text-muted-foreground">
              {label}
            </span>
          );
        })}
      </div>
      <div
        aria-label={gt`${{ activeDayCount }} days you used an agent in the last 16 weeks`}
        className="grid grid-flow-col grid-rows-7 gap-0.5"
        role="img"
        style={{ gridAutoColumns: "minmax(0, 1fr)" }}
      >
        {days.map((cell) => {
          if (cell.future) {
            return (
              <span key={cell.date} className="aspect-square w-full rounded-xs bg-transparent" />
            );
          }
          const formattedDate = dayFormat.format(utcDayMs(cell.date));
          const tooltipLabel =
            cell.value > 0
              ? `${formattedDate} · ${formatValue(cell.value)}`
              : `${formattedDate} · ${gt`No activity`}`;
          return (
            <SharedTooltipTrigger
              key={cell.date}
              render={
                <span className={cn("aspect-square w-full rounded-xs", levelClass(cell.level))} />
              }
              label={tooltipLabel}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-end gap-1 text-3xs text-muted-foreground">
        <T>Less</T>
        {[0, 1, 2, 3, 4].map((level) => (
          <span key={level} aria-hidden className={cn("size-2.5 rounded-xs", levelClass(level))} />
        ))}
        <T>More</T>
      </div>
    </div>
  );
}
