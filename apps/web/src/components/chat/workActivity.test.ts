import { describe, expect, it } from "vite-plus/test";

import type { WorkLogEntry } from "../../session-logic";
import {
  condensedRunTargets,
  condensedRunTargetList,
  condensedToolRuns,
  liveIntentGroup,
  shortCommandTarget,
  shortFileReference,
  workActivityFileChips,
  workActivitySteps,
  workEntryHeading,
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
      names: ["src/a.ts", "src/b.ts"],
      more: 3,
      moreNoun: "file",
    });
  });

  it("keeps feed targets to a short file, query, or command", () => {
    expect(shortFileReference("/repo/apps/web/src/auth/jwt.ts", "/repo")).toBe("auth/jwt.ts");
    expect(shortCommandTarget("sleep 2 # window id may have changed")).toBe("sleep 2");
    expect(shortCommandTarget("# latest window + click\nscreencapture -l 34186 -x")).toBe(
      "screencapture -l 34186 -x",
    );
    expect(shortCommandTarget("osascript <<'APPLESCRIPT' tell application \"System Events\"")).toBe(
      "osascript",
    );
    const runs = condensedToolRuns([
      tool("grep", {
        itemType: "file_search",
        label: "Searched expandedRunIds",
        detail: "expandedRunIds in MessagesTimeline.logic.test.ts",
        toolData: { pattern: "expandedRunIds", path: "MessagesTimeline.logic.test.ts" },
      }),
      tool("cmd", {
        itemType: "command_execution",
        label: "Ran swift",
        command: "swift -e 'import Cocoa; print(1)'",
      }),
    ]);
    expect(condensedRunTargets(runs[0]!)).toMatchObject({ names: ["expandedRunIds"] });
    expect(condensedRunTargets(runs[1]!).names[0]).toBe("swift -e");
    const extras = condensedToolRuns([
      tool("grep-long", {
        itemType: "file_search",
        label: "Searched computeToolGroupAction",
        detail: "function computeToolGroupAction, export function collectToolFilePaths",
        toolData: {
          pattern: "function computeToolGroupAction, export function collectToolFilePaths",
        },
      }),
      tool("mcp", {
        itemType: "dynamic_tool",
        label: "mcp__t3-code__t3_thread_read",
        toolTitle: "mcp__t3-code__t3_thread_read",
      }),
      tool("failed-edit", {
        itemType: "file_change",
        requestKind: "file-change",
        label: "Failed to edit /Users/dylan/t3code/apps/server/src/math.ts",
        detail: "/Users/dylan/t3code/apps/server/src/math.ts",
      }),
    ]);
    expect(condensedRunTargets(extras[0]!).names[0]).toBe("function computeToolGroupAction");
    expect(condensedRunTargets(extras[1]!).names[0]).toBe("t3_thread_read");
    expect(condensedRunTargets(extras[2]!).names[0]).toBe("src/math.ts");
  });

  it("does not turn unstructured reasoning into a heading or a feed row", () => {
    const thought = tool("think", {
      itemType: "reasoning",
      detail:
        "The scrolling feed is using the new activity UI, but the rows are still dumping full paths.",
    });
    expect(workEntryHeading(thought)).toBeUndefined();
    const steps = workActivitySteps([
      thought,
      tool("read-a", {
        itemType: "dynamic_tool",
        requestKind: "file-read",
        label: "Read jwt.ts",
        toolData: { path: "apps/web/src/auth/jwt.ts" },
      }),
      tool("read-b", {
        itemType: "dynamic_tool",
        requestKind: "file-read",
        label: "Read session.ts",
        toolData: { path: "apps/web/src/auth/session.ts" },
      }),
    ]);
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({
      kind: "group",
      group: { heading: "Looking through the code" },
    });
    expect(
      steps
        .flatMap((step) => (step.kind === "group" ? step.group.entries : []))
        .map((entry) => entry.id),
    ).toEqual(["read-a", "read-b"]);
    expect(JSON.stringify(steps)).not.toContain("Read 2 files");
    expect(JSON.stringify(steps)).not.toContain("dumping full paths");
  });

  it("keeps an explicit thought title as the intent heading", () => {
    expect(
      workEntryHeading(
        tool("think", {
          itemType: "reasoning",
          detail: "**Finding why sessions drop**\n\nJWT expiry.",
        }),
      ),
    ).toBe("Finding why sessions drop");
  });

  it("names condensed read targets instead of counting files", () => {
    const runs = condensedToolRuns([
      tool("read-a", {
        itemType: "dynamic_tool",
        requestKind: "file-read",
        toolData: { path: "auth/jwt.ts" },
      }),
      tool("read-b", {
        itemType: "dynamic_tool",
        requestKind: "file-read",
        toolData: { path: "auth/session.ts" },
      }),
    ]);
    expect(condensedRunTargets(runs[0]!)).toMatchObject({
      names: ["auth/jwt.ts", "auth/session.ts"],
      more: 0,
    });
  });

  it("splits an edit from the command that follows it", () => {
    const steps = workActivitySteps([
      tool("edit", {
        itemType: "file_change",
        requestKind: "file-change",
        changedFiles: ["src/math.ts"],
      }),
      tool("test", {
        itemType: "command_execution",
        requestKind: "command",
        command: "vp test run",
      }),
    ]);
    expect(steps.map((step) => (step.kind === "group" ? step.group.heading : step.kind))).toEqual([
      "Making the change",
      "Running commands",
    ]);
  });

  it("keeps an explicit thought heading across the edit and the command", () => {
    const steps = workActivitySteps([
      tool("think", {
        itemType: "reasoning",
        detail: "**Fixing the token expiry**\n\nApply leeway once.",
      }),
      tool("edit", {
        itemType: "file_change",
        requestKind: "file-change",
        changedFiles: ["src/jwt.ts"],
      }),
      tool("test", {
        itemType: "command_execution",
        requestKind: "command",
        command: "vp test jwt.test.ts",
      }),
    ]);
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({
      kind: "group",
      group: { heading: "Fixing the token expiry" },
    });
  });

  it("uses the in-progress plan item as the live heading and keeps the plan out of feed rows", () => {
    const plan = tool("plan", {
      itemType: "todo_list",
      structuredPayload: {
        type: "todo_list",
        steps: [
          { id: "1", text: "Read the package manifest", status: "completed" },
          { id: "2", text: "Add a clamp helper", status: "running" },
        ],
      } as never,
    });
    const read = tool("read", {
      itemType: "dynamic_tool",
      requestKind: "file-read",
      toolData: { path: "package.json" },
    });
    expect(liveIntentGroup([plan, read])?.heading).toBe("Add a clamp helper");
    expect(
      liveIntentGroup([
        plan,
        tool("labeled-read", {
          itemType: "dynamic_tool",
          requestKind: "file-read",
          structuredPayload: {
            type: "dynamic_tool",
            description: "Reading the package manifest",
          } as never,
        }),
      ])?.heading,
    ).toBe("Reading the package manifest");
    expect(
      workActivitySteps([plan, read]).flatMap((step) =>
        step.kind === "group" ? step.group.entries.map((entry) => entry.id) : [],
      ),
    ).toEqual(["read"]);
    expect(
      condensedToolRuns([plan, read]).flatMap((run) => run.entries.map((entry) => entry.id)),
    ).toEqual(["read"]);
  });

  it("lists every condensed target when the collapsed row keeps a remainder", () => {
    const runs = condensedToolRuns(
      ["a", "b", "c", "d", "e"].map((name) =>
        tool(name, {
          itemType: "file_change",
          requestKind: "file-change",
          changedFiles: [`src/${name}.ts`],
        }),
      ),
    );
    expect(condensedRunTargets(runs[0]!)).toMatchObject({
      names: ["src/a.ts", "src/b.ts"],
      more: 3,
    });
    expect(condensedRunTargetList(runs[0]!)).toEqual([
      "src/a.ts",
      "src/b.ts",
      "src/c.ts",
      "src/d.ts",
      "src/e.ts",
    ]);
  });

  it("counts chip lines from a stored diff when the wire omitted the totals", () => {
    expect(
      workActivityFileChips([
        tool("edit", {
          itemType: "file_change",
          requestKind: "file-change",
          changedFiles: ["src/math.ts"],
          structuredPayload: {
            type: "file_change",
            fileName: "src/math.ts",
            diffStr:
              "@@ -1,3 +1,7 @@\n export function sum() {}\n+\n+export function clamp() {\n+  return 0;\n+}\n",
          } as never,
        }),
      ]),
    ).toEqual([{ name: "src/math.ts", additions: 4, deletions: 0 }]);
  });

  it("uses the latest agent label as the heading and groups consecutive matching labels", () => {
    const steps = workActivitySteps([
      tool("read", {
        itemType: "dynamic_tool",
        requestKind: "file-read",
        structuredPayload: {
          type: "dynamic_tool",
          description: "Reading how AreaLight is implemented",
        } as never,
      }),
      tool("grep", {
        itemType: "file_search",
        requestKind: "file-search",
        structuredPayload: {
          type: "file_search",
          description: "Reading how AreaLight is implemented",
        } as never,
      }),
      tool("edit", {
        itemType: "file_change",
        requestKind: "file-change",
        structuredPayload: {
          type: "file_change",
          description: "Updating the light shader",
        } as never,
      }),
    ]);
    expect(steps.map((step) => (step.kind === "group" ? step.group.heading : step.kind))).toEqual([
      "Reading how AreaLight is implemented",
      "Updating the light shader",
    ]);
    expect(
      liveIntentGroup(
        [
          tool("read", {
            itemType: "dynamic_tool",
            structuredPayload: { type: "dynamic_tool" } as never,
          }),
        ],
        [],
        undefined,
        { planHeading: "Fix token expiry" },
      )?.heading,
    ).toBe("Fix token expiry");
  });

  it("collects edited file chips with combined diffs", () => {
    expect(
      workActivityFileChips([
        tool("edit-a", {
          itemType: "file_change",
          requestKind: "file-change",
          changedFiles: ["src/jwt.ts"],
          structuredPayload: {
            type: "file_change",
            fileName: "src/jwt.ts",
            additions: 8,
            deletions: 3,
          } as never,
        }),
        tool("edit-b", {
          itemType: "file_change",
          requestKind: "file-change",
          changedFiles: ["src/jwt.ts"],
          structuredPayload: {
            type: "file_change",
            fileName: "src/jwt.ts",
            additions: 2,
            deletions: 1,
          } as never,
        }),
      ]),
    ).toEqual([{ name: "src/jwt.ts", additions: 10, deletions: 4 }]);
  });
});
