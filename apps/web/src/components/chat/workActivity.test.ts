import { describe, expect, it } from "vite-plus/test";

import type { WorkLogEntry } from "../../session-logic";
import {
  condensedRunTargets,
  condensedToolRuns,
  liveIntentGroup,
  workActivitySteps,
} from "./workActivity";

const tool = (id: string, fields: Partial<WorkLogEntry> = {}): WorkLogEntry => ({
  id,
  createdAt: "2026-01-01T00:00:00Z",
  label: id,
  tone: "tool",
  toolLifecycleStatus: "completed",
  ...fields,
});

describe("workActivity", () => {
  it("uses a thought as the intent heading for the calls that follow", () => {
    const steps = workActivitySteps([
      tool("think", {
        itemType: "reasoning",
        detail: "**Finding why sessions drop**\n\nJWT expiry.",
      }),
      tool("read", { requestKind: "file-read", label: "Read jwt.ts" }),
    ]);
    expect(steps.find((step) => step.kind === "group")).toMatchObject({
      group: { heading: "Finding why sessions drop" },
    });
    expect(steps.every((step) => step.kind === "group" || step.kind === "note")).toBe(true);
    expect(
      liveIntentGroup([
        tool("think", { itemType: "reasoning", detail: "**Finding why sessions drop**" }),
        tool("read", { requestKind: "file-read" }),
      ])?.heading,
    ).toBe("Finding why sessions drop");
  });

  it("condenses consecutive edits and keeps two names before a remainder", () => {
    const runs = condensedToolRuns([
      tool("a", {
        itemType: "file_change",
        requestKind: "file-change",
        changedFiles: ["src/a.ts"],
      }),
      tool("b", {
        itemType: "file_change",
        requestKind: "file-change",
        changedFiles: ["src/b.ts"],
      }),
      tool("c", {
        itemType: "file_change",
        requestKind: "file-change",
        changedFiles: ["src/c.ts"],
      }),
      tool("d", {
        itemType: "file_change",
        requestKind: "file-change",
        changedFiles: ["src/d.ts"],
      }),
      tool("e", {
        itemType: "file_change",
        requestKind: "file-change",
        changedFiles: ["src/e.ts"],
      }),
    ]);
    expect(runs).toHaveLength(1);
    expect(condensedRunTargets(runs[0]!)).toEqual({
      names: ["a.ts", "b.ts"],
      more: 3,
      moreNoun: "file",
    });
  });
});
