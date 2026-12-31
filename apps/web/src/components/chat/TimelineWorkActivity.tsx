import { toolGroupAction } from "@t3tools/client-runtime/work-log/presentation";
import { useGT, useMessages, plural, part } from "gt-react";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { memo, use, useLayoutEffect, useRef, useState } from "react";

import ChatMarkdown from "../ChatMarkdown";
import { cn } from "~/lib/utils";
import type { WorkLogEntry } from "../../session-logic";
import { TimelineRowCtx, WorkGroupViewCtx, type TimelineWorkEntry } from "./timelineRowContext";
import { SimpleWorkEntryRow } from "./TimelineWorkEntryRow";
import { WorkLogButton } from "./WorkLog";
import {
  condensedRunDiff,
  condensedRunFailed,
  condensedRunPassed,
  condensedRunTargets,
  condensedToolRuns,
  workActivitySteps,
  type CondensedToolRun,
  type WorkActivityNote,
} from "./workActivity";

export const WorkActivityFeed = memo(function WorkActivityFeed({
  anchorKey,
  entries,
  notes = [],
  live = false,
  workspaceRoot,
}: {
  anchorKey: string;
  entries: ReadonlyArray<TimelineWorkEntry>;
  notes?: ReadonlyArray<WorkActivityNote>;
  live?: boolean;
  workspaceRoot: string | undefined;
}) {
  const { workGroupViewState: viewState, onToggleWorkEntry } = use(TimelineRowCtx);
  const m = useMessages();
  const gt = useGT();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const steps = workActivitySteps(entries, notes, m);
  const liveFollowKey = `${entries.length}:${notes.length}`;
  const groupView = {
    state: viewState,
    viewedImages: [],
    onToggleEntry: () => onToggleWorkEntry(anchorKey),
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps the live feed pinned to the newest step
  useLayoutEffect(() => {
    if (!live) return;
    const element = scrollerRef.current;
    if (!element) return;
    element.dataset.follow = liveFollowKey;
    element.scrollTop = element.scrollHeight;
  }, [live, liveFollowKey]);

  return (
    <WorkGroupViewCtx value={groupView}>
      <div
        ref={scrollerRef}
        data-work-activity={live ? "live" : "report"}
        role="region"
        aria-label={live ? gt`Activity` : gt`Work report`}
        className="ms-1 mt-0.5 mb-1.5 max-h-[min(18rem,50dvh)] overflow-auto rounded-lg bg-muted/50 px-2 py-1.5"
      >
        {steps.map((step) => {
          switch (step.kind) {
            case "note":
              return <ActivityNote key={step.note.message.id} text={step.note.message.text} />;
            case "group":
              return (
                <ActivityGroup
                  key={step.group.key}
                  anchorKey={anchorKey}
                  heading={step.group.heading}
                  entries={step.group.entries}
                  live={live}
                  workspaceRoot={workspaceRoot}
                />
              );
            default: {
              const exhaustive: never = step;
              return exhaustive;
            }
          }
        })}
      </div>
    </WorkGroupViewCtx>
  );
});

function ActivityNote({ text }: { text: string }) {
  const ctx = use(TimelineRowCtx);
  return (
    <div className="px-0.5 py-1 text-sm leading-relaxed text-foreground" data-work-note>
      <ChatMarkdown
        text={text}
        cwd={ctx.markdownCwd}
        threadRef={ctx.threadRef ?? undefined}
        skills={ctx.skills}
        onImageExpand={ctx.onImageExpand}
        lineBreaks
      />
    </div>
  );
}

function ActivityGroup({
  anchorKey,
  heading,
  entries,
  live,
  workspaceRoot,
}: {
  anchorKey: string;
  heading: string;
  entries: ReadonlyArray<WorkLogEntry>;
  live: boolean;
  workspaceRoot: string | undefined;
}) {
  const { workGroupViewState } = use(TimelineRowCtx);
  const stateKey = `${anchorKey}:activity:${heading}:${entries[0]?.id ?? "empty"}`;
  const [open, setOpen] = useState(() => live || workGroupViewState.expandedEntries.has(stateKey));
  const showTools = live || open;
  const Chevron = open ? ChevronDownIcon : ChevronRightIcon;
  const toggle = () => {
    if (open) workGroupViewState.expandedEntries.delete(stateKey);
    else workGroupViewState.expandedEntries.add(stateKey);
    setOpen(!open);
  };
  if (entries.length === 0) {
    return heading ? (
      <p className="px-0.5 py-1 text-xs font-medium text-muted-foreground">{heading}</p>
    ) : null;
  }
  return (
    <div data-work-intent={heading}>
      {live ? (
        <p className="px-0.5 pt-1 pb-0.5 text-xs font-medium text-muted-foreground">{heading}</p>
      ) : (
        <WorkLogButton
          aria-expanded={open}
          onClick={toggle}
          icon={<Chevron className="size-3.5 text-icon-muted" />}
          label={<span className="block truncate">{heading}</span>}
        />
      )}
      {showTools
        ? condensedToolRuns(entries).map((run) => (
            <CondensedRunRow
              key={run.key}
              run={run}
              workspaceRoot={workspaceRoot}
              defaultOpen={
                live &&
                run.entries.length === 1 &&
                run.entries[0]?.toolLifecycleStatus === "inProgress"
              }
            />
          ))
        : null}
    </div>
  );
}

function CondensedRunRow({
  run,
  workspaceRoot,
  defaultOpen,
}: {
  run: CondensedToolRun;
  workspaceRoot: string | undefined;
  defaultOpen: boolean;
}) {
  const gt = useGT();
  const [open, setOpen] = useState(defaultOpen);
  const targets = condensedRunTargets(run);
  const diff = condensedRunDiff(run);
  const failed = condensedRunFailed(run);
  const passed = condensedRunPassed(run);
  const verb = runVerb(run, gt);
  const Chevron = open ? ChevronDownIcon : ChevronRightIcon;
  return (
    <div data-work-run={run.action}>
      <WorkLogButton
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        icon={<Chevron className="size-3.5 text-icon-muted" />}
        label={
          <span
            className={cn(
              "flex min-w-0 items-baseline gap-1.5 truncate",
              failed && "text-destructive",
              passed && "text-diff-addition-foreground",
            )}
          >
            <span className="shrink-0">{verb}</span>
            <RunTargets names={targets.names} more={targets.more} moreNoun={targets.moreNoun} />
            {diff ? (
              <span className="shrink-0 tabular-nums">
                <span className="text-diff-addition-foreground">+{diff.additions}</span>{" "}
                <span className="text-diff-deletion-foreground">−{diff.deletions}</span>
              </span>
            ) : null}
          </span>
        }
      />
      {open ? (
        <div className="ps-5">
          {run.entries.map((entry) => (
            <SimpleWorkEntryRow
              key={entry.id}
              bare
              workEntry={entry}
              workspaceRoot={workspaceRoot}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function RunTargets({
  names,
  more,
  moreNoun,
}: {
  names: ReadonlyArray<string>;
  more: number;
  moreNoun: "file" | "search" | "command" | "item";
}) {
  const gt = useGT();
  if (names.length === 0) return null;
  const extra =
    more === 0
      ? null
      : moreNoun === "file"
        ? gt`${plural({ count: more }, { one: part`${{ count: more }} more file`, other: part`${{ count: more }} more files` })}`
        : moreNoun === "search"
          ? gt`${plural({ count: more }, { one: part`${{ count: more }} more search`, other: part`${{ count: more }} more searches` })}`
          : moreNoun === "command"
            ? gt`${plural({ count: more }, { one: part`${{ count: more }} more command`, other: part`${{ count: more }} more commands` })}`
            : gt`${plural({ count: more }, { one: part`${{ count: more }} more`, other: part`${{ count: more }} more` })}`;
  return (
    <span className="min-w-0 truncate font-mono text-xs">
      {names.map((name, index) => (
        <span key={name}>
          {index > 0 ? (
            <span className="font-sans text-muted-foreground">
              {index === names.length - 1 && more === 0 ? ` ${gt`and`} ` : ", "}
            </span>
          ) : null}
          {name}
        </span>
      ))}
      {extra ? (
        <>
          <span className="font-sans text-muted-foreground"> {gt`and`} </span>
          {extra}
        </>
      ) : null}
    </span>
  );
}

function runVerb(run: CondensedToolRun, gt: ReturnType<typeof useGT>): string {
  const running = run.entries.some((entry) => entry.toolLifecycleStatus === "inProgress");
  const failed = condensedRunFailed(run);
  const action = run.action === "other" ? toolGroupAction(run.entries[0]!) : run.action;
  switch (action) {
    case "edit":
      return failed ? gt`Failed` : running ? gt`Editing` : gt`Edited`;
    case "read":
      return failed ? gt`Failed` : running ? gt`Reading` : gt`Read`;
    case "command":
      return failed ? gt`Failed` : running ? gt`Running` : gt`Ran`;
    case "file-search":
    case "code-search":
    case "search":
      return failed ? gt`Failed` : running ? gt`Searching` : gt`Searched`;
    case "browser":
      return failed ? gt`Failed` : running ? gt`Browsing` : gt`Browsed`;
    case "link-pr":
    case "unlink-pr":
    case "list-prs":
    case "watch-pr":
    case "unwatch-pr":
    case "thread-create":
    case "device":
    case "other":
    case "update":
      return failed ? gt`Failed` : running ? gt`Working` : gt`Did`;
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
