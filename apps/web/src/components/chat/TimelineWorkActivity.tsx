import { toolGroupAction } from "@t3tools/client-runtime/work-log/presentation";
import { useGT, useMessages } from "gt-react";
import { memo, use, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "~/lib/utils";
import type { WorkLogEntry } from "../../session-logic";
import { TimelineRowCtx, WorkGroupViewCtx, type TimelineWorkEntry } from "./timelineRowContext";
import { WorkLogButton } from "./WorkLog";
import { visibleAssistantText } from "./thoughtSections";
import {
  condensedRunDiff,
  condensedRunFailed,
  condensedRunPassed,
  condensedRunTargetList,
  condensedRunTargets,
  condensedToolRuns,
  latestPlan,
  workActivityFileChips,
  workActivitySteps,
  type CondensedToolRun,
  type WorkActivityNote,
} from "./workActivity";

const LIVE_WINDOW_PX = 280;
const FOLLOW_SLACK_PX = 24;

function pinLiveScroll(element: HTMLDivElement, followKey: string, animate: boolean) {
  element.dataset.follow = followKey;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollTo({
    top: element.scrollHeight,
    behavior: animate && !reduce ? "smooth" : "auto",
  });
}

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
  const followRef = useRef(true);
  const [following, setFollowing] = useState(true);
  const steps = workActivitySteps(entries, notes, m);
  const liveFollowKey = `${entries.length}:${notes.length}`;
  const chips = live ? [] : workActivityFileChips(entries, workspaceRoot);
  const plan = live ? undefined : latestPlan(entries);
  const groupView = {
    state: viewState,
    viewedImages: [],
    onToggleEntry: () => onToggleWorkEntry(anchorKey),
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps the live feed pinned to the newest step
  useLayoutEffect(() => {
    if (!live || !followRef.current) return;
    const element = scrollerRef.current;
    if (!element) return;
    pinLiveScroll(element, liveFollowKey, true);
  }, [live, liveFollowKey]);

  return (
    <WorkGroupViewCtx value={groupView}>
      <div
        className={cn(
          "relative ms-1 mt-1.5 mb-1.5 rounded-lg border border-border bg-muted",
          live ? "overflow-hidden" : "px-2 py-2",
        )}
      >
        <div
          ref={scrollerRef}
          data-work-activity={live ? "live" : "report"}
          role="region"
          aria-label={live ? gt`Activity` : gt`Work report`}
          className={cn(
            live &&
              "overflow-auto px-2 py-2 [mask-image:linear-gradient(to_bottom,transparent,black_22px,black_calc(100%-22px),transparent)]",
          )}
          style={live ? { maxHeight: LIVE_WINDOW_PX } : undefined}
          onScroll={
            live
              ? (event) => {
                  const element = event.currentTarget;
                  const atLive =
                    element.scrollHeight - element.clientHeight - element.scrollTop <=
                    FOLLOW_SLACK_PX;
                  followRef.current = atLive;
                  setFollowing(atLive);
                }
              : undefined
          }
        >
          {chips.length > 0 ? (
            <div className="mb-3 flex flex-wrap gap-1.5" data-work-file-chips>
              {chips.map((chip) => (
                <span
                  key={chip.name}
                  className="inline-flex h-6 items-center gap-1.5 rounded-md bg-background px-2 font-mono text-2xs shadow-xs"
                >
                  {chip.name}
                  {chip.additions > 0 || chip.deletions > 0 ? (
                    <span className="tabular-nums">
                      <span className="text-diff-addition-foreground">+{chip.additions}</span>{" "}
                      <span className="text-diff-deletion-foreground">−{chip.deletions}</span>
                    </span>
                  ) : null}
                </span>
              ))}
            </div>
          ) : null}
          {live ? (
            steps.map((step) => {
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
                      live
                      workspaceRoot={workspaceRoot}
                    />
                  );
                default: {
                  const exhaustive: never = step;
                  return exhaustive;
                }
              }
            })
          ) : (
            <div className="flex flex-col" data-work-spine>
              {steps.map((step, index) => {
                const last = index === steps.length - 1;
                switch (step.kind) {
                  case "note":
                    return (
                      <ReportPhase key={step.note.message.id} last={last} heading={null}>
                        <ActivityNote text={step.note.message.text} />
                      </ReportPhase>
                    );
                  case "group":
                    return (
                      <ReportPhase key={step.group.key} last={last} heading={step.group.heading}>
                        <ActivityGroup
                          anchorKey={anchorKey}
                          heading={step.group.heading}
                          entries={step.group.entries}
                          live={false}
                          workspaceRoot={workspaceRoot}
                        />
                      </ReportPhase>
                    );
                  default: {
                    const exhaustive: never = step;
                    return exhaustive;
                  }
                }
              })}
            </div>
          )}
          {plan ? <PlanReport steps={plan.steps} /> : null}
        </div>
        {live && !following ? (
          <button
            type="button"
            data-work-jump
            className="absolute bottom-2 left-1/2 z-10 h-6 -translate-x-1/2 rounded-full bg-primary px-2.5 text-2xs text-primary-foreground shadow-sm"
            onClick={() => {
              const element = scrollerRef.current;
              followRef.current = true;
              setFollowing(true);
              if (element) pinLiveScroll(element, liveFollowKey, false);
            }}
          >
            {gt`Jump to live`}
          </button>
        ) : null}
      </div>
    </WorkGroupViewCtx>
  );
});

