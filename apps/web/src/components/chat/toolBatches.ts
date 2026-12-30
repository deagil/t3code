import { toolGroupAction } from "@t3tools/client-runtime/work-log/presentation";

import { workLogEntryIsToolLike, type WorkLogEntry } from "../../session-logic";

export type ToolKind = "message" | "think" | "explore" | "edit" | "command" | "browser" | "other";

/** What a step was for, or null for notices, which get no tile. */
export function toolKindOf(entry: WorkLogEntry): ToolKind | null {
  if (entry.itemType === "reasoning") {
    const item = entry.projectedItem?.item;
    const omitted = item?.type === "reasoning" && item.textOmitted === true;
    return entry.detail?.trim() || omitted ? "think" : null;
  }
  if (!workLogEntryIsToolLike(entry)) return null;
  switch (toolGroupAction(entry)) {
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
    case "update":
      return null;
    default:
      return "other";
  }
}

/** Each kind once, in the order it first appeared, so a tile never moves once shown. */
export function toolKindsOf(entries: ReadonlyArray<WorkLogEntry>): ToolKind[] {
  const kinds = new Set<ToolKind>();
  for (const entry of entries) {
    const kind = toolKindOf(entry);
    if (kind) kinds.add(kind);
  }
  return [...kinds];
}

type BatchGroup = "think" | "explore" | "change" | "browser" | "other";

export interface ToolBatch {
  /** Stable while the run grows: the id of the batch's first entry. */
  readonly key: string;
  readonly group: BatchGroup;
  readonly entries: WorkLogEntry[];
}

/** Fewer lookups in a row than this fold into the work around them. */
const MIN_LOOKUP_BATCH = 5;

// A thought or notice on its own names no batch.
const groupOf = (kind: ToolKind | null): BatchGroup | null =>
  kind === null || kind === "think" || kind === "message"
    ? null
    : kind === "edit" || kind === "command"
      ? "change"
      : kind;

const isThought = (entry: WorkLogEntry) => toolKindOf(entry) === "think";

/**
 * Calls grouped by what they were for, in the order they happened. Edits and commands are one
 * group, and a stray lookup does not split the work around it. A thought that comes before a
 * change of work is a step of its own; one in the middle of a batch stays inside it.
 */
export function batchToolCalls(entries: ReadonlyArray<WorkLogEntry>): ToolBatch[] {
  const batches: ToolBatch[] = [];
  let pending: WorkLogEntry[] = [];
  let lookups = 0;
  const push = (group: BatchGroup, own: WorkLogEntry[]) => {
    if (own.length > 0) batches.push({ key: own[0]!.id, group, entries: own });
  };
  const open = (group: BatchGroup, first: WorkLogEntry[]) => {
    const work = first.findIndex((entry) => !isThought(entry));
    push("think", first.slice(0, work));
    push(group, first.slice(work));
  };
  for (const entry of entries) {
    const group = groupOf(toolKindOf(entry));
    if (group === null) {
      pending.push(entry);
      continue;
    }
    const last = batches.findLast((batch) => batch.group !== "think");
    const continues = last !== undefined && last === batches.at(-1);
    if (group === "explore" && continues && last.group !== "explore") {
      pending.push(entry);
      lookups += 1;
      if (lookups < MIN_LOOKUP_BATCH) continue;
      open(group, pending);
    } else if (continues && last.group === group) {
      last.entries.push(...pending, entry);
    } else {
      open(group, [...pending, entry]);
    }
    pending = [];
    lookups = 0;
  }
  const settled = pending.findLastIndex((entry) => !isThought(entry)) + 1;
  const last = batches.at(-1);
  if (settled > 0) {
    if (last) last.entries.push(...pending.slice(0, settled));
    else push("other", pending.slice(0, settled));
  }
  push("think", pending.slice(settled));
  return batches;
}

/** The calls that name a batch; thoughts and the lookups it absorbed are left out. */
export function batchHeadlineEntries(batch: ToolBatch): WorkLogEntry[] {
  const own = batch.entries.filter((entry) => groupOf(toolKindOf(entry)) === batch.group);
  return own.length > 0 ? own : batch.entries;
}

/** The name of the one file a read or edit is about. */
export function toolTargetFileName(entry: WorkLogEntry): string | undefined {
  const item = entry.structuredPayload;
  let path: unknown = entry.viewedImagePath ?? entry.changedFiles?.[0];
  if (item?.type === "file_change") path = item.fileName;
  else if (item?.type === "dynamic_tool" && item.input && typeof item.input === "object") {
    const input = item.input as { path?: unknown; file_path?: unknown };
    path = input.path ?? input.file_path ?? path;
  }
  return typeof path === "string" ? path.split(/[\\/]/).findLast(Boolean) : undefined;
}
