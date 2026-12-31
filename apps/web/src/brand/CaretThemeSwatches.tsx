import { CARET_SWATCH_ACCENTS } from "@t3tools/shared/caretThemePalettes";
import { useGT } from "gt-react";

import { cn } from "../lib/utils";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";

export function CaretThemeSwatches({
  theme,
  onPickMono,
  onPickSwatch,
}: {
  theme: string;
  onPickMono: () => void;
  onPickSwatch: (themeId: string) => void;
}) {
  const gt = useGT();
  const selected =
    theme === "" || theme === "system" || theme === "light" || theme === "dark" ? "mono" : theme;

  return (
    <div className="px-3 sm:px-4">
      <p className="mb-2 text-sm text-muted-foreground">{gt`Colour`}</p>
      <div aria-label={gt`Colour theme`} className="flex flex-wrap gap-2" role="group">
        {CARET_SWATCH_ACCENTS.map((swatch) => {
          const isActive = selected === swatch.id;
          const pick = () => {
            if (swatch.id === "mono") onPickMono();
            else onPickSwatch(swatch.id);
          };
          return (
            <SharedTooltipTrigger
              key={swatch.id}
              label={swatch.label}
              render={
                <button
                  aria-label={swatch.label}
                  aria-pressed={isActive}
                  className={cn(
                    "size-8 rounded-full border outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    isActive
                      ? "border-foreground ring-2 ring-inset ring-ring"
                      : "border-border hover:border-foreground/40",
                  )}
                  onClick={pick}
                  style={{ backgroundColor: swatch.accent }}
                  type="button"
                />
              }
            />
          );
        })}
      </div>
    </div>
  );
}
