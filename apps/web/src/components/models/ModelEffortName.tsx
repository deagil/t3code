import { useMessages } from "gt-react";

import { cn } from "~/lib/utils";
import { EFFORT_TONES, effortLabel } from "./modelPresentation";

export function ModelEffortName({
  label,
  effort,
}: {
  readonly label: string;
  readonly effort: string;
}) {
  const m = useMessages();
  const effortName = effortLabel(effort);
  return (
    <span className="min-w-0 truncate">
      <span className="font-medium text-foreground">{label}</span>
      {effortName ? (
        <span className={cn("ms-1.5", EFFORT_TONES[effort] ?? "text-muted-foreground")}>
          {m(effortName)}
        </span>
      ) : null}
    </span>
  );
}
