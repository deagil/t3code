import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "~/lib/utils";
import { Badge, badgeVariants } from "./badge";
import { Toggle } from "./toggle";

const chipVariants = cva("rounded-full", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      default: "h-6.5 min-w-6.5 px-2 text-xs sm:h-6 sm:text-xs",
      sm: "h-5.5 min-w-5.5 px-1.5 text-xs sm:h-5 sm:text-[.625rem]",
    },
  },
});

type ChipSize = NonNullable<VariantProps<typeof chipVariants>["size"]>;
type ChipVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

function Chip({
  className,
  size = "default",
  variant = "outline",
  ...props
}: Omit<React.ComponentProps<typeof Badge>, "size"> & {
  size?: ChipSize;
  variant?: ChipVariant;
}) {
  return (
    <Badge
      className={cn(chipVariants({ size }), className)}
      data-slot="chip"
      size={size === "sm" ? "sm" : "default"}
      variant={variant}
      {...props}
    />
  );
}

function ChipButton({
  className,
  disabled,
  size = "default",
  variant = "outline",
  ...props
}: Omit<React.ComponentProps<"button">, "size"> & {
  size?: ChipSize;
  variant?: ChipVariant;
}) {
  return (
    <Badge
      className={cn(
        chipVariants({ size }),
        "tabular-nums aria-invalid:border-destructive/36 aria-invalid:text-destructive-foreground",
        className,
      )}
      data-slot="chip-button"
      render={<button disabled={disabled} type="button" />}
      size={size === "sm" ? "sm" : "default"}
      variant={variant}
      {...props}
    />
  );
}

function ChipToggle({
  className,
  size = "default",
  ...props
}: Omit<React.ComponentProps<typeof Toggle>, "size" | "variant"> & {
  size?: ChipSize;
}) {
  return (
    <Toggle
      className={cn(
        chipVariants({ size }),
        "h-6.5 min-w-6.5 gap-1 px-1.5 font-normal sm:h-6",
        size === "sm" && "h-5.5 min-w-5.5 sm:h-5",
        "border-border text-muted-foreground data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground",
        className,
      )}
      data-slot="chip-toggle"
      size={size === "sm" ? "xs" : "sm"}
      variant="pill"
      {...props}
    />
  );
}

export { Chip, ChipButton, ChipToggle, chipVariants };
