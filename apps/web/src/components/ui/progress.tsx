import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

const progressVariants = cva("relative w-full overflow-hidden rounded-full bg-input/90", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      default: "h-1.5",
      lg: "h-2",
      sm: "h-1",
    },
  },
});

const progressIndicatorVariants = cva("h-full rounded-full transition-[width] duration-200", {
  defaultVariants: {
    tone: "normal",
  },
  variants: {
    tone: {
      danger: "bg-destructive",
      normal: "bg-foreground/75",
      warning: "bg-warning",
    },
  },
});

type ProgressTone = NonNullable<VariantProps<typeof progressIndicatorVariants>["tone"]>;
type ProgressSize = NonNullable<VariantProps<typeof progressVariants>["size"]>;

function Progress({
  className,
  indicatorClassName,
  label,
  size = "default",
  tone = "normal",
  value,
  ...props
}: Omit<ProgressPrimitive.Root.Props, "children"> & {
  indicatorClassName?: string;
  label?: ReactNode;
  size?: ProgressSize;
  tone?: ProgressTone;
}) {
  const indeterminate = value === null;
  return (
    <ProgressPrimitive.Root
      className={cn("grid w-full gap-1", label !== undefined && "gap-1.5")}
      data-size={size}
      data-slot="progress"
      data-tone={tone}
      value={value}
      {...props}
    >
      {label !== undefined ? (
        <ProgressPrimitive.Label className="truncate text-xs text-muted-foreground">
          {label}
        </ProgressPrimitive.Label>
      ) : null}
      <ProgressPrimitive.Track
        className={cn(progressVariants({ size }), className)}
        data-slot="progress-track"
      >
        <ProgressPrimitive.Indicator
          className={cn(
            progressIndicatorVariants({ tone }),
            indeterminate && "w-1/3 motion-safe:animate-pulse",
            indicatorClassName,
          )}
          data-slot="progress-indicator"
        />
      </ProgressPrimitive.Track>
    </ProgressPrimitive.Root>
  );
}

export { Progress, progressIndicatorVariants, progressVariants };