function ActivityNote({ text }: { text: string }) {
  const line = visibleAssistantText(text)
    .split("\n")
    .find((part) => part.trim() !== "")
    ?.trim();
  if (!line) return null;
  return (
    <p
      className="work-activity-enter truncate px-0.5 py-1 text-sm text-muted-foreground"
      data-work-note
    >
      {line}
    </p>
  );
}

function PlanReport({
  steps,
}: {
  steps: ReadonlyArray<{ readonly id: string; readonly text: string; readonly status: string }>;
}) {
  const gt = useGT();
  if (steps.length === 0) return null;
  return (
    <div className="mt-3" data-work-plan>
      <p className="px-0.5 pb-1 text-sm font-medium text-muted-foreground">{gt`Plan`}</p>
      <ul className="flex flex-col gap-0.5">
        {steps.map((step) => (
          <li
            key={step.id}
            className={cn(
              "px-0.5 text-sm",
              step.status === "completed" ? "text-muted-foreground" : "text-foreground",
            )}
          >
            {step.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReportPhase({
  last,
  heading,
  children,
}: {
  last: boolean;
  heading: string | null;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[16px_1fr] gap-x-2.5">
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "mt-2 size-[7px] shrink-0 rounded-full",
            heading ? "bg-foreground" : "bg-transparent",
          )}
        />
        {last ? null : <span className="mt-1 w-px flex-1 bg-foreground/16" />}
      </div>
      <div className="min-w-0 pb-1">{children}</div>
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
    <div className="work-activity-enter" data-work-intent={heading}>
      {live ? (
        <p className="px-0.5 pt-1 pb-0.5 text-2xs font-medium text-muted-foreground">{heading}</p>
      ) : (
        <WorkLogButton
          aria-expanded={open}
          onClick={toggle}
          label={<span className="block truncate text-sm font-medium">{heading}</span>}
        />
      )}
      {showTools
        ? condensedToolRuns(entries).map((run) => (
            <CondensedRunRow key={run.key} run={run} workspaceRoot={workspaceRoot} />
          ))
        : null}
    </div>
  );
}

function CondensedRunRow({
  run,
  workspaceRoot,
}: {
  run: CondensedToolRun;
  workspaceRoot: string | undefined;
}) {
  const gt = useGT();
  const [open, setOpen] = useState(false);
  const targets = condensedRunTargets(run, workspaceRoot);
  const allTargets = condensedRunTargetList(run, workspaceRoot);
  const diff = condensedRunDiff(run);
  const failed = condensedRunFailed(run);
  const passed = condensedRunPassed(run);
  const verb = runVerb(run, gt);
  return (
    <div data-work-run={run.action} data-work-entry-id={run.entries.at(-1)?.id}>
      <WorkLogButton
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        label={
          <span
            className={cn(
              "flex min-w-0 items-baseline gap-1.5 truncate",
              failed && "text-destructive",
            )}
          >
            <span
              className={cn(
                "shrink-0",
                !failed && !passed && "text-secondary-label",
                !failed && passed && "text-diff-addition-foreground",
              )}
            >
              {verb}
            </span>
            <RunTargets names={targets.names} more={targets.more} foreground={!failed} />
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
        <ul className="ps-1" data-work-run-targets>
          {allTargets.map((target) => (
            <li
              key={target}
              className="truncate px-0.5 py-0.5 font-mono text-xs text-muted-foreground"
            >
              {target}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function RunTargets({
  names,
  more,
  foreground,
}: {
  names: ReadonlyArray<string>;
  more: number;
  foreground: boolean;
}) {
  const gt = useGT();
  if (names.length === 0) return null;
  const extra = more === 0 ? null : gt`${{ count: more }} more`;
  return (
    <span className={cn("min-w-0 truncate font-mono text-xs", foreground && "text-foreground")}>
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
