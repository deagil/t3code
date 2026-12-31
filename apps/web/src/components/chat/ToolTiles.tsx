import {
  BrainIcon,
  MessageSquareTextIcon,
  PencilIcon,
  SearchIcon,
  SquareTerminalIcon,
  WrenchIcon,
} from "lucide-react";

import type { ComponentType } from "react";

import { cn } from "~/lib/utils";
import { BrowserAppIcon } from "./TimelineToolActivityIcon";
import type { ToolKind } from "./toolBatches";

const TILES: Record<ToolKind, { Icon: ComponentType<{ className: string }>; tint: string }> = {
  message: {
    Icon: MessageSquareTextIcon,
    tint: "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-400",
  },
  think: {
    Icon: BrainIcon,
    tint: "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-400",
  },
  explore: {
    Icon: SearchIcon,
    tint: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
  },
  edit: {
    Icon: PencilIcon,
    tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400",
  },
  command: {
    Icon: SquareTerminalIcon,
    tint: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400",
  },
  browser: {
    Icon: BrowserAppIcon,
    tint: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",
  },
  other: {
    Icon: WrenchIcon,
    tint: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-400",
  },
};

/**
 * One tilted tile per kind of step, later ones on top. The kind in use lifts without changing
 * layer. A live row also slides each new tile in from the right.
 */
export function ToolTiles({
  kinds,
  lifted,
  live = false,
}: {
  kinds: ReadonlyArray<ToolKind>;
  lifted?: ToolKind | null;
  live?: boolean;
}) {
  return (
    <span aria-hidden className="flex shrink-0 -space-x-1" data-tool-tiles={kinds.join(" ")}>
      {kinds.map((kind, index) => {
        const { Icon, tint } = TILES[kind];
        const lift = kinds.length > 1 && kind === lifted;
        return (
          <span
            key={kind}
            data-lifted={lift || undefined}
            className={cn(
              "inline-flex size-5 items-center justify-center rounded-sm",
              tint,
              kinds.length > 1 && (index % 2 === 0 ? "rotate-6" : "-rotate-6"),
              live &&
                "transition-[translate,opacity] duration-300 motion-reduce:transition-none starting:translate-x-3 starting:opacity-0 data-lifted:-translate-y-1",
            )}
          >
            <Icon className="size-3.5" />
          </span>
        );
      })}
    </span>
  );
}
