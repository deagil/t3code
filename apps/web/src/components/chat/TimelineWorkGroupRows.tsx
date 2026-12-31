import { TimelinePendingApprovalRow } from "./TimelinePendingApprovalRow";
import {
  type WorkEntryIconName,
  toolGroupSummaryIconName,
  workEntryIconName,
} from "@t3tools/client-runtime/work-log/entry-icon";
import { WorkLogButton, WorkLogRow } from "./WorkLog";
import type { ToolActivityIcon } from "@t3tools/contracts/providerRuntime";
import type { WorktreeSetupSnapshot } from "@t3tools/contracts/worktreeSetup";
import { tickTextContent } from "~/lib/tickTextContent";
import { observeVisibleAnimation } from "../../lib/visibleAnimation";
import { T, useGT, useMessages, plural, part } from "gt-react";
import { memo, use, useLayoutEffect, useState, type ReactNode } from "react";
import { workEntryDisplayIndicatesToolFailure } from "../../session-logic";
import { ChevronDownIcon, ChevronRightIcon, Minimize2Icon, XIcon } from "lucide-react";
import { Button } from "../ui/button";
import {
  liveWorkEntryLabel,
  workEntryIsVisibleInGroup,
  type ChainNote,
  type MessagesTimelineRow,
} from "./MessagesTimeline.logic";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { Spinner } from "../ui/spinner";
import { WorktreeSetupCard } from "./WorktreeSetupCard";
import { cn } from "~/lib/utils";
import { textDirection, type TextDirection } from "~/textDirection";
import { type TimestampFormat } from "@t3tools/contracts/settings";
import { TimelineRowCtx, TimelineRowActivityCtx, type TimelineRow } from "./timelineRowContext";
import { ProviderStartingIcon } from "./ProviderStartingIcon";
import { toolKindOf, toolKindsOf } from "./toolBatches";
import { ToolTiles } from "./ToolTiles";
import { useHeldValue } from "./useHeldValue";
import { WorkActivityFeed } from "./TimelineWorkActivity";
import { visibleAssistantText } from "./thoughtSections";
import {
  LIVE_LABEL_HOLD_MS,
  LONG_RUNNING_STEP_MS,
  liveIntentGroup,
  workEntryHeading,
} from "./workActivity";
import { TimelineRowTimestamp, ActivityShimmerOverlay } from "./TimelineRowParts";
import {
  failedToolIconClassName,
  toolIconAcceptsTint,
  ToolActivityIconView,
} from "./TimelineToolActivityIcon";
import { SimpleWorkEntryRow } from "./TimelineWorkEntryRow";
import { formatWorkingTimerNow } from "./TimelineWorkGroupRows.logic";
import { useMcpServerIcon } from "./McpServerIconsContext";

export const WorkGroupSection = memo(function WorkGroupSection({
  anchorKey,
  groupedEntries,
  isExpandedToolGroup,
  notes = NO_NOTES,
  displayLabel,
  live = false,
}: {
  anchorKey: string;
  groupedEntries: Extract<MessagesTimelineRow, { kind: "work" }>["groupedEntries"];
  isExpandedToolGroup: boolean;
  notes?: ReadonlyArray<ChainNote> | undefined;
  displayLabel?: string | undefined;
  live?: boolean;
}) {
  const { workspaceRoot, routeThreadKey } = use(TimelineRowCtx);
  const gt = useGT();
  const nonEmptyEntries = groupedEntries.filter(
    (entry) => entry.itemType !== "reasoning" || workEntryIsVisibleInGroup(entry),
  );

  if (nonEmptyEntries.length === 0) return null;
  if (isExpandedToolGroup) {
    return (
      <WorkActivityFeed
        key={`${routeThreadKey}:${anchorKey}`}
        anchorKey={anchorKey}
        entries={nonEmptyEntries}
        notes={notes}
        live={live}
        workspaceRoot={workspaceRoot}
      />
    );
  }

  const rowEntries = nonEmptyEntries.filter(
    (entry) => entry.itemType !== "reasoning" && entry.itemType !== "todo_list",
  );
  if (rowEntries.length === 0) return null;
  return (
    <section aria-label={gt`Activity`}>
      {rowEntries.map((workEntry) => (
        <SimpleWorkEntryRow
          key={workEntry.id}
          inChain
          workEntry={workEntry}
          workspaceRoot={workspaceRoot}
          displayLabel={displayLabel}
          groupAnchorKey={anchorKey}
        />
      ))}
    </section>
  );
});

