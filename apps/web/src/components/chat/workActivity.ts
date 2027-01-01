import { commandDisplayText } from "@t3tools/client-runtime/work-log/command-label";
import {
  toolGroupAction,
  workEntryDisplayIndicatesToolFailure,
  type ToolGroupAction,
} from "@t3tools/client-runtime/work-log/presentation";
import {
  collectToolFilePaths,
  searchToolLabelParts,
  unifiedDiffLineCounts,
} from "@t3tools/shared/toolActivity";
import { mSource, msg, type M } from "gt-react";

import { formatWorkspaceRelativePath } from "../../filePathDisplay";
import type { WorkLogEntry } from "../../session-logic";
import { batchToolCalls } from "./toolBatches";
import { thoughtHeading } from "./thoughtSections";

export const LIVE_LABEL_HOLD_MS = 4000;
export const LONG_RUNNING_STEP_MS = 8000;

export type WorkActivityHeadingOptions = {
  readonly planHeading?: string;
};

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

const TARGET_LIMIT = 40;

function toolDataRecord(entry: WorkLogEntry): Record<string, unknown> | undefined {
  if (
    entry.toolData !== null &&
    typeof entry.toolData === "object" &&
    !Array.isArray(entry.toolData)
  ) {
    return entry.toolData as Record<string, unknown>;
  }
  const item = entry.structuredPayload;
  if (item && "input" in item && item.input && typeof item.input === "object") {
    return { input: item.input };
  }
  return undefined;
}

function shortenTarget(value: string): string {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length <= TARGET_LIMIT) return compact;
  return `${compact.slice(0, TARGET_LIMIT - 1).trimEnd()}…`;
}

/** Keep `auth/jwt.ts`, not a workspace-long path. */
export function shortFileReference(path: string, workspaceRoot?: string): string {
  const relative = formatWorkspaceRelativePath(path, workspaceRoot).replaceAll("\\", "/");
  const parts = relative.split("/").filter(Boolean);
  if (parts.length >= 2) return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
  return parts[0] ?? path;
}

function pathInText(value: string | undefined): string | undefined {
  const match = value?.match(/(?:\/|[^\s/]+\/)[^\s]+/);
  return match?.[0];
}

function entryFilePaths(entry: WorkLogEntry): string[] {
  const paths = [...(entry.changedFiles ?? [])];
  const item = entry.structuredPayload;
  if (item?.type === "file_change") paths.push(item.fileName);
  paths.push(...collectToolFilePaths(toolDataRecord(entry)));
  const fallback = pathInText(entry.detail) ?? pathInText(entry.label);
  if (fallback) paths.push(fallback);
  return [...new Set(paths.filter((path) => path.trim().length > 0))];
}

function shortSearchTarget(value: string): string {
  const first = value.split(/\s*[|,]\s*/, 1)[0]?.trim() || value;
  return shortenTarget(first);
}

function searchTarget(entry: WorkLogEntry): string | undefined {
  const { query, glob, target } = searchToolLabelParts(toolDataRecord(entry));
  if (query) return shortSearchTarget(query);
  if (glob) return shortSearchTarget(glob);
  if (target) return shortFileReference(target);
  const detail = entry.detail?.split(/\r?\n/, 1)[0]?.trim();
  if (!detail) return undefined;
  const scoped = detail.match(/^(.*?)\s+in\s+\S+$/);
  return shortSearchTarget(scoped?.[1] ?? detail);
}

function shortToolTarget(entry: WorkLogEntry): string | undefined {
  const item = entry.structuredPayload;
  const raw =
    (item?.type === "dynamic_tool" ? item.toolName : undefined) || entry.toolTitle || entry.label;
  if (!raw) return undefined;
  const leaf = raw.split("__").filter(Boolean).at(-1) ?? raw;
  return shortenTarget(leaf);
}

