import {
  summarizeToolGroup,
  toolGroupAction,
  workEntryDisplayIndicatesToolFailure,
  type ToolGroupAction,
} from "@t3tools/client-runtime/work-log/presentation";
import { mSource, type M } from "gt-react";

import type { WorkLogEntry } from "../../session-logic";
import { batchHeadlineEntries, batchToolCalls, type ToolBatch } from "./toolBatches";
import { thoughtHeading, thoughtSections } from "./thoughtSections";

export const LIVE_LABEL_HOLD_MS = 4000;
export const LONG_RUNNING_STEP_MS = 8000;

export interface WorkActivityNote {
  readonly beforeEntryId: string;
  readonly message: { readonly id: string; readonly text: string; readonly createdAt: string };
}

export type WorkActivityGroup = {
  readonly key: string;
  readonly heading: string;
  readonly entries: WorkLogEntry[];
};

export type WorkActivityStep =
  | { readonly kind: "group"; readonly group: WorkActivityGroup }
  | { readonly kind: "note"; readonly note: WorkActivityNote };

export type CondensedToolRun = {
  readonly key: string;
  readonly action: ToolGroupAction;
  readonly entries: WorkLogEntry[];
};

const fileName = (path: string) => path.split(/[\\/]/).findLast(Boolean) ?? path;

export function workEntryHeading(entry: WorkLogEntry): string | undefined {
  if (entry.itemType !== "reasoning") return undefined;
  return thoughtHeading(entry.detail) ?? thoughtSections(entry.detail ?? "")[0]?.title;
}

function batchHeading(batch: ToolBatch, resolve: M): string {
  const thought = batch.entries.findLast((entry) => workEntryHeading(entry));
  const fromThought = thought ? workEntryHeading(thought) : undefined;
  if (fromThought) return fromThought;
  if (batch.group === "think") {
    return workEntryHeading(batch.entries[0]!) ?? batch.entries[0]?.detail?.trim() ?? "";
  }
  return summarizeToolGroup(batchHeadlineEntries(batch), resolve).summary;
}

function groupsFromEntries(entries: ReadonlyArray<WorkLogEntry>, resolve: M): WorkActivityStep[] {
  const steps: WorkActivityStep[] = [];
  let pendingHeading: string | undefined;
  let pendingKey: string | undefined;
  for (const batch of batchToolCalls(entries)) {
    if (batch.group === "think") {
      const thoughts = batch.entries.filter((entry) => entry.detail?.trim());
      const heading = thoughts.map(workEntryHeading).find(Boolean);
      if (heading) {
        pendingHeading = heading;
        pendingKey = batch.key;
      }
      continue;
    }
    steps.push({
      kind: "group",
      group: {
        key: pendingKey ?? batch.key,
        heading: pendingHeading ?? batchHeading(batch, resolve),
        entries: batch.entries.filter((entry) => entry.itemType !== "reasoning"),
      },
    });
    pendingHeading = undefined;
    pendingKey = undefined;
  }
  return steps;
}

/** Intent groups, thoughts, and mid-turn messages in the order they happened. */
export function workActivitySteps(
  entries: ReadonlyArray<WorkLogEntry>,
  notes: ReadonlyArray<WorkActivityNote> = [],
  resolve: M = mSource,
): WorkActivityStep[] {
  const steps: WorkActivityStep[] = [];
  let run: WorkLogEntry[] = [];
  const flush = () => {
    steps.push(...groupsFromEntries(run, resolve));
    run = [];
  };
  for (const entry of entries) {
    for (const note of notes) {
      if (note.beforeEntryId !== entry.id) continue;
      flush();
      steps.push({ kind: "note", note });
    }
    run.push(entry);
  }
  flush();
  return steps;
}

export function liveIntentGroup(
  entries: ReadonlyArray<WorkLogEntry>,
  notes: ReadonlyArray<WorkActivityNote> = [],
  resolve: M = mSource,
): WorkActivityGroup | undefined {
  return workActivitySteps(entries, notes, resolve).findLast(
    (step): step is Extract<WorkActivityStep, { kind: "group" }> => step.kind === "group",
  )?.group;
}

export function condensedToolRuns(entries: ReadonlyArray<WorkLogEntry>): CondensedToolRun[] {
  const runs: CondensedToolRun[] = [];
  for (const entry of entries) {
    if (entry.itemType === "reasoning") continue;
    const action = toolGroupAction(entry);
    const last = runs.at(-1);
    if (last && last.action === action) last.entries.push(entry);
    else runs.push({ key: entry.id, action, entries: [entry] });
  }
  return runs;
}

export function condensedRunTargets(run: CondensedToolRun): {
  names: string[];
  more: number;
  moreNoun: "file" | "search" | "command" | "item";
} {
  const names: string[] = [];
  for (const entry of run.entries) {
    if (run.action === "edit" || run.action === "read") {
      for (const path of entry.changedFiles ?? []) names.push(fileName(path));
      const item = entry.structuredPayload;
      if (item?.type === "file_change") names.push(fileName(item.fileName));
      if (item?.type === "dynamic_tool" && item.input && typeof item.input === "object") {
        const input = item.input as { path?: unknown; file_path?: unknown };
        const path = input.path ?? input.file_path;
        if (typeof path === "string") names.push(fileName(path));
      }
      continue;
    }
    if (run.action === "file-search" || run.action === "code-search" || run.action === "search") {
      const pattern = entry.detail?.trim() || entry.command?.trim();
      if (pattern) names.push(pattern);
      continue;
    }
    if (run.action === "command") {
      const command = entry.command?.trim() || entry.rawCommand?.trim();
      if (command) names.push(command);
      continue;
    }
    names.push(entry.label);
  }
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length <= 4) return { names: unique, more: 0, moreNoun: moreNoun(run.action) };
  return { names: unique.slice(0, 2), more: unique.length - 2, moreNoun: moreNoun(run.action) };
}

function moreNoun(action: ToolGroupAction): "file" | "search" | "command" | "item" {
  if (action === "edit" || action === "read") return "file";
  if (action === "file-search" || action === "code-search" || action === "search") return "search";
  if (action === "command") return "command";
  return "item";
}

export function condensedRunDiff(
  run: CondensedToolRun,
): { additions: number; deletions: number } | null {
  let additions = 0;
  let deletions = 0;
  let found = false;
  for (const entry of run.entries) {
    const item = entry.structuredPayload;
    if (item?.type !== "file_change") continue;
    if (item.additions === undefined && item.deletions === undefined) continue;
    found = true;
    additions += item.additions ?? 0;
    deletions += item.deletions ?? 0;
  }
  return found ? { additions, deletions } : null;
}

export function condensedRunFailed(run: CondensedToolRun): boolean {
  return run.entries.some(workEntryDisplayIndicatesToolFailure);
}

export function condensedRunPassed(run: CondensedToolRun): boolean {
  return (
    run.action === "command" &&
    run.entries.every(
      (entry) =>
        entry.toolLifecycleStatus === "completed" && !workEntryDisplayIndicatesToolFailure(entry),
    )
  );
}
