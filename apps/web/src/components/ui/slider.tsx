import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

import { cn } from "~/lib/utils";

const sliderRootVariants = cva("flex w-full min-w-0 flex-col gap-1.5 data-disabled:opacity-64", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      default: "",
      sm: "gap-1",
    },
  },
});

const sliderControlVariants = cva(
  "relative flex w-full touch-none items-center select-none data-disabled:cursor-not-allowed",
  {
    defaultVariants: {
      size: "default",
    },
    variants: {
      size: {
        default: "h-5",
        sm: "h-4",
      },
    },
  },
);

const sliderTrackVariants = cva("relative w-full grow rounded-full bg-input/90", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      default: "h-1.5",
      sm: "h-1",
    },
  },
});

const sliderThumbVariants = cva(
  "block shrink-0 rounded-full border-2 border-primary bg-background shadow-sm/5 outline-none transition-[scale,box-shadow] hover:scale-105 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-inset active:scale-95 data-disabled:pointer-events-none aria-invalid:border-destructive forced-colors:border-[Highlight] forced-colors:bg-[Canvas]",
  {
    defaultVariants: {
      size: "default",
    },
    variants: {
      size: {
        default: "size-4",
        sm: "size-3.5",
      },
    },
  },
);

type SliderSize = NonNullable<VariantProps<typeof sliderRootVariants>["size"]>;
type SliderTrack = "default" | "hue";
type SliderVariant = "continuous" | "discrete";

function sliderThumbCount(
  value: number | readonly number[] | undefined,
  defaultValue: number | readonly number[] | undefined,
): number {
  const resolved = value ?? defaultValue;
  return Array.isArray(resolved) ? resolved.length : 1;
}

function sliderNotchValues(min: number, max: number, step: number): number[] {
  if (!(step > 0) || !(max > min)) return [];
  const count = Math.round((max - min) / step);
  if (count < 1 || count > 24) return [];
  return Array.from({ length: count + 1 }, (_, index) => min + index * step);
}

function sliderNotchOffset(value: number, min: number, max: number): string {
  return `${((value - min) / (max - min)) * 100}%`;
}

function Slider({
  "aria-invalid": ariaInvalid,
  "aria-label": ariaLabel,
  className,
  defaultValue,
  label,
  max = 100,
  min = 0,
  notches,
  showValue = false,
  size = "default",
  step,
  thumbProps,
  track = "default",
  value,
  variant = "continuous",
  ...props
}: Omit<SliderPrimitive.Root.Props<number | readonly number[]>, "children"> & {
  label?: ReactNode;
  notches?: boolean;
  showValue?: boolean;
  size?: SliderSize;
  thumbProps?: Omit<SliderPrimitive.Thumb.Props, "index">;
  track?: SliderTrack;
  variant?: SliderVariant;
}) {
  const resolvedStep = step ?? 1;
  const showNotches = notches ?? variant === "discrete";
  const marks = showNotches ? sliderNotchValues(min, max, resolvedStep) : [];
  const thumbCount = sliderThumbCount(value, defaultValue);
  const labelled = label !== undefined;

  return (
    <SliderPrimitive.Root
      className={cn(sliderRootVariants({ size }), className)}
      data-size={size}
      data-slot="slider"
      data-track={track}
      data-variant={variant}
      defaultValue={defaultValue}
      max={max}
      min={min}
      step={resolvedStep}
      thumbAlignment="edge"
      value={value}
      {...props}
    >
      {labelled || showValue ? (
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          {labelled ? (
            <SliderPrimitive.Label className="min-w-0 truncate font-medium text-foreground">
              {label}
            </SliderPrimitive.Label>
          ) : (
            <span />
          )}
          {showValue ? (
            <SliderPrimitive.Value className="tabular-nums text-muted-foreground" />
          ) : null}
        </div>
      ) : null}
      <SliderPrimitive.Control
        className={sliderControlVariants({ size })}
        data-slot="slider-control"
      >
        <SliderPrimitive.Track
          className={cn(
            sliderTrackVariants({ size }),
            track === "hue" && "bg-[linear-gradient(to_right,#f0f,#f00,#ff0,#0f0,#0ff,#00f,#f0f)]",
          )}
          data-slot="slider-track"
        >
          <SliderPrimitive.Indicator
            className={cn("h-full rounded-full bg-primary", track === "hue" && "bg-transparent")}
            data-slot="slider-indicator"
          />
          {marks.map((mark) => (
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-border",
                size === "sm" && "size-0.5",
              )}
              data-slot="slider-notch"
              key={mark}
              style={{ left: sliderNotchOffset(mark, min, max) }}
            />
          ))}
          {Array.from({ length: thumbCount }, (_, index) => (
            <SliderPrimitive.Thumb
              aria-invalid={ariaInvalid}
              aria-label={labelled ? undefined : ariaLabel}
              className={sliderThumbVariants({ size })}
              data-slot="slider-thumb"
              index={index}
              key={index}
              {...thumbProps}
            />
          ))}
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider, sliderRootVariants as sliderVariants };
