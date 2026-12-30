import { TimelinePendingApprovalRow } from "./TimelinePendingApprovalRow";
import {
  type WorkEntryIconName,
  toolGroupSummaryIconName,
  workEntryIconName,
} from "@t3tools/client-runtime/work-log/entry-icon";
import { WorkLogButton, WorkLogList, WorkLogRow } from "./WorkLog";
import type { ToolActivityIcon } from "@t3tools/contracts/providerRuntime";
import type { WorktreeSetupSnapshot } from "@t3tools/contracts/worktreeSetup";
import {
  resolveViewedImageAsset,
  workEntriesViewedImagePaths,
} from "@t3tools/client-runtime/work-log/presentation";
import { resolveWorkGroupScrollAnchor } from "@t3tools/client-runtime/work-log/scroll-anchor";
import { useAssetUrls } from "~/assets/assetUrls";
import { useStableCallback } from "~/hooks/useStableCallback";
import { observeResize } from "~/lib/observeResize";
import { tickTextContent } from "~/lib/tickTextContent";
import { observeVisibleAnimation } from "../../lib/visibleAnimation";
import { T, useGT, useLocale, useMessages, plural, part } from "gt-react";
import { memo, use, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { LegendList, useSyncLayout, type LegendListRef } from "@legendapp/list/react";
import { summarizeToolGroup, toolGroupAction } from "@t3tools/client-runtime/work-log/presentation";
import { workEntryDisplayIndicatesToolFailure } from "../../session-logic";
import ChatMarkdown from "../ChatMarkdown";
import { assetMediaActionsSource } from "./ChatMarkdownMedia";
import { ChevronDownIcon, ChevronRightIcon, Minimize2Icon, XIcon } from "lucide-react";
import { Button } from "../ui/button";
import { getVirtualizedScrollFadeClassName } from "../ui/scroll-area";
import {
  liveWorkEntryLabel,
  resolveWorkGroupScrollIndex,
  shouldFollowWorkGroupAppend,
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
import {
  TimelineRowCtx,
  TimelineRowActivityCtx,
  WorkGroupViewCtx,
  type WorkGroupViewedImage,
  type TimelineWorkEntry,
  type TimelineRow,
} from "./timelineRowContext";
import { ProviderStartingIcon } from "./ProviderStartingIcon";
import {
  batchHeadlineEntries,
  batchToolCalls,
  toolKindOf,
  toolKindsOf,
  toolTargetFileName,
  type ToolBatch,
  type ToolKind,
} from "./toolBatches";
import { ToolTiles } from "./ToolTiles";
import { thoughtSections, type ThoughtSection } from "./thoughtSections";
import { useHeldValue } from "./useHeldValue";
import { TimelineRowTimestamp, ActivityShimmerOverlay } from "./TimelineRowParts";
import {
  failedToolIconClassName,
  toolIconAcceptsTint,
  ToolActivityIconView,
} from "./TimelineToolActivityIcon";
import {
  useThreadReadTarget,
  threadReadLabel,
  ThreadReadLabel,
  ReasoningTraceContent,
  SimpleWorkEntryRow,
} from "./TimelineWorkEntryRow";
import { formatWorkingTimerNow } from "./TimelineWorkGroupRows.logic";
import { useMcpServerIcon } from "./McpServerIconsContext";

export const WorkGroupSection = memo(function WorkGroupSection({
  anchorKey,
  groupedEntries,
  isExpandedToolGroup,
  notes = NO_NOTES,
  displayLabel,
}: {
  anchorKey: string;
  groupedEntries: Extract<MessagesTimelineRow, { kind: "work" }>["groupedEntries"];
  isExpandedToolGroup: boolean;
  notes?: ReadonlyArray<ChainNote> | undefined;
  displayLabel?: string | undefined;
}) {
  const { workspaceRoot, routeThreadKey } = use(TimelineRowCtx);
  const gt = useGT();
  const nonEmptyEntries = groupedEntries.filter(
    (entry) => entry.itemType !== "reasoning" || workEntryIsVisibleInGroup(entry),
  );

  if (nonEmptyEntries.length === 0) return null;
  const thoughtsOnly = nonEmptyEntries.every((entry) => entry.itemType === "reasoning");
  if (isExpandedToolGroup && thoughtsOnly && notes.length === 0) {
    return <ReasoningTraceContent entries={nonEmptyEntries} />;
  }
  if (isExpandedToolGroup) {
    const steps = chainSteps(nonEmptyEntries, notes);
    // A few calls read better as a plain list than as groups of one.
    if (steps.length > 1 && (notes.length > 0 || nonEmptyEntries.length > 3)) {
      return (
        <ToolChain
          key={`${routeThreadKey}:${anchorKey}`}
          anchorKey={anchorKey}
          steps={steps}
          workspaceRoot={workspaceRoot}
        />
      );
    }
    return (
      <ExpandedWorkGroupEntries
        key={`${routeThreadKey}:${anchorKey}`}
        anchorKey={anchorKey}
        entries={nonEmptyEntries}
        groupedEntries={groupedEntries}
        workspaceRoot={workspaceRoot}
      />
    );
  }

  return (
    <section aria-label={gt`Activity`}>
      {nonEmptyEntries.map((workEntry) => (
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

type ChainStep =
  | { readonly kind: "calls"; readonly batch: ToolBatch }
  | { readonly kind: "message"; readonly note: ChainNote };

function chainSteps(
  entries: ReadonlyArray<TimelineWorkEntry>,
  notes: ReadonlyArray<ChainNote>,
): ChainStep[] {
  const steps: ChainStep[] = [];
  let run: TimelineWorkEntry[] = [];
  const flush = () => {
    for (const batch of batchToolCalls(run)) steps.push({ kind: "calls", batch });
    run = [];
  };
  for (const entry of entries) {
    for (const note of notes) {
      if (note.beforeEntryId !== entry.id) continue;
      flush();
      steps.push({ kind: "message", note });
    }
    run.push(entry);
  }
  flush();
  return steps;
}

function formatOffset(fromIso: string, toIso: string) {
  const seconds = Math.max(0, Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 1000));
  const minutes = Math.floor(seconds / 60);
  const tail = String(seconds % 60).padStart(2, "0");
  return minutes < 60
    ? `${minutes}:${tail}`
    : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${tail}`;
}

/** The first line of what was said, without its markdown, to name its step. */
function stepTitle(text: string) {
  return (
    text
      .split("\n")
      .map((line) =>
        line
          .replace(/^\s*(#{1,6}|>|[-*+])\s+/, "")
          .replace(/[*_`]/g, "")
          .trim(),
      )
      .find(Boolean) ?? ""
  );
}

function ToolChain({
  anchorKey,
  steps,
  workspaceRoot,
}: {
  anchorKey: string;
  steps: ReadonlyArray<ChainStep>;
  workspaceRoot: string | undefined;
}) {
  const times = steps.map((step) =>
    step.kind === "calls" ? step.batch.entries[0]!.createdAt : step.note.message.createdAt,
  );
  return (
    <div>
      {steps.map((step, index) =>
        step.kind === "calls" ? (
          <ToolCallsStep
            key={step.batch.key}
            anchorKey={anchorKey}
            batch={step.batch}
            offset={formatOffset(times[0]!, times[index]!)}
            workspaceRoot={workspaceRoot}
          />
        ) : (
          <ChainMessageRow
            key={step.note.message.id}
            anchorKey={anchorKey}
            message={step.note.message}
            offset={formatOffset(times[0]!, times[index]!)}
          />
        ),
      )}
    </div>
  );
}

function ToolCallsStep(props: {
  anchorKey: string;
  batch: ToolBatch;
  offset: string;
  workspaceRoot: string | undefined;
}) {
  const { anchorKey, batch, offset } = props;
  // Text left on the server has no heading to show until its step is opened.
  const sections =
    batch.group === "think" && batch.entries.every((entry) => entry.detail?.trim())
      ? batch.entries.flatMap((entry) =>
          thoughtSections(entry.detail ?? "").map((section, index) => ({
            key: `${entry.id}:${index}`,
            section,
          })),
        )
      : [];
  if (sections.length === 0) return <ToolBatchRow {...props} />;
  return sections.map(({ key, section }, index) => (
    <ChainThoughtRow
      key={key}
      anchorKey={anchorKey}
      stepKey={key}
      section={section}
      offset={index === 0 ? offset : ""}
    />
  ));
}

function useStepDisclosure(anchorKey: string, stepKey: string, onOpen?: () => void) {
  const { workGroupViewState, onToggleWorkEntry } = use(TimelineRowCtx);
  const syncLayout = useSyncLayout();
  const stateKey = `${anchorKey}:${stepKey}`;
  const [open, setOpen] = useState(() => workGroupViewState.expandedEntries.has(stateKey));
  const toggle = () => {
    onToggleWorkEntry(anchorKey);
    if (open) workGroupViewState.expandedEntries.delete(stateKey);
    else {
      workGroupViewState.expandedEntries.add(stateKey);
      onOpen?.();
    }
    setOpen(!open);
    syncLayout();
  };
  return { open, toggle, stateKey };
}

function StepOffset({ offset }: { offset: string }) {
  return <span className="text-xs text-muted-foreground tabular-nums">{offset}</span>;
}

/** A thought under its own heading, opening onto the rest of it. */
function ChainThoughtRow({
  anchorKey,
  stepKey,
  section,
  offset,
}: {
  anchorKey: string;
  stepKey: string;
  section: ThoughtSection;
  offset: string;
}) {
  const ctx = use(TimelineRowCtx);
  const { open, toggle } = useStepDisclosure(anchorKey, stepKey);
  return (
    <div data-tool-batch="think">
      <WorkLogButton
        aria-expanded={section.body ? open : undefined}
        onClick={section.body ? toggle : undefined}
        icon={<ToolTiles kinds={["think"]} />}
        label={<span className="block truncate">{section.title}</span>}
        trailing={<StepOffset offset={offset} />}
      />
      {open && section.body ? (
        <div className="ps-7 pb-1">
          <ChatMarkdown
            text={section.body}
            cwd={ctx.markdownCwd}
            threadRef={ctx.threadRef ?? undefined}
            skills={ctx.skills}
            onImageExpand={ctx.onImageExpand}
            lineBreaks
          />
        </div>
      ) : null}
    </div>
  );
}

function ToolBatchRow({
  anchorKey,
  batch,
  offset,
  workspaceRoot,
}: {
  anchorKey: string;
  batch: ToolBatch;
  offset: string;
  workspaceRoot: string | undefined;
}) {
  const { workGroupViewState } = use(TimelineRowCtx);
  const gt = useGT();
  const m = useMessages();
  const locale = useLocale();
  // A step of one call opens straight onto what it did.
  const { open, toggle, stateKey } = useStepDisclosure(anchorKey, batch.key, () => {
    if (batch.entries.length === 1) workGroupViewState.expandedEntries.add(batch.entries[0]!.id);
  });
  const thoughts = batch.group === "think";
  const label = thoughts
    ? stepTitle(batch.entries[0]!.detail ?? "") || gt`Thought`
    : summarizeToolGroup(batchHeadlineEntries(batch), m, locale).summary;
  const failed = batch.entries.filter(workEntryDisplayIndicatesToolFailure).length;
  return (
    <div data-tool-batch={batch.group}>
      <WorkLogButton
        aria-expanded={open}
        onClick={toggle}
        icon={
          <ToolTiles
            kinds={thoughts ? ["think"] : toolKindsOf(batchHeadlineEntries(batch)).slice(0, 1)}
          />
        }
        label={
          <span className="block truncate">
            {label}
            {failed > 0 ? (
              <span className={failedToolIconClassName}> · {gt`${{ count: failed }} failed`}</span>
            ) : null}
          </span>
        }
        trailing={<StepOffset offset={offset} />}
      />
      {open ? (
        <div className="ps-7">
          {thoughts ? (
            <ReasoningTraceContent entries={batch.entries} />
          ) : (
            <ExpandedWorkGroupEntries
              anchorKey={anchorKey}
              scrollKey={stateKey}
              bare
              entries={batch.entries}
              groupedEntries={batch.entries}
              workspaceRoot={workspaceRoot}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}

function ChainMessageRow({
  anchorKey,
  message,
  offset,
}: {
  anchorKey: string;
  message: ChainNote["message"];
  offset: string;
}) {
  const ctx = use(TimelineRowCtx);
  const { open, toggle } = useStepDisclosure(anchorKey, message.id);
  return (
    <div data-tool-batch="message">
      <WorkLogButton
        aria-expanded={open}
        onClick={toggle}
        icon={<ToolTiles kinds={["message"]} />}
        label={<span className="block truncate">{stepTitle(message.text)}</span>}
        trailing={<StepOffset offset={offset} />}
      />
      {open ? (
        <div className="ps-7 pb-1">
          <ChatMarkdown
            text={message.text}
            cwd={ctx.markdownCwd}
            threadRef={ctx.threadRef ?? undefined}
            skills={ctx.skills}
            onImageExpand={ctx.onImageExpand}
            lineBreaks
          />
        </div>
      ) : null}
    </div>
  );
}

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

const groupedWorkEntryHeight = 28;
const workGroupOverflowAllowance = 2 * groupedWorkEntryHeight;
const workGroupOverflowAllowanceVar = "--work-group-overflow-allowance";

// The thumbnail strip below the group is its own virtualized row, so the gallery an expanded
// entry opens is built from the same entries rather than from the strip's mounted images.
function useWorkGroupViewedImages(
  groupedEntries: ReadonlyArray<TimelineWorkEntry>,
): ReadonlyArray<WorkGroupViewedImage> {
  const { threadRef, workspaceRoot, activeThreadEnvironmentId } = use(TimelineRowCtx);
  const gt = useGT();
  const fallbackName = gt({ context: "fallback name of an image without alt text" })`image`;
  const viewed = threadRef
    ? workEntriesViewedImagePaths(groupedEntries).flatMap((path) => {
        const asset = resolveViewedImageAsset(path, {
          threadId: threadRef.threadId,
          workspaceRoot,
        });
        return asset ? [{ path, asset }] : [];
      })
    : [];
  const environmentId = threadRef?.environmentId ?? activeThreadEnvironmentId;
  const urls = useAssetUrls(
    environmentId,
    viewed.map(({ asset }) => asset.resource),
  );
  return viewed.map(({ path, asset }, index) => {
    const url = urls[index];
    if (!url) return { path, item: null };
    const src = url + asset.srcFragment;
    const name = asset.alt.trim() || fallbackName;
    return {
      path,
      item: {
        src,
        name,
        actionsSource: assetMediaActionsSource({
          environmentId,
          resource: asset.resource,
          kind: "image",
          name: asset.alt || fallbackName,
          src,
          workspaceRoot,
        }),
      },
    };
  });
}

function ExpandedWorkGroupEntries({
  anchorKey,
  scrollKey = anchorKey,
  bare = false,
  entries,
  groupedEntries,
  workspaceRoot,
}: {
  anchorKey: string;
  /** Where this list's own scroll position is kept, when a row holds more than one. */
  scrollKey?: string;
  bare?: boolean;
  entries: TimelineWorkEntry[];
  groupedEntries: ReadonlyArray<TimelineWorkEntry>;
  workspaceRoot: string | undefined;
}) {
  const { workGroupViewState: viewState, onToggleWorkEntry } = use(TimelineRowCtx);
  const gt = useGT();
  const [initialScrollIndex] = useState(() =>
    resolveWorkGroupScrollIndex(entries, viewState.scrollPositions.get(scrollKey)),
  );
  const [restoringPosition, setRestoringPosition] = useState(initialScrollIndex !== undefined);
  const listRef = useRef<LegendListRef>(null);
  const [expandedContentHeight, setExpandedContentHeight] = useState(0);
  const [fades, setFades] = useState({ top: false, bottom: false, viewportHeight: 0 });
  const [appendState, setAppendState] = useState({ entries, follow: false });
  // Capture the pre-change edge once per incoming array, before new layout
  // metrics arrive. Edge/viewport changes never turn a status update into a follow.
  if (appendState.entries !== entries) {
    setAppendState({
      entries,
      follow:
        fades.viewportHeight > 0 &&
        shouldFollowWorkGroupAppend(appendState.entries, entries, fades.bottom ? Infinity : 0),
    });
  }

  const viewedImages = useWorkGroupViewedImages(groupedEntries);
  const groupView = {
    state: viewState,
    viewedImages,
    onToggleEntry: () => onToggleWorkEntry(anchorKey),
  };
  const updateScrollFades = useStableCallback(() => {
    const element = listRef.current?.getScrollableNode();
    if (!element) return;
    const distanceFromEnd = element.scrollHeight - element.clientHeight - element.scrollTop;
    const viewportHeight = element.clientHeight;
    const top = element.scrollTop > 1;
    const bottom = distanceFromEnd > 1;
    setFades((previous) =>
      previous.top === top &&
      previous.bottom === bottom &&
      previous.viewportHeight === viewportHeight
        ? previous
        : { top, bottom, viewportHeight },
    );
  });

  const handleScroll = () => {
    const state = listRef.current?.getState();
    const position = state && resolveWorkGroupScrollAnchor(state);
    if (position) {
      viewState.scrollPositions.set(scrollKey, {
        entryId: position.rowId,
        offset: position.offsetWithinRow,
      });
    }
    updateScrollFades();
  };

  const handleLoad = () => {
    const list = listRef.current;
    const element = list?.getScrollableNode();
    if (initialScrollIndex && list && element) {
      // Bootstrap can report the restored target before the DOM has applied it.
      // Reconcile once at load, before releasing the measured anchor row.
      const offset = Math.max(
        0,
        Math.min(list.getState().scroll, element.scrollHeight - element.clientHeight),
      );
      if (Math.abs(element.scrollTop - offset) > 1) {
        void list.scrollToOffset({ offset, animated: false });
      }
    }
    setRestoringPosition(false);
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- measures the list and its content to set the height limit and scroll fades
  useLayoutEffect(() => {
    const element = listRef.current?.getScrollableNode();
    if (!element) return;
    let hasAllowance = false;
    const setAllowance = (allowed: boolean) => {
      hasAllowance = allowed;
      element.style.setProperty(
        workGroupOverflowAllowanceVar,
        `${allowed ? workGroupOverflowAllowance : 0}px`,
      );
    };
    const overflow = () => element.scrollHeight - element.clientHeight;
    const updateLayout = () => {
      // Fractional zoom can round scrollHeight 1px above clientHeight on content that fits.
      if (!hasAllowance && overflow() <= workGroupOverflowAllowance - 1) setAllowance(true);
      // Content can measure taller with the allowance than without it, so it is checked once
      // applied; otherwise each resize it causes would undo it and the list would never settle.
      if (hasAllowance && overflow() > 1) setAllowance(false);
      updateScrollFades();
    };
    updateLayout();
    const content = element.firstElementChild;
    return observeResize(content ? [element, content] : element, updateLayout);
  }, [updateScrollFades]);

  const renderEntry = ({ item }: { item: TimelineWorkEntry }) => (
    <div className="min-h-7">
      <SimpleWorkEntryRow
        key={item.id}
        bare={bare}
        workEntry={item}
        workspaceRoot={workspaceRoot}
      />
    </div>
  );

  const updateExpandedContentHeight = () => {
    const state = listRef.current?.getState();
    let height = 0;
    for (const entryId of viewState.expandedEntries) {
      if (state?.indexByKey(entryId) === undefined) continue;
      height += Math.max(
        0,
        (state.sizes.get(entryId) ?? groupedWorkEntryHeight) - groupedWorkEntryHeight,
      );
    }
    setExpandedContentHeight(height);
  };

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reads expanded row sizes from LegendList's measured state after layout
  useLayoutEffect(updateExpandedContentHeight, [entries, updateExpandedContentHeight]);

  return (
    <WorkGroupViewCtx value={groupView}>
      <WorkLogList>
        <LegendList
          ref={listRef}
          data={entries}
          extraData={workspaceRoot}
          keyExtractor={workEntryKey}
          renderItem={renderEntry}
          estimatedItemSize={groupedWorkEntryHeight}
          drawDistance={240}
          recycleItems
          {...(initialScrollIndex ? { initialScrollIndex } : {})}
          maintainScrollAtEnd={
            appendState.follow ? { animated: false, on: { dataChange: true } } : false
          }
          maintainScrollAtEndThreshold={1 / Math.max(1, fades.viewportHeight)}
          // Measure the restored row even when an intra-row offset puts its
          // estimated bounds outside the list's small bootstrap render window.
          {...(restoringPosition && initialScrollIndex
            ? { alwaysRender: { indices: [initialScrollIndex.index] } }
            : {})}
          maintainVisibleContentPosition
          onLoad={handleLoad}
          onScroll={handleScroll}
          onLayout={updateScrollFades}
          onItemSizeChanged={updateExpandedContentHeight}
          tabIndex={0}
          role="region"
          aria-label={gt`Tool calls`}
          aria-keyshortcuts="Space Shift+Space"
          data-tool-group-scroll
          style={{
            maxHeight: `calc(min(18rem, 50dvh) + ${expandedContentHeight}px + var(${workGroupOverflowAllowanceVar}, 0px))`,
          }}
          className={cn(
            "scrollbar-gutter-stable scroll-py-6 overflow-x-hidden rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
            getVirtualizedScrollFadeClassName(fades),
          )}
        />
      </WorkLogList>
    </WorkGroupViewCtx>
  );
}

const workEntryKey = (entry: TimelineWorkEntry) => entry.id;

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

/** The turn's elapsed time, kept beside its live step and outside the step's shimmer. */
function WithElapsed({
  startedAt,
  tiles,
  children,
}: {
  startedAt: string | undefined;
  tiles?: ReactNode;
  children: ReactNode;
}) {
  if (!startedAt && !tiles) return children;
  return (
    <span className="flex max-w-full min-w-0 items-center">
      {tiles ? <span className="flex shrink-0 px-0.5 py-1">{tiles}</span> : null}
      <span className="min-w-0">{children}</span>
      {startedAt ? (
        <span className="shrink-0 ps-0.5 text-sm leading-relaxed text-muted-foreground">
          · <WorkingTimer createdAt={startedAt} />
        </span>
      ) : null}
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
      startedAt={row.startedAt}
      tiles={
        tiles && <ToolTiles kinds={tiles} lifted={tiles.includes("think") ? "think" : null} live />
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
  const ctx = use(TimelineRowCtx);
  return (
    <div className="py-1" data-live-message>
      <ChatMarkdown
        text={message.text}
        cwd={ctx.markdownCwd}
        threadRef={ctx.threadRef ?? undefined}
        skills={ctx.skills}
        onImageExpand={ctx.onImageExpand}
        lineBreaks
      />
    </div>
  );
}

/** Most calls finish in under a second, too fast to read a label that follows each one. */
const LABEL_HOLD_MS = 1500;

export function LiveWorkEntryTimelineRow({
  row,
}: {
  row: Extract<TimelineRow, { kind: "work-live" }>;
}) {
  const ctx = use(TimelineRowCtx);
  const serverIcon = useMcpServerIcon(row.entry.toolSource?.key);
  const gt = useGT();
  const m = useMessages();
  const threadTarget = useThreadReadTarget(
    row.entry,
    ctx.activeThreadEnvironmentId,
    ctx.threadRef !== null,
  );
  const label = liveWorkEntryLabel(row.entry, ctx.workspaceRoot, row.active, m, ctx.windowsHost);
  const threadLabel = threadReadLabel(label, row.entry, threadTarget, m);

  const item = row.entry.projectedItem?.item;
  const pendingApproval =
    item?.type === "approval_request" ? ctx.pendingApprovals.get(item.requestId) : undefined;

  const failed = workEntryDisplayIndicatesToolFailure(row.entry);
  const isThought = row.entry.itemType === "reasoning";
  const action = toolGroupAction(row.entry);
  const fileName =
    row.active && !failed && (action === "read" || action === "edit")
      ? toolTargetFileName(row.entry)
      : undefined;
  const fileLabel = !fileName
    ? null
    : action === "read"
      ? gt`Reading ${{ file: fileName }}`
      : gt`Editing ${{ file: fileName }}`;
  const kinds: ToolKind[] = toolKindsOf(row.groupedEntries);
  if (row.notes) kinds.push("message");
  // A group of one integration's calls keeps that integration's own icon.
  const showTiles = kinds.some((kind) => kind !== "other");
  const stepLabel = isThought ? (
    row.active ? (
      gt`Thinking`
    ) : (
      gt`Thought`
    )
  ) : threadLabel ? (
    <ThreadReadLabel label={threadLabel} linked={false} />
  ) : (
    (fileLabel ?? label)
  );
  const step = useHeldValue<{ label: ReactNode; kind: ToolKind | null }>(
    { label: stepLabel, kind: toolKindOf(row.entry) },
    `${row.entry.id}:${row.active}:${failed}:${isThought ? "" : (fileLabel ?? label)}`,
    LABEL_HOLD_MS,
  );
  if (pendingApproval) return <TimelinePendingApprovalRow approval={pendingApproval} />;

  return (
    <>
      <button
        type="button"
        className={cn(
          "group/live-work flex w-full max-w-full cursor-pointer rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
          "min-h-6 flex-col items-start",
        )}
        aria-label={
          failed ? gt`${{ label: threadLabel?.text ?? label }}, tool call failed` : undefined
        }
        aria-expanded={row.expanded}
        onClick={() => ctx.onToggleWorkGroup(row.groupId, row.id)}
      >
        <WithElapsed
          startedAt={row.startedAt}
          tiles={
            showTiles && <ToolTiles kinds={kinds} lifted={row.active ? step.kind : null} live />
          }
        >
          <LiveActivityRow
            label={step.label}
            iconName={showTiles ? undefined : workEntryIconName(row.entry)}
            toolIcon={row.entry.toolIcon ?? row.entry.toolSource?.icon ?? serverIcon}
            failed={failed}
            active={row.active}
          />
        </WithElapsed>
      </button>
      {row.message && !row.expanded ? <LiveMessage message={row.message} /> : null}
    </>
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
