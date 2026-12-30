import type { VcsStatusResult } from "@t3tools/contracts/git";

export interface ComposerContextChanges {
  readonly insertions: number;
  readonly deletions: number;
}

/**
 * Totals of the uncommitted work for the composer Changes pill. `null` hides the pill: a clean
 * checkout, a folder that is not a repository, or status that has not arrived yet.
 */
export function composerContextChanges(
  status:
    | Pick<VcsStatusResult, "isRepo" | "hasWorkingTreeChanges" | "workingTree">
    | null
    | undefined,
): ComposerContextChanges | null {
  if (status == null || !status.isRepo) return null;
  const tree = status.workingTree;
  const fileCount = tree.fileCount ?? tree.files.length;
  if (tree.insertions > 0 || tree.deletions > 0 || status.hasWorkingTreeChanges || fileCount > 0) {
    return { insertions: tree.insertions, deletions: tree.deletions };
  }
  return null;
}

/** What the next-step chip offers: the action to run, and the unpushed commits it would push. */
export interface ComposerNextStep {
  readonly action: "commit" | "commit_push" | "commit_push_pr" | "push" | "create_pr";
  readonly commits: number;
}

/** `null` when nothing is left to ship from this checkout. */
export function composerNextStep(
  status:
    | Pick<
        VcsStatusResult,
        | "isRepo"
        | "refName"
        | "isDefaultRef"
        | "hasPrimaryRemote"
        | "hasWorkingTreeChanges"
        | "hasUpstream"
        | "aheadCount"
        | "behindCount"
        | "aheadOfDefaultCount"
        | "pr"
      >
    | null
    | undefined,
  preference: "commit" | "commit_push" | "commit_push_pr",
): ComposerNextStep | null {
  if (status == null || !status.isRepo || status.refName === null) return null;
  const canPush = status.hasPrimaryRemote && status.behindCount === 0;
  const wantsPr = !status.isDefaultRef && status.pr?.state !== "open";
  const commits = status.aheadCount;
  if (status.hasWorkingTreeChanges) {
    if (!canPush || preference === "commit") return { action: "commit", commits };
    const action = preference === "commit_push_pr" && wantsPr ? "commit_push_pr" : "commit_push";
    return { action, commits };
  }
  if (!canPush) return null;
  if (commits > 0) {
    const action = preference === "commit_push_pr" && wantsPr ? "create_pr" : "push";
    return { action, commits };
  }
  const hasBranchWork = status.hasUpstream && (status.aheadOfDefaultCount ?? 0) > 0;
  return wantsPr && hasBranchWork ? { action: "create_pr", commits } : null;
}

export function shouldShowComposerContextRow(input: {
  readonly isNewThread: boolean;
  readonly isWorking: boolean;
}): boolean {
  return !input.isNewThread && !input.isWorking;
}
