import type { ComposerContextChanges } from "@t3tools/client-runtime/composer-context-changes";
import { T, useGT } from "gt-react";
import type { ReactNode } from "react";

import { observeResize } from "~/lib/observeResize";
import { ComposerSurface } from "./ComposerSurface";
import { useDiffTotalFormat } from "./DiffStatLabel";

const EDGE_FADE_PX = 24;

// A mask on the row would cut every chip's blur off from the page behind, so each chip is
// masked by itself, along the row's edges.
function fadeChipsAtEdges(row: HTMLDivElement | null) {
  if (!row) return;
  const update = () => {
    const view = row.getBoundingClientRect();
    const left = Math.min(EDGE_FADE_PX, row.scrollLeft);
    const hidden = row.scrollWidth - row.clientWidth - row.scrollLeft;
    const right = Math.min(EDGE_FADE_PX, hidden < 1 ? 0 : hidden);
    for (const chip of row.querySelectorAll("button")) {
      const box = chip.getBoundingClientRect();
      const start = view.left - box.left;
      const end = view.right - box.left;
      // A mask also cuts the chip's shadow, so chips clear of the edges have none.
      chip.style.maskImage =
        start + left > 0 || end - right < box.width
          ? `linear-gradient(to right, transparent ${start}px, black ${start + left}px, black ${end - right}px, transparent ${end}px)`
          : "";
    }
  };
  const stopResize = observeResize(row, update);
  const changed = new MutationObserver(update);
  changed.observe(row, { childList: true, subtree: true, characterData: true });
  row.addEventListener("scroll", update, { passive: true });
  update();
  return () => {
    stopResize();
    changed.disconnect();
    row.removeEventListener("scroll", update);
  };
}

export function ComposerContextRow(props: { readonly children: ReactNode }) {
  return (
    <div
      ref={fadeChipsAtEdges}
      data-composer-context-row=""
      className="pointer-events-auto -mt-1 mb-1 flex w-full items-center gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] empty:hidden"
    >
      {props.children}
    </div>
  );
}

export function ComposerContextChangesChip(props: {
  readonly changes: ComposerContextChanges;
  readonly onOpen: () => void;
}) {
  const gt = useGT();
  const formatDiffTotal = useDiffTotalFormat();
  const { insertions, deletions } = props.changes;
  return (
    <ComposerSurface.Chip
      aria-label={gt`Open Changes, ${{ additions: insertions }} additions, ${{ deletions }} deletions`}
      onClick={props.onOpen}
    >
      <T>Changes</T>
      <span role="group" aria-hidden="true" className="inline-flex items-center gap-1 tabular-nums">
        <span className="text-diff-addition-foreground">+{formatDiffTotal(insertions)}</span>
        <span className="text-diff-deletion-foreground">-{formatDiffTotal(deletions)}</span>
      </span>
    </ComposerSurface.Chip>
  );
}

export function ComposerContextProcessesChip(props: {
  readonly count: number;
  readonly onOpen: () => void;
}) {
  const gt = useGT();
  return (
    <ComposerSurface.Chip onClick={props.onOpen}>
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-success" />
      <span className="tabular-nums">{gt`${{ count: props.count }} running`}</span>
    </ComposerSurface.Chip>
  );
}
