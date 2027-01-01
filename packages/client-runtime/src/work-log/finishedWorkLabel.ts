import { passedTestCountFromOutput } from "@t3tools/shared/toolActivity";
import { mSource, msg, plural, part } from "gt-i18n";
import type { M } from "gt-i18n";

import {
  toolGroupAction,
  workEntryDisplayIndicatesToolFailure,
  type WorkLogPresentationEntry,
} from "./presentation.ts";

function commandText(entry: WorkLogPresentationEntry): string {
  const item = entry.structuredPayload;
  if (item?.type === "command_execution") return item.input;
  return entry.command ?? entry.rawCommand ?? "";
}

function commandOutput(entry: WorkLogPresentationEntry): string {
  const item = entry.structuredPayload;
  if (item?.type === "command_execution" && item.output) return item.output;
  return entry.detail ?? "";
}

function editedFileCount(entries: ReadonlyArray<WorkLogPresentationEntry>): number {
  const files = new Set<string>();
  for (const entry of entries) {
    if (toolGroupAction(entry) !== "edit") continue;
    if (entry.toolLifecycleStatus === "declined" || entry.toolLifecycleStatus === "inProgress") {
      continue;
    }
    if (workEntryDisplayIndicatesToolFailure(entry)) continue;
    for (const file of entry.changedFiles ?? []) files.add(file);
  }
  return files.size;
}

function passedTestCount(entries: ReadonlyArray<WorkLogPresentationEntry>): number | null {
  let passed: number | null = null;
  for (const entry of entries) {
    if (toolGroupAction(entry) !== "command") continue;
    if (entry.toolLifecycleStatus === "inProgress" || entry.toolLifecycleStatus === "declined") {
      continue;
    }
    if (workEntryDisplayIndicatesToolFailure(entry)) continue;
    const item = entry.structuredPayload;
    if (item?.type === "command_execution" && item.testsPassed !== undefined) {
      passed = item.testsPassed;
      continue;
    }
    const counted = passedTestCountFromOutput(commandText(entry), commandOutput(entry));
    if (counted !== null) passed = counted;
  }
  return passed !== null && Number.isFinite(passed) && passed > 0 ? passed : null;
}

/** Settled-turn fold label: edits, or edits plus tests, otherwise the worked duration. */
export function finishedWorkLabel({
  duration,
  entries,
  resolve = mSource,
}: {
  duration: string | null;
  entries: ReadonlyArray<WorkLogPresentationEntry>;
  resolve?: M;
}): string {
  const files = editedFileCount(entries);
  if (files === 0) {
    return duration ? resolve(msg`Worked for ${{ duration }}`) : resolve(msg("Worked"));
  }
  const edited = resolve(
    msg`${plural(
      { count: files },
      {
        one: part`Edited ${{ count: files }} file`,
        other: part`Edited ${{ count: files }} files`,
      },
    )}`,
  );
  const tests = passedTestCount(entries);
  const tested =
    tests === null
      ? null
      : resolve(
          msg`${plural(
            { count: tests },
            {
              one: part`${{ count: tests }} test passed`,
              other: part`${{ count: tests }} tests passed`,
            },
          )}`,
        );
  if (tested && duration) {
    return resolve(msg`${{ edited }} · ${{ tested }} in ${{ duration }}`);
  }
  if (tested) return resolve(msg`${{ edited }} · ${{ tested }}`);
  if (duration) return resolve(msg`${{ edited }} in ${{ duration }}`);
  return edited;
}
