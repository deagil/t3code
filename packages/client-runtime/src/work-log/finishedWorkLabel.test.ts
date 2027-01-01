import { describe, expect, it } from "vite-plus/test";

import { finishedWorkLabel } from "./finishedWorkLabel.ts";
import type { WorkLogPresentationEntry } from "./presentation.ts";

const entry = (
  fields: Partial<WorkLogPresentationEntry> & Pick<WorkLogPresentationEntry, "id">,
): WorkLogPresentationEntry => ({
  createdAt: "2026-01-01T00:00:00Z",
  label: fields.id,
  tone: "tool",
  ...fields,
});

describe("finishedWorkLabel", () => {
  it("keeps the worked duration when the turn edited nothing", () => {
    expect(
      finishedWorkLabel({
        duration: "4m 12s",
        entries: [entry({ id: "read", requestKind: "file-read" })],
      }),
    ).toBe("Worked for 4m 12s");
  });

  it("ignores failed and declined edits", () => {
    expect(
      finishedWorkLabel({
        duration: "18s",
        entries: [
          entry({
            id: "failed-edit",
            itemType: "file_change",
            requestKind: "file-change",
            changedFiles: ["src/math.ts"],
            toolLifecycleStatus: "failed",
          }),
        ],
      }),
    ).toBe("Worked for 18s");
  });

  it("counts unique edited files", () => {
    expect(
      finishedWorkLabel({
        duration: "42s",
        entries: [
          entry({
            id: "edit-1",
            itemType: "file_change",
            requestKind: "file-change",
            changedFiles: ["src/a.ts", "src/b.ts"],
            toolLifecycleStatus: "completed",
          }),
          entry({
            id: "edit-2",
            itemType: "file_change",
            requestKind: "file-change",
            changedFiles: ["src/b.ts"],
            toolLifecycleStatus: "completed",
          }),
        ],
      }),
    ).toBe("Edited 2 files in 42s");
  });

  it("adds the last passing test count when a test command succeeded", () => {
    expect(
      finishedWorkLabel({
        duration: "4m 12s",
        entries: [
          entry({
            id: "edit",
            itemType: "file_change",
            requestKind: "file-change",
            changedFiles: ["src/a.ts"],
            toolLifecycleStatus: "completed",
          }),
          entry({
            id: "tests",
            itemType: "command_execution",
            requestKind: "command",
            command: "vp test",
            detail: "212 passed",
            toolLifecycleStatus: "completed",
          }),
        ],
      }),
    ).toBe("Edited 1 file · 212 tests passed in 4m 12s");
  });

  it("uses the wire test count when command output was omitted", () => {
    expect(
      finishedWorkLabel({
        duration: "5s",
        entries: [
          entry({
            id: "edit",
            itemType: "file_change",
            requestKind: "file-change",
            changedFiles: ["src/math.ts"],
            toolLifecycleStatus: "completed",
          }),
          entry({
            id: "tests",
            itemType: "command_execution",
            requestKind: "command",
            command: "vp test run",
            toolLifecycleStatus: "completed",
            structuredPayload: {
              type: "command_execution",
              input: "vp test run",
              testsPassed: 12,
              outputOmitted: true,
            } as never,
          }),
        ],
      }),
    ).toBe("Edited 1 file · 12 tests passed in 5s");
  });
});