/** First command line, skipping a leading comment and a dumped script. */
export function shortCommandTarget(command: string): string {
  const display = commandDisplayText(command);
  const lines = display
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const commandLine = lines.find((line) => !line.startsWith("#")) ?? lines[0] ?? display;
  const collapsed = commandLine.replace(/\s+/g, " ").trim();
  const withoutComment = collapsed.replace(/\s+#(?!!).*$/, "").trim() || collapsed;
  const tokens = withoutComment.split(" ");
  const scripted = tokens.some(
    (token) => token.startsWith("<<") || token.startsWith("'") || token.startsWith('"'),
  );
  if (!scripted && withoutComment.length <= TARGET_LIMIT) return withoutComment;
  let compact = tokens[0] ?? withoutComment;
  for (const token of tokens.slice(1)) {
    if (
      token.startsWith("<<") ||
      token.startsWith("'") ||
      token.startsWith('"') ||
      `${compact} ${token}`.length > 28
    ) {
      break;
    }
    compact = `${compact} ${token}`;
  }
  return shortenTarget(compact);
}

function condensedEntryTarget(
  entry: WorkLogEntry,
  action: ToolGroupAction,
  workspaceRoot?: string,
): string | undefined {
  if (action === "edit" || action === "read") {
    const path = entryFilePaths(entry)[0];
    return path ? shortFileReference(path, workspaceRoot) : undefined;
  }
  if (action === "file-search" || action === "code-search" || action === "search") {
    return searchTarget(entry);
  }
  if (action === "command") {
    const command = entry.command?.trim() || entry.rawCommand?.trim();
    return command ? shortCommandTarget(command) : undefined;
  }
  return shortToolTarget(entry);
}

/** Explicit thought titles only. Unstructured reasoning first lines are not headings. */
export function workEntryHeading(entry: WorkLogEntry): string | undefined {
  if (entry.itemType !== "reasoning") return undefined;
  const heading = thoughtHeading(entry.detail)?.trim();
  if (!heading || heading.length > 72) return undefined;
  return heading;
}

type IntentFamily =
  | "explore"
  | "edit"
  | "command"
  | "browser"
  | "pull-request"
  | "thread"
  | "device"
  | "other";

function intentFamily(entry: WorkLogEntry): IntentFamily {
  const action = toolGroupAction(entry);
  switch (action) {
    case "read":
    case "file-search":
    case "code-search":
    case "search":
      return "explore";
    case "edit":
      return "edit";
    case "command":
      return "command";
    case "browser":
      return "browser";
    case "link-pr":
    case "unlink-pr":
    case "list-prs":
    case "watch-pr":
    case "unwatch-pr":
      return "pull-request";
    case "thread-create":
      return "thread";
    case "device":
      return "device";
    case "update":
    case "other":
      return "other";
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}

function workEntryAgentLabel(entry: WorkLogEntry): string | undefined {
  const description =
    entry.structuredPayload && "description" in entry.structuredPayload
      ? entry.structuredPayload.description
      : undefined;
  const label = typeof description === "string" ? description.trim() : "";
  return label.length > 0 ? label : undefined;
}

function latestAgentLabel(entries: ReadonlyArray<WorkLogEntry>): string | undefined {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const label = workEntryAgentLabel(entries[index]!);
    if (label) return label;
  }
  return undefined;
}

function familyRuns(entries: ReadonlyArray<WorkLogEntry>): WorkLogEntry[][] {
  const runs: WorkLogEntry[][] = [];
  let currentLabel: string | undefined;
  for (const entry of entries) {
    if (entry.itemType === "reasoning" || entry.itemType === "todo_list") continue;
    const last = runs.at(-1);
    const label = workEntryAgentLabel(entry);
    if (!last) {
      runs.push([entry]);
      currentLabel = label;
      continue;
    }
    if (label !== undefined && currentLabel !== undefined && label !== currentLabel) {
      runs.push([entry]);
      currentLabel = label;
      continue;
    }
    if (label !== undefined) currentLabel = label;
    if (currentLabel === undefined && intentFamily(last[0]!) !== intentFamily(entry)) {
      runs.push([entry]);
      currentLabel = label;
      continue;
    }
    last.push(entry);
  }
  return runs;
}

function derivedIntentHeading(entries: ReadonlyArray<WorkLogEntry>, resolve: M): string {
  const last = entries.at(-1);
  const action = last ? toolGroupAction(last) : "other";
  switch (action) {
    case "edit":
      return resolve(msg("Making the change"));
    case "command":
      return resolve(msg("Running commands"));
    case "read":
    case "file-search":
    case "code-search":
    case "search":
      return resolve(msg("Looking through the code"));
    case "browser":
      return resolve(msg("Checking the browser"));
    case "link-pr":
    case "unlink-pr":
    case "list-prs":
    case "watch-pr":
    case "unwatch-pr":
      return resolve(msg("Working with the pull request"));
    case "thread-create":
      return resolve(msg("Opening a thread"));
    case "device":
      return resolve(msg("Checking a device"));
    case "update":
    case "other":
      return resolve(msg("Working through the next step"));
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}

function mergeGroup(steps: WorkActivityStep[], group: WorkActivityGroup) {
  const last = steps.at(-1);
  if (last?.kind === "group" && last.group.heading === group.heading) {
    last.group.entries.push(...group.entries);
    return;
  }
  steps.push({ kind: "group", group });
}

function groupsFromEntries(
  entries: ReadonlyArray<WorkLogEntry>,
  resolve: M,
  options: WorkActivityHeadingOptions = {},
): WorkActivityStep[] {
  const steps: WorkActivityStep[] = [];
  let pendingHeading: string | undefined;
  let pendingKey: string | undefined;
  let heldIntent: string | undefined;
  for (const batch of batchToolCalls(entries)) {
    if (batch.group === "think") {
      const heading = batch.entries.map(workEntryHeading).find(Boolean);
      if (heading) {
        pendingHeading = heading;
        pendingKey = batch.key;
      }
      continue;
    }
    for (const groupEntries of familyRuns(batch.entries)) {
      if (pendingHeading) {
        heldIntent = pendingHeading;
        pendingHeading = undefined;
      }
      const heading =
        latestAgentLabel(groupEntries) ??
        options.planHeading ??
        heldIntent ??
        derivedIntentHeading(groupEntries, resolve);
      mergeGroup(steps, {
        key: pendingKey ?? groupEntries[0]!.id,
        heading,
        entries: groupEntries,
      });
      pendingKey = undefined;
    }
  }
  return steps;
}

/** The in-progress step of the latest plan, when the agent is on one. */
function currentPlanItem(entries: ReadonlyArray<WorkLogEntry>): string | undefined {
  const plan = latestPlan(entries);
  return plan?.steps.find((step) => step.status === "running")?.text;
}

export function latestPlan(
  entries: ReadonlyArray<WorkLogEntry>,
): Extract<NonNullable<WorkLogEntry["structuredPayload"]>, { type: "todo_list" }> | undefined {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const payload = entries[index]?.structuredPayload;
    if (payload?.type === "todo_list") return payload;
  }
  return undefined;
}

/** Intent groups, thoughts, and mid-turn messages in the order they happened. */
export function workActivitySteps(
  entries: ReadonlyArray<WorkLogEntry>,
  notes: ReadonlyArray<WorkActivityNote> = [],
  resolve: M = mSource,
  options: WorkActivityHeadingOptions = {},
): WorkActivityStep[] {
  const planHeading = options.planHeading ?? currentPlanItem(entries);
  const headingOptions: WorkActivityHeadingOptions = {
    ...options,
    ...(planHeading === undefined ? {} : { planHeading }),
  };
  const steps: WorkActivityStep[] = [];
  let run: WorkLogEntry[] = [];
  const flush = () => {
    steps.push(...groupsFromEntries(run, resolve, headingOptions));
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
  options: WorkActivityHeadingOptions = {},
): WorkActivityGroup | undefined {
  const group = workActivitySteps(entries, notes, resolve, options).findLast(
    (step): step is Extract<WorkActivityStep, { kind: "group" }> => step.kind === "group",
  )?.group;
  const label = group ? latestAgentLabel(group.entries) : undefined;
  if (label && group) return { ...group, heading: label };
  const plan = options.planHeading ?? currentPlanItem(entries);
  if (!plan) return group;
  return {
    key: group?.key ?? "plan",
    heading: plan,
    entries: group?.entries ?? [],
  };
}

export function condensedToolRuns(entries: ReadonlyArray<WorkLogEntry>): CondensedToolRun[] {
  const runs: CondensedToolRun[] = [];
  for (const entry of entries) {
    if (entry.itemType === "reasoning" || entry.itemType === "todo_list") continue;
    const action = toolGroupAction(entry);
    const last = runs.at(-1);
    if (last && last.action === action) last.entries.push(entry);
    else runs.push({ key: entry.id, action, entries: [entry] });
  }
  return runs;
}

export function condensedRunTargetList(run: CondensedToolRun, workspaceRoot?: string): string[] {
  const names: string[] = [];
  for (const entry of run.entries) {
    if (run.action === "edit" || run.action === "read") {
      const paths = entryFilePaths(entry);
      if (paths.length === 0) {
        const target = condensedEntryTarget(entry, run.action, workspaceRoot);
        if (target) names.push(target);
      } else {
        for (const path of paths) names.push(shortFileReference(path, workspaceRoot));
      }
      continue;
    }
    const target = condensedEntryTarget(entry, run.action, workspaceRoot);
    if (target) names.push(target);
  }
  if (names.length === 0) {
    for (const entry of run.entries) {
      const fallback =
        condensedEntryTarget(entry, run.action, workspaceRoot) ?? shortToolTarget(entry);
      if (fallback) names.push(fallback);
    }
  }
  return [...new Set(names.filter(Boolean))];
}

export function condensedRunTargets(
  run: CondensedToolRun,
  workspaceRoot?: string,
): {
  names: string[];
  more: number;
  moreNoun: "file" | "search" | "command" | "item";
} {
  const unique = condensedRunTargetList(run, workspaceRoot);
  if (unique.length <= 4) return { names: unique, more: 0, moreNoun: moreNoun(run.action) };
  return { names: unique.slice(0, 2), more: unique.length - 2, moreNoun: moreNoun(run.action) };
}

function fileChangeCounts(
  item: WorkLogEntry["structuredPayload"],
): { additions: number; deletions: number } | null {
  if (item?.type !== "file_change") return null;
  if (item.additions !== undefined || item.deletions !== undefined) {
    return { additions: item.additions ?? 0, deletions: item.deletions ?? 0 };
  }
  if (!item.diffStr?.trim()) return null;
  return unifiedDiffLineCounts(item.diffStr);
}

export type WorkActivityFileChip = {
  readonly name: string;
  readonly additions: number;
  readonly deletions: number;
};

/** Edited files for the finished report header, with combined +/− when known. */
export function workActivityFileChips(
  entries: ReadonlyArray<WorkLogEntry>,
  workspaceRoot?: string,
): WorkActivityFileChip[] {
  const files = new Map<string, { additions: number; deletions: number }>();
  for (const entry of entries) {
    if (toolGroupAction(entry) !== "edit") continue;
    if (entry.toolLifecycleStatus === "declined" || entry.toolLifecycleStatus === "inProgress") {
      continue;
    }
    if (workEntryDisplayIndicatesToolFailure(entry)) continue;
    const item = entry.structuredPayload;
    const paths = entryFilePaths(entry);
    for (const path of paths) {
      const name = shortFileReference(path, workspaceRoot);
      const current = files.get(name) ?? { additions: 0, deletions: 0 };
      const counts = fileChangeCounts(item);
      if (counts) {
        current.additions += counts.additions;
        current.deletions += counts.deletions;
      }
      files.set(name, current);
    }
  }
  return [...files].map(([name, diff]) => ({ name, ...diff }));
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
    const counts = fileChangeCounts(entry.structuredPayload);
    if (!counts) continue;
    found = true;
    additions += counts.additions;
    deletions += counts.deletions;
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