const NO_NOTES: ReadonlyArray<ChainNote> = [];

function WorkingTimer({ createdAt }: { createdAt: string }) {
  const m = useMessages();
  const { activeThreadEnvironmentId } = use(TimelineRowCtx);
  return (
    <span
      ref={tickTextContent(
        () => formatWorkingTimerNow(createdAt, activeThreadEnvironmentId, m),
        true,
      )}
      className="tabular-nums"
    />
  );
}

export function WorkDisclosure({
  expanded,
  loading,
  onToggle,
  agents,
  tiles,
  label,
}: {
  expanded: boolean;
  loading?: boolean;
  onToggle: () => void;
  agents: Extract<TimelineRow, { kind: "turn-fold" }>["agents"];
  tiles?: ReactNode;
  label: ReactNode;
}) {
  const gt = useGT();
  const count = agents?.running ?? 0;
  const Chevron = expanded ? ChevronDownIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      aria-expanded={expanded}
      data-scroll-anchor-ignore
      onClick={onToggle}
      aria-busy={loading}
      className="flex min-w-0 cursor-pointer select-none items-center gap-1 rounded-md px-1 text-sm leading-relaxed text-muted-foreground tabular-nums transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70"
    >
      {tiles ? <span className="me-1 flex shrink-0">{tiles}</span> : null}
      <span>
        {label}
        {!expanded && count > 0 ? (
          <>
            {" "}
            ·{" "}
            {gt`${plural({ count }, { one: part`${{ count }} active agent`, other: part`${{ count }} active agents` })}`}
          </>
        ) : null}
      </span>
      <Chevron className="size-3.5 shrink-0" />
    </button>
  );
}

export function WorkingTimelineRow({ row }: { row: Extract<TimelineRow, { kind: "working" }> }) {
  const { onToggleWorkGroup } = use(TimelineRowCtx);
  const { isCompacting, isPreparingWorktree, backgroundWorktreeSetup } =
    use(TimelineRowActivityCtx);
  if (row.tail && row.createdAt) {
    return (
      <div className="px-1 text-sm leading-relaxed text-muted-foreground select-none">
        <WorkingTimer createdAt={row.createdAt} />
      </div>
    );
  }
  const compacting = row.compacting === true || isCompacting;
  const shimmer = isPreparingWorktree || compacting;
  const label = isPreparingWorktree ? (
    <T>Setting up worktree…</T>
  ) : compacting ? (
    <CompactingLabel createdAt={row.createdAt} />
  ) : row.createdAt ? (
    <T>
      Working for <WorkingTimer createdAt={row.createdAt} />
    </T>
  ) : (
    <T>Working...</T>
  );
  const agents = row.agents;
  return (
    <div className="border-b border-border/60 pb-2 pt-1 select-none">
      <div
        className={cn(
          "flex min-w-0 gap-2 text-sm leading-relaxed text-muted-foreground tabular-nums",
          agents ? "min-h-6 items-center" : "h-6 items-baseline px-1",
        )}
      >
        {agents ? (
          <WorkDisclosure
            label={label}
            expanded={agents.expanded}
            agents={agents}
            onToggle={() => onToggleWorkGroup(agents.groupId, row.id)}
          />
        ) : (
          <span
            ref={shimmer ? observeVisibleAnimation : undefined}
            className="relative shrink-0 overflow-hidden whitespace-nowrap"
          >
            {label}
            {shimmer ? <ActivityShimmerOverlay>{label}</ActivityShimmerOverlay> : null}
          </span>
        )}
        {backgroundWorktreeSetup ? (
          <BackgroundWorktreeSetupChip snapshot={backgroundWorktreeSetup} />
        ) : null}
      </div>
    </div>
  );
}

