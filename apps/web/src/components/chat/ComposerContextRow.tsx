import type { ComposerContextChanges } from "@t3tools/client-runtime/composer-context-changes";
import { T, useGT } from "gt-react";
import type { ReactNode } from "react";

import { ComposerSurface } from "./ComposerSurface";
import { useDiffTotalFormat } from "./DiffStatLabel";

export function ComposerContextRow(props: { readonly children: ReactNode }) {
  return (
    <div
      data-composer-context-row=""
      className="pointer-events-auto mb-2 flex w-full items-center gap-1.5 overflow-x-auto [scrollbar-width:none]"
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
