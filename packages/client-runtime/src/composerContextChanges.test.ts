import type { VcsStatusResult } from "@t3tools/contracts/git";
import { describe, expect, it } from "vite-plus/test";

import { composerContextChanges } from "./composerContextChanges.ts";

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

  it("uses working tree totals when the branch total is zero", () => {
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

  it("prefers branch totals when the branch has lines", () => {
    expect(
      composerContextChanges(
        status({
          branchChanges: { baseRef: "main", insertions: 12, deletions: 3 },
          workingTree: {
            files: [{ path: "a.ts", insertions: 1, deletions: 0 }],
            insertions: 1,
            deletions: 0,
          },
        }),
      ),
    ).toEqual({ insertions: 12, deletions: 3 });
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