function BackgroundWorktreeSetupChip({ snapshot }: { snapshot: WorktreeSetupSnapshot }) {
  const ctx = use(TimelineRowCtx);
  const gt = useGT();
  const terminalId = snapshot.setupScript?.terminalId ?? null;
  const openTerminal = ctx.onOpenWorktreeSetupTerminal;
  const onOpenTerminal = openTerminal && terminalId ? () => openTerminal(terminalId) : null;
  const scriptName = snapshot.setupScript?.name ?? gt`Setup script`;
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost-muted"
            size="micro"
            className="ml-auto min-w-0 shrink-0"
            aria-label={gt`Background setup is still running: ${{ scriptName }}. Show setup progress.`}
          />
        }
      >
        <Spinner className="size-3 shrink-0" />
        <span className="truncate">
          <T>Background setup</T>
        </span>
      </PopoverTrigger>
      <PopoverPopup side="bottom" align="end" width="lg" padding="compact">
        <WorktreeSetupCard
          environmentId={ctx.activeThreadEnvironmentId}
          snapshot={snapshot}
          embedded
          onCancel={null}
          onWorkLocally={null}
          onOpenTerminal={onOpenTerminal}
        />
      </PopoverPopup>
    </Popover>
  );
}

function WithElapsed({ tiles, children }: { tiles?: ReactNode; children: ReactNode }) {
  if (!tiles) return children;
  return (
    <span className="flex max-w-full min-w-0 items-center">
      <span className="flex shrink-0 px-0.5 py-1">{tiles}</span>
      <span className="min-w-0">{children}</span>
    </span>
  );
}

function CompactingLabel({ createdAt }: { createdAt: string | null }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Minimize2Icon aria-hidden="true" className="size-3" />
      {createdAt ? (
        <span>
          <T>
            Compacting for <WorkingTimer createdAt={createdAt} />
          </T>
        </span>
      ) : (
        <T>Compacting…</T>
      )}
    </span>
  );
}

export function ThinkingTimelineRow({ row }: { row: Extract<TimelineRow, { kind: "thinking" }> }) {
  const ctx = use(TimelineRowCtx);
  const gt = useGT();
  const m = useMessages();
  const {
    isCompacting,
    isPreparingWorktree,
    liveAnswerPreview,
    providerStartingLabel,
    providerStarting,
  } = use(TimelineRowActivityCtx);
  if (isPreparingWorktree || isCompacting) return <WorkLogRow label="" />;
  // A failed group keeps this disclosure while an approval waits, but nothing is thinking then.
  const live = ctx.pendingApprovals.size === 0;
  const label =
    (providerStartingLabel === null ? null : m(providerStartingLabel)) ??
    row.label ??
    liveAnswerPreview ??
    gt`Thinking`;
  const tiles = row.toolKinds && row.toolKinds.length > 0 ? row.toolKinds : null;
  const activity = (
    <WithElapsed
      tiles={
        tiles && (
          <ToolTiles
            kinds={tiles.filter((kind) => kind !== "message")}
            lifted={
              tiles.filter((kind) => kind !== "message").length > 1 && tiles.includes("think")
                ? "think"
                : null
            }
            live
          />
        )
      }
    >
      <LiveActivityRow
        label={label}
        dir={textDirection(label)}
        iconName={tiles ? undefined : row.label === undefined ? "brain" : "bot"}
        iconNode={
          providerStarting === null ? undefined : (
            <ProviderStartingIcon
              environmentId={ctx.activeThreadEnvironmentId ?? null}
              instanceId={providerStarting.instanceId}
              driver={providerStarting.driver}
            />
          )
        }
        active={live}
        shimmer={live}
      />
    </WithElapsed>
  );
  const { groupId } = row;
  if (groupId === undefined) return activity;
  return (
    <>
      <button
        type="button"
        className="group/live-work flex min-h-6 w-full max-w-full cursor-pointer items-center rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70"
        aria-expanded={row.expanded === true}
        onClick={() => ctx.onToggleWorkGroup(groupId, row.id)}
      >
        {activity}
      </button>
      {row.message && !row.expanded ? <LiveMessage message={row.message} /> : null}
    </>
  );
}

function LiveActivityRow({
  label,
  dir,
  iconName,
  iconNode,
  toolIcon,
  failed = false,
  active = false,
  shimmer = false,
}: {
  label: ReactNode;
  /** The direction of a label the agent wrote. */
  dir?: TextDirection | undefined;
  iconName?: WorkEntryIconName | undefined;
  /** Replaces the named icon. */
  iconNode?: ReactNode;
  toolIcon?: ToolActivityIcon | undefined;
  failed?: boolean;
  active?: boolean;
  shimmer?: boolean;
}) {
  const animated = active && !failed;
  const showShimmer = animated && shimmer;
  return (
    <div
      ref={animated ? observeVisibleAnimation : undefined}
      className="relative min-h-6 w-fit max-w-full min-w-0 overflow-hidden rounded-md text-sm leading-relaxed"
    >
      <LiveActivityContent
        label={label}
        dir={dir}
        iconName={iconName}
        iconNode={iconNode}
        toolIcon={toolIcon}
        failed={failed}
        announceFailure={failed}
        active={animated && !shimmer}
      />
      {showShimmer ? (
        <ActivityShimmerOverlay>
          <LiveActivityContent
            label={label}
            dir={dir}
            iconName={iconName}
            iconNode={iconNode}
            toolIcon={toolIcon}
            highlighted
          />
        </ActivityShimmerOverlay>
      ) : null}
    </div>
  );
}

