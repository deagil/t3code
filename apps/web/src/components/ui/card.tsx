import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "~/lib/utils";

/** Full-width hairlines between stacked rows, matching SettingsGroup. */
export const CARD_ROW_DIVIDERS =
  "*:not-first:border-t *:not-first:border-border/50 [&>[data-slot=card-row]]:rounded-none";

/**
 * Inset hairlines that stop short of the card edge, matching Welcome and the
 * preview empty state.
 */
export const CARD_ROW_DIVIDERS_INSET =
  "[&>*:not(:first-child)]:relative [&>*:not(:first-child)]:before:pointer-events-none [&>*:not(:first-child)]:before:absolute [&>*:not(:first-child)]:before:inset-x-3 [&>*:not(:first-child)]:before:top-0 [&>*:not(:first-child)]:before:h-px [&>*:not(:first-child)]:before:bg-border/50 [&>*:not(:first-child)]:before:content-[''] sm:[&>*:not(:first-child)]:before:inset-x-4";

const cardVariants = cva("relative overflow-hidden text-foreground", {
  defaultVariants: {
    divided: "none",
    variant: "bordered",
  },
  variants: {
    divided: {
      full: CARD_ROW_DIVIDERS,
      inset: CARD_ROW_DIVIDERS_INSET,
      none: "",
    },
    variant: {
      bordered: "rounded-xl border border-border/60 bg-card/40 shadow-xs/5",
      borderless: "rounded-xl bg-card",
    },
  },
});

function CardSection({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn("flex shrink-0 flex-col gap-2", className)}
      data-slot="card-section"
      {...props}
    />
  );
}

function CardHeader({
  action,
  className,
  description,
  title,
  ...props
}: Omit<ComponentProps<"div">, "title"> & {
  action?: ReactNode;
  description?: ReactNode;
  title: ReactNode;
}) {
  return (
    <div
      className={cn("flex min-h-7 flex-col gap-1 px-4", className)}
      data-slot="card-header"
      {...props}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-sm font-medium text-foreground">{title}</h2>
        {action}
      </div>
      {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
    </div>
  );
}

function Card({
  className,
  divided,
  variant,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return (
    <div
      className={cn(cardVariants({ className, divided, variant }))}
      data-divided={divided ?? "none"}
      data-slot="card"
      data-variant={variant ?? "bordered"}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("px-4 py-4", className)} data-slot="card-content" {...props} />;
}

function CardRow({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4", className)}
      data-slot="card-row"
      {...props}
    />
  );
}

export { Card, CardContent, CardHeader, CardRow, CardSection, cardVariants };
