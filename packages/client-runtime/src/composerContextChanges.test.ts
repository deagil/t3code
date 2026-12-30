import type { VcsStatusResult } from "@t3tools/contracts/git";
import { describe, expect, it } from "vite-plus/test";

import { composerContextChanges, composerNextStep } from "./composerContextChanges.ts";

function status(overrides: Partial<VcsStatusResult> = {}): VcsStatusResult {
  return {
    isRepo: true,
    hasPrimaryRemote: true,
    isDefaultRef: false,
    refName: "feature/test",
    hasWorkingTreeChanges: false,
    workingTree: {
      files: [],
      insertions: 0,
      deletions: 0,
    },
    hasUpstream: true,
    aheadCount: 0,
    behindCount: 0,
    pr: null,
    ...overrides,
  };
}

describe("composerContextChanges", () => {
  it("hides the pill on a clean repository", () => {
    expect(composerContextChanges(status())).toBeNull();
    expect(composerContextChanges(status({ isRepo: false }))).toBeNull();
    expect(composerContextChanges(null)).toBeNull();
  });

  it("counts uncommitted work", () => {
    expect(
      composerContextChanges(
        status({
          hasWorkingTreeChanges: true,
          branchChanges: { baseRef: "main", insertions: 0, deletions: 0 },
          workingTree: {
            files: [{ path: "a.ts", insertions: 4, deletions: 1 }],
            insertions: 4,
            deletions: 1,
          },
        }),
      ),
    ).toEqual({ insertions: 4, deletions: 1 });
  });

  it("ignores committed work", () => {
    expect(
      composerContextChanges(
        status({ branchChanges: { baseRef: "main", insertions: 12, deletions: 3 } }),
      ),
    ).toBeNull();
  });

  it("shows the pill for working tree files with no line counts", () => {
    expect(
      composerContextChanges(
        status({
          hasWorkingTreeChanges: true,
          workingTree: {
            files: [],
            filesOmitted: true,
            fileCount: 2,
            insertions: 0,
            deletions: 0,
          },
        }),
      ),
    ).toEqual({ insertions: 0, deletions: 0 });
  });
});

describe("composerNextStep", () => {
  const branch = { refName: "feature", isDefaultRef: false, hasPrimaryRemote: true };

  it("offers the preferred action for uncommitted work", () => {
    const dirty = status({ ...branch, hasWorkingTreeChanges: true });
    expect(composerNextStep(dirty, "commit_push")?.action).toBe("commit_push");
    expect(composerNextStep(dirty, "commit_push_pr")?.action).toBe("commit_push_pr");
    expect(composerNextStep({ ...dirty, behindCount: 1 }, "commit_push")?.action).toBe("commit");
  });

  it("offers to push commits, then hides once nothing is left", () => {
    const ahead = status({ ...branch, hasUpstream: true, aheadCount: 3 });
    expect(composerNextStep(ahead, "commit_push")).toEqual({ action: "push", commits: 3 });
    expect(composerNextStep({ ...ahead, aheadCount: 0 }, "commit_push")).toBeNull();
    expect(
      composerNextStep({ ...ahead, aheadCount: 0, aheadOfDefaultCount: 3 }, "commit_push")?.action,
    ).toBe("create_pr");
  });
});
