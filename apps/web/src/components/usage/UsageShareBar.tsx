import { formatPercent } from "@t3tools/shared/usageFormat";
import { useLocale, useMessages, type Msg } from "gt-react";
import type { ReactNode } from "react";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

export interface ShareSegment {
  readonly label: string | Msg;
  readonly value: number;
  readonly color: string;
}

export function UsageShareBar({
  label,
  segments,
  format,
  aside,
  variant = "default",
  hideHeading = false,
}: {
  readonly label: string;
  readonly segments: readonly ShareSegment[];
  readonly format: (value: number) => string;
  readonly aside?: ReactNode;
  readonly variant?: "default" | "mixed";
  readonly hideHeading?: boolean;
}) {
  const m = useMessages();
  const locale = useLocale();
  const visible = segments.filter((segment) => segment.value > 0);
  const total = visible.reduce((sum, segment) => sum + segment.value, 0);
  if (total <= 0) return null;
  const isMixed = variant === "mixed";

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      {hideHeading ? null : (
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-medium text-foreground">{label}</h3>
          {aside}
        </div>
      )}
      {/* The legend below carries every figure; the bar's tooltips are pointer-only. */}
      <div
        aria-hidden
        className={
          isMixed ? "flex h-7 w-full overflow-hidden rounded-md bg-input/90" : "flex h-2 gap-0.5"
        }
      >
        {visible.map((segment) => {
          const share = segment.value / total;
          const pct = formatPercent(share, undefined, locale);
          return (
            <SharedTooltipTrigger
              key={m(segment.label)}
              render={
                <div
                  className={
                    isMixed
                      ? "flex h-full min-w-px items-center justify-end overflow-hidden pr-1.5 text-white"
                      : "h-full min-w-1 rounded-xs first:rounded-l-full last:rounded-r-full"
                  }
                  // Grow by percent share: flex-grow values summing under 1 leave part of the track empty.
                  style={{
                    flex: `${share * 100} 1 0`,
                    backgroundColor: segment.color,
                  }}
                >
                  {isMixed && share >= 0.08 ? (
                    <span className="text-2xs leading-none font-bold tabular-nums">{pct}</span>
                  ) : null}
                </div>
              }
              label={
                <>
                  {m(segment.label)} · {format(segment.value)} · {pct}
                </>
              }
            />
          );
        })}
      </div>
      <ul aria-label={label} className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {visible.map((segment) => (
          <li key={m(segment.label)} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-2 rounded-xs"
              style={{ backgroundColor: segment.color }}
            />
            <span className="text-muted-foreground">{m(segment.label)}</span>{" "}
            <span className="text-foreground tabular-nums">{format(segment.value)}</span>
            <span className="sr-only">
              , {formatPercent(segment.value / total, undefined, locale)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
