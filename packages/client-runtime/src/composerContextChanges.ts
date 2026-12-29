import type { VcsStatusResult } from "@t3tools/contracts/git";

export interface ComposerContextChanges {
  readonly insertions: number;
  readonly deletions: number;
}

/**
 * Totals for the composer Changes pill. `null` hides the pill: a clean checkout, a folder that is
 * not a repository, or status that has not arrived yet.
 *
 * Branch totals win when they have lines, matching the Changes panel. A `{0,0}` branch total is
 * treated as absent so a dirty working tree still shows.
 */
export function composerContextChanges(
  status:
    | Pick<VcsStatusResult, "isRepo" | "hasWorkingTreeChanges" | "workingTree" | "branchChanges">
    | null
    | undefined,
): ComposerContextChanges | null {
  if (status == null || !status.isRepo) return null;
  const branch = status.branchChanges;
  if (branch && (branch.insertions > 0 || branch.deletions > 0)) {
    return { insertions: branch.insertions, deletions: branch.deletions };
  }
  const tree = status.workingTree;
  const fileCount = tree.fileCount ?? tree.files.length;
  if (tree.insertions > 0 || tree.deletions > 0 || status.hasWorkingTreeChanges || fileCount > 0) {
    return { insertions: tree.insertions, deletions: tree.deletions };
  }
  return null;
}

export function shouldShowComposerContextRow(input: {
  readonly isNewThread: boolean;
  readonly isWorking: boolean;
}): boolean {
  return !input.isNewThread && !input.isWorking;
}
