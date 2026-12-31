import { ThreadId, TurnItemId } from "@t3tools/contracts/baseSchemas";
import type { OrchestrationV2TurnItem } from "@t3tools/contracts/orchestrationV2";
import * as DateTime from "effect/DateTime";
import { describe, expect, it } from "vite-plus/test";

import {
  classifyToolActivity,
  commandNotificationLabel,
  fileChangeOperation,
  mergeToolActivityData,
  passedTestCountFromOutput,
  toolCallIntentLabel,
  truncatedCommandNotificationPrefix,
  unifiedDiffLineCounts,
} from "./toolActivity.ts";

describe("toolActivity", () => {
  it("reads an agent intent label from description or explanation", () => {
    expect(
      toolCallIntentLabel("Bash", { command: "ls", description: "Checking the auth flow" }),
    ).toBe("Checking the auth flow");
    expect(
      toolCallIntentLabel("semSearch", { query: "jwt", explanation: "Finding token checks" }),
    ).toBe("Finding token checks");
    expect(
      toolCallIntentLabel("generateImage", { description: "A red bicycle on a hill" }),
    ).toBeUndefined();
  });

  it("classifies from kind and toolName without sniffing titles", () => {
    expect(classifyToolActivity({ data: { kind: "read" } })).toBe("read");
    expect(classifyToolActivity({ data: { toolName: "Grep" } })).toBe("search");
    expect(classifyToolActivity({ data: { toolName: "Read" } })).toBe("read");
    for (const toolName of ["github.read_file", "mongodb.find", "mcp__github__read_file"]) {
      expect(classifyToolActivity({ data: { toolName } })).toBe("other");
    }
    expect(classifyToolActivity({ title: "Find", data: {} })).toBe("other");
  });

  it("keeps the previous rawInput when a later update is empty and replaces it otherwise", () => {
    expect(
      mergeToolActivityData({ rawInput: { path: "src/a.ts" } }, { rawInput: {}, kind: "read" }),
    ).toEqual({
      rawInput: { path: "src/a.ts" },
      kind: "read",
    });
    expect(
      mergeToolActivityData({ rawInput: { path: "src/a.ts" } }, { rawInput: { startLine: 4 } }),
    ).toEqual({ rawInput: { startLine: 4 } });
  });

  it("parses only single-command notifications and rejects multi-command summaries", () => {
    const command = (summary: string) => ({ source: { kind: "command" as const }, summary });

    for (const summary of [
      'Command "npm test" and command "npm run lint" finished',
      'Command "npm test" failed (exit 1) and command "npm run lint" finished',
      'Command "a" failed (exit 1), command was stopped (exit -15) and command "c" finished',
    ]) {
      expect(commandNotificationLabel(command(summary))).toBeUndefined();
      expect(truncatedCommandNotificationPrefix(command(summary))).toBeUndefined();
    }

    expect(commandNotificationLabel(command('Command "echo "a" and command" finished'))).toEqual({
      label: 'Command "echo "a" and command',
      command: 'echo "a" and command',
      suffix: '" finished',
    });
    expect(
      truncatedCommandNotificationPrefix(command('Command "pnpm test --filter…" failed (exit -1)')),
    ).toBe("pnpm test --filter");

    const counted = (commandCount: number) => ({
      source: { kind: "command" as const, commandCount },
      summary: 'Command "alpha" and command "beta…" finished',
    });
    expect(commandNotificationLabel(counted(1))?.suffix).toBe('" finished');
    expect(truncatedCommandNotificationPrefix(counted(1))).toBe('alpha" and command "beta');
    expect(commandNotificationLabel(counted(2))).toBeUndefined();
  });

  it("maps OpenCode 2 single-file patch statuses and leaves multi-file changes undefined", () => {
    const fileChange = (
      extra: Pick<
        Extract<OrchestrationV2TurnItem, { type: "file_change" }>,
        "operation" | "changes"
      >,
    ): Extract<OrchestrationV2TurnItem, { type: "file_change" }> => ({
      id: TurnItemId.make("patch-item"),
      threadId: ThreadId.make("thread"),
      runId: null,
      nodeId: null,
      providerThreadId: null,
      providerTurnId: null,
      nativeItemRef: null,
      parentItemId: null,
      ordinal: 0,
      status: "completed",
      title: "patch",
      startedAt: null,
      completedAt: null,
      updatedAt: DateTime.makeUnsafe("2026-12-16T00:00:00Z"),
      type: "file_change",
      fileName: "sample.txt",
      ...extra,
    });

    expect(
      fileChangeOperation(
        fileChange({ operation: "create", changes: [{ operation: "added", path: "sample.txt" }] }),
      ),
    ).toBe("create");
    expect(
      fileChangeOperation(
        fileChange({ operation: "edit", changes: [{ operation: "modified", path: "sample.txt" }] }),
      ),
    ).toBe("edit");
    expect(
      fileChangeOperation(
        fileChange({
          operation: "delete",
          changes: [{ operation: "deleted", path: "sample.txt" }],
        }),
      ),
    ).toBe("delete");
    expect(
      fileChangeOperation(
        fileChange({
          changes: [{ operation: "modified", path: "new.txt", oldPath: "old.txt" }],
        }),
      ),
    ).toBe("move");
    expect(
      fileChangeOperation(
        fileChange({
          operation: "edit",
          changes: [
            { operation: "modified", path: "a.ts" },
            { operation: "added", path: "b.ts" },
          ],
        }),
      ),
    ).toBeUndefined();
  });

  it("counts unified diff lines and passing tests", () => {
    expect(unifiedDiffLineCounts("@@ -1,1 +1,3 @@\n keep\n+one\n-old\n")).toEqual({
      additions: 1,
      deletions: 1,
    });
    expect(
      passedTestCountFromOutput(
        "vp test run",
        " ✓ src/math.test.ts (12 tests) 14ms\n\n Test Files  1 passed (1)\n      Tests  12 passed (12)",
      ),
    ).toBe(12);
    expect(passedTestCountFromOutput("ls", "12 passed")).toBeNull();
  });
});