function LiveActivityContent({
  label,
  dir,
  iconName,
  iconNode,
  toolIcon,
  failed = false,
  announceFailure = false,
  active = false,
  highlighted = false,
}: {
  label: ReactNode;
  dir?: TextDirection | undefined;
  iconName: WorkEntryIconName | undefined;
  iconNode?: ReactNode;
  toolIcon?: ToolActivityIcon | undefined;
  failed?: boolean;
  announceFailure?: boolean;
  active?: boolean;
  highlighted?: boolean;
}) {
  const gt = useGT();
  const showTrailingFailureMark =
    failed && iconName !== undefined && !toolIconAcceptsTint(toolIcon);

  return (
    <WorkLogRow
      icon={
        iconName ? (
          <span
            className={cn(
              "flex size-4 items-center justify-center",
              failed
                ? failedToolIconClassName
                : highlighted
                  ? "text-foreground"
                  : "text-icon-muted",
            )}
            role={announceFailure ? "img" : undefined}
            aria-label={announceFailure ? gt`Tool call failed` : undefined}
          >
            {iconNode ? (
              <span className={cn("flex", !highlighted && "opacity-70")}>{iconNode}</span>
            ) : (
              <ToolActivityIconView
                icon={toolIcon}
                fallbackName={iconName}
                className="block size-4 shrink-0 stroke-2"
                muted={!highlighted}
              />
            )}
          </span>
        ) : null
      }
      label={
        <span
          className={cn(
            "block truncate",
            highlighted && "text-foreground",
            active && "live-tool-shine relative",
          )}
          dir={dir}
        >
          {label}
          {active ? (
            <ActivityShimmerOverlay className="truncate">{label}</ActivityShimmerOverlay>
          ) : null}
        </span>
      }
      trailing={
        showTrailingFailureMark ? (
          <XIcon aria-hidden className={cn("size-3 shrink-0", failedToolIconClassName)} />
        ) : null
      }
    />
  );
}

/** What the agent last said, as ordinary text under the live line. */
function LiveMessage({ message }: { message: ChainNote["message"] }) {
  const line = visibleAssistantText(message.text)
    .split("\n")
    .find((part) => part.trim() !== "")
    ?.trim();
  if (!line) return null;
  return (
    <p className="truncate py-1 text-sm text-muted-foreground" data-live-message>
      {line}
    </p>
  );
}

export function LiveWorkEntryTimelineRow({
  row,
}: {
  row: Extract<TimelineRow, { kind: "work-live" }>;
}) {
  const ctx = use(TimelineRowCtx);
  const serverIcon = useMcpServerIcon(row.entry.toolSource?.key);
  const gt = useGT();
  const m = useMessages();
  const label = liveWorkEntryLabel(row.entry, ctx.workspaceRoot, row.active, m, ctx.windowsHost);

  const item = row.entry.projectedItem?.item;
  const pendingApproval =
    item?.type === "approval_request" ? ctx.pendingApprovals.get(item.requestId) : undefined;

  const failed = workEntryDisplayIndicatesToolFailure(row.entry);
  const intent = liveIntentGroup(row.groupedEntries, row.notes ?? [], m);
  const thinkingFallback =
    row.entry.itemType === "reasoning"
      ? (workEntryHeading(row.entry) ?? (row.active ? gt`Thinking` : gt`Thought`))
      : label;
  const heading = row.writingReply ? gt`Writing the reply` : intent?.heading || thinkingFallback;
  const kinds = toolKindsOf(row.groupedEntries);
  const showTiles = kinds.some((kind) => kind !== "other");
  const heldHeading = useHeldValue(
    heading,
    row.writingReply ? "writing-reply" : (intent?.key ?? heading),
    LIVE_LABEL_HOLD_MS,
  );
  const shownHeading =
    row.writingReply ||
    (intent !== undefined && (heldHeading === gt`Thinking` || heldHeading === gt`Thought`))
      ? heading
      : heldHeading;
  const lifted = row.active ? toolKindOf(row.entry) : null;
  if (pendingApproval) return <TimelinePendingApprovalRow approval={pendingApproval} />;

  return (
    <>
      <button
        type="button"
        className={cn(
          "group/live-work flex w-full max-w-full cursor-pointer rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
          "min-h-6 flex-col items-start",
        )}
        aria-label={failed ? gt`${{ label: shownHeading }}, tool call failed` : undefined}
        aria-expanded={row.expanded}
        onClick={() => ctx.onToggleWorkGroup(row.groupId, row.id)}
      >
        <WithElapsed tiles={showTiles && <ToolTiles kinds={kinds} lifted={lifted} live />}>
          <span className="flex min-w-0 items-center gap-1">
            <LiveActivityRow
              label={shownHeading}
              iconName={showTiles ? undefined : workEntryIconName(row.entry)}
              toolIcon={row.entry.toolIcon ?? row.entry.toolSource?.icon ?? serverIcon}
              failed={failed}
              active={row.active}
              shimmer={row.active && !failed}
            />
            {row.active ? <LongRunningElapsed createdAt={row.entry.createdAt} /> : null}
            <ChevronRightIcon
              aria-hidden
              className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/live-work:opacity-100 group-focus-visible/live-work:opacity-100"
            />
          </span>
        </WithElapsed>
      </button>
      {row.message && !row.expanded ? <LiveMessage message={row.message} /> : null}
    </>
  );
}

function LongRunningElapsed({ createdAt }: { createdAt: string }) {
  const [visible, setVisible] = useState(
    () => Date.now() - Date.parse(createdAt) >= LONG_RUNNING_STEP_MS,
  );
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reveals the step timer once the call has run long enough to read
  useLayoutEffect(() => {
    if (visible) return;
    const wait = Math.max(0, LONG_RUNNING_STEP_MS - (Date.now() - Date.parse(createdAt)));
    const timer = setTimeout(() => setVisible(true), wait);
    return () => clearTimeout(timer);
  }, [createdAt, visible]);
  if (!visible) return null;
  return (
    <span className="shrink-0 text-sm leading-relaxed text-muted-foreground">
      · <WorkingTimer createdAt={createdAt} />
    </span>
  );
}

export function WorkGroupToggleTimelineRow({
  row,
}: {
  row: Extract<TimelineRow, { kind: "work-toggle" }>;
}) {
  const ctx = use(TimelineRowCtx);
  const serverIcon = useMcpServerIcon(row.toolSourceKey);
  return (
    <WorkGroupHeader
      label={row.summary}
      iconName={row.toolSurface ?? toolGroupSummaryIconName(row.summaryKind)}
      toolIcon={row.toolIcon ?? serverIcon}
      tiles={
        row.toolKinds?.some((kind) => kind !== "other") ? (
          <ToolTiles kinds={row.toolKinds} />
        ) : undefined
      }
      failed={row.hasFailure}
      expanded={row.expanded}
      createdAt={row.createdAt}
      timestampFormat={ctx.timestampFormat}
      onToggle={() => ctx.onToggleWorkGroup(row.groupId, row.id)}
    />
  );
}

function WorkGroupHeader(props: {
  label: string;
  iconName: WorkEntryIconName;
  toolIcon?: ToolActivityIcon | undefined;
  tiles?: ReactNode;
  failed?: boolean | undefined;
  expanded: boolean;
  createdAt: string;
  timestampFormat: TimestampFormat;
  onToggle: () => void;
}) {
  const gt = useGT();
  return (
    <WorkLogButton
      aria-label={props.failed ? gt`${{ label: props.label }}, tool call failed` : props.label}
      aria-expanded={props.expanded}
      onClick={props.onToggle}
      icon={
        props.tiles ?? (
          <ToolActivityIconView
            icon={props.toolIcon}
            fallbackName={props.iconName}
            className="size-4 shrink-0 stroke-2 text-icon-muted"
            muted
          />
        )
      }
      label={<span className="block truncate">{props.label}</span>}
      trailing={
        <TimelineRowTimestamp createdAt={props.createdAt} timestampFormat={props.timestampFormat} />
      }
    />
  );
}
