import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import { useGT } from "gt-react";
import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import { cn } from "~/lib/utils";
import { useEnvironmentModelPreferences } from "~/hooks/useSettings";
import { shortcutLabelForCommand } from "../../keybindings";
import { registerModelPickerContent } from "../../modelPickerVisibility";
import { useOwnerWindow } from "../../lib/ownerWindow";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { ComposerControl } from "./ComposerControl";
import { ComposerModelPicker } from "./ComposerFooterControls";
import { takeOpenTarget, useComposerMenuProps } from "./composerEventScope";
import { FastBolt } from "./EffortGlyph";
import { resolveModelPickerSelectedModel } from "./ModelPickerContent";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";
import { getDisplayModelName, getTriggerDisplayModelName } from "./providerIconUtils";
import { useComposerDraftStore, type ComposerThreadTarget } from "../../composerDraftStore";
import { useApplyThreadModelPick } from "./useApplyThreadModelPick";
import {
  buildQuickPickerRows,
  cycleQuickContext,
  isTypingTarget,
  moveHighlight,
  pickIndexFromBottom,
  quickPickerModelKey,
  rememberedOptionsFor,
  resolveQuickModelSettings,
  resolveQuickPickerKey,
  setQuickEffort,
  stepQuickEffort,
  toggleQuickFast,
  type QuickModelSettings,
  type QuickPickerRow,
} from "./quickModelPicker.logic";

type ComposerModelPickerProps = ComponentProps<typeof ComposerModelPicker>;

function EffortSlider(props: {
  levels: QuickModelSettings["effortLevels"];
  value: string;
  label: string;
  onChange: (id: string) => void;
  onStart: () => void;
  onEnd: () => void;
  ariaLabel: string;
}) {
  const cleanup = useRef<(() => void) | null>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- drops window pointer listeners if the slider unmounts mid-drag
  useEffect(() => () => cleanup.current?.(), []);
  const index = Math.max(
    0,
    props.levels.findIndex((level) => level.id === props.value),
  );
  const pos = (i: number) =>
    `calc(7px + (100% - 14px) * ${props.levels.length > 1 ? i / (props.levels.length - 1) : 0})`;

  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    cleanup.current?.();
    props.onStart();
    const el = event.currentTarget;
    let last = props.value;
    const update = (x: number) => {
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (x - rect.left - 7) / Math.max(1, rect.width - 14)));
      const next = props.levels[Math.round(ratio * (props.levels.length - 1))];
      if (next && next.id !== last) {
        last = next.id;
        props.onChange(next.id);
      }
    };
    const finish = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("blur", finish);
      cleanup.current = null;
      props.onEnd();
    };
    const move = (ev: globalThis.PointerEvent) => {
      if (ev.buttons === 0) {
        finish();
        return;
      }
      update(ev.clientX);
    };
    const end = (ev: globalThis.PointerEvent) => {
      update(ev.clientX);
      finish();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("blur", finish);
    cleanup.current = finish;
    update(event.clientX);
  };

  return (
    <div className="flex min-w-0 flex-col items-start">
      <div className="flex w-23 items-center justify-between gap-1 text-xs leading-4 text-muted-foreground">
        <span>{props.label}</span>
        <span aria-hidden="true" className="font-mono text-3xs text-muted-foreground/80">
          A/D
        </span>
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={props.ariaLabel}
        aria-valuemin={0}
        aria-valuemax={props.levels.length - 1}
        aria-valuenow={index}
        aria-valuetext={props.label}
        onPointerDown={start}
        className="relative h-5 w-23 shrink-0 cursor-pointer touch-none rounded-sm select-none"
      >
        <div className="absolute top-2 right-1.25 left-1.25 h-1 rounded-full bg-muted" />
        <div
          className="absolute top-2 left-1.25 h-1 rounded-full bg-foreground"
          style={{ width: pos(index) }}
        />
        {props.levels.map((level, i) => (
          <span
            key={level.id}
            className={cn(
              "pointer-events-none absolute top-2.5 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full",
              i <= index ? "bg-foreground" : "bg-border",
            )}
            style={{ left: pos(i) }}
          />
        ))}
        <span
          className="pointer-events-none absolute top-2.5 box-border size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground bg-background"
          style={{ left: pos(index) }}
        />
      </div>
    </div>
  );
}

export const ComposerQuickModelPicker = memo(function ComposerQuickModelPicker(
  props: ComposerModelPickerProps & {
    readonly routeKind: "draft" | "server";
    readonly draftId: ComposerThreadTarget | null | undefined;
    readonly routeThreadRef: ComposerThreadTarget;
    readonly composerModelOptions?: ModelSelection["options"];
  },
) {
  if (props.multipleModelsEnabled) {
    const {
      routeKind: _routeKind,
      draftId: _draftId,
      routeThreadRef: _routeThreadRef,
      composerModelOptions: _composerModelOptions,
      ...picker
    } = props;
    return <ComposerModelPicker {...picker} />;
  }
  return <QuickModelPicker {...props} />;
});

function QuickModelPicker(
  props: ComposerModelPickerProps & {
    readonly routeKind: "draft" | "server";
    readonly draftId: ComposerThreadTarget | null | undefined;
    readonly routeThreadRef: ComposerThreadTarget;
    readonly composerModelOptions?: ModelSelection["options"];
  },
) {
  const gt = useGT();
  const view = useOwnerWindow();
  const composerFloatingLayerProps = useComposerMenuProps();
  const applyThreadModelPick = useApplyThreadModelPick();
  const { favorites } = useEnvironmentModelPreferences(props.environmentId);
  const stickyOptions = useComposerDraftStore((store) => store.stickyOptionsByModelByProvider);
  const rememberModelOptions = useComposerDraftStore((store) => store.rememberModelOptions);
  const setProviderModelOptions = useComposerDraftStore((store) => store.setProviderModelOptions);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const pickerOpen = props.open ?? uncontrolledOpen;
  const [allModels, setAllModels] = useState(false);
  const [openedFromTrigger, setOpenedFromTrigger] = useState(false);
  const sliderDragging = useRef(false);
  const highlightSource = useRef<"mouse" | "key">("mouse");
  const [highlight, setHighlight] = useState<string | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const setPickerOpen = (open: boolean) => {
    props.onOpenChange?.(open);
    if (props.open === undefined) setUncontrolledOpen(open);
    if (!open) {
      setOpenedFromTrigger(false);
      setAllModels(false);
      setHighlight(null);
    }
  };

  const showAllModels = pickerOpen && (allModels || !openedFromTrigger);
  const compactOpen = pickerOpen && !showAllModels;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- publishes this picker's mount to global keydown handlers
  useLayoutEffect(
    () => (compactOpen ? registerModelPickerContent(view.document) : undefined),
    [compactOpen, view.document],
  );
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- the All models row names ⌘⇧M, so that chord opens the full list instead of closing the compact menu
  useEffect(() => {
    if (!compactOpen) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || !event.shiftKey) return;
      if (event.key !== "m" && event.key !== "M") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setAllModels(true);
    };
    view.addEventListener("keydown", onKey, true);
    return () => view.removeEventListener("keydown", onKey, true);
  }, [compactOpen, view]);

  const activeEntry =
    props.instanceEntries.find((entry) => entry.instanceId === props.activeInstanceId) ?? null;
  const selectedOptions = props.modelOptionsByInstance.get(props.activeInstanceId) ?? [];
  const selectedModel = resolveModelPickerSelectedModel({
    driverKind: activeEntry?.driverKind,
    model: props.model,
    options: selectedOptions,
  });
  const currentSlug = selectedModel?.slug ?? props.model;
  const triggerTitle = selectedModel
    ? getTriggerDisplayModelName(selectedModel, activeEntry?.driverKind, activeEntry?.models)
    : props.model || gt`Choose model`;

  const rows = buildQuickPickerRows({
    favorites,
    instanceEntries: props.instanceEntries,
    modelOptionsByInstance: props.modelOptionsByInstance,
    current: { instanceId: props.activeInstanceId, slug: currentSlug },
  });
  const connectedRows = rows.filter((row) => row.connected);
  const visualRows = [...connectedRows].reverse();
  const offlineRows = rows.filter((row) => !row.connected);
  const visualIds = visualRows.map(quickPickerModelKey);
  const currentKey = quickPickerModelKey({
    instanceId: props.activeInstanceId,
    slug: currentSlug,
  });
  const highlighted = highlight && visualIds.includes(highlight) ? highlight : null;
  const targetRow =
    visualRows.find((row) => quickPickerModelKey(row) === highlighted) ??
    rows.find((row) => quickPickerModelKey(row) === currentKey) ??
    rows[0];
  const targetEntry = targetRow
    ? props.instanceEntries.find((entry) => entry.instanceId === targetRow.instanceId)
    : activeEntry;
  const currentOptions =
    props.selectedModelSelection.options ?? props.composerModelOptions ?? undefined;
  const targetSettings =
    targetRow && targetEntry
      ? resolveQuickModelSettings({
          entry: targetEntry,
          slug: targetRow.slug,
          remembered: rememberedOptionsFor(stickyOptions, targetRow.instanceId, targetRow.slug, {
            instanceId: props.activeInstanceId,
            slug: currentSlug,
            options: currentOptions,
          }),
        })
      : null;

  const composerTarget: ComposerThreadTarget =
    props.routeKind === "draft" && props.draftId ? props.draftId : props.routeThreadRef;

  const persistSettings = (row: QuickPickerRow, settings: QuickModelSettings) => {
    rememberModelOptions(row.instanceId, row.slug, settings.options);
    const isCurrent =
      row.instanceId === props.activeInstanceId && row.slug === currentSlug && row.connected;
    if (!isCurrent || !targetEntry) return;
    setProviderModelOptions(composerTarget, targetEntry.driverKind, settings.options, {
      instanceId: row.instanceId,
      model: row.slug,
      persistSticky: true,
    });
    if (typeof composerTarget !== "string") void applyThreadModelPick(composerTarget);
  };

  const applyToTarget = (next: QuickModelSettings) => {
    if (!targetRow || !targetRow.connected) return;
    persistSettings(targetRow, next);
  };

  const pickRow = (row: QuickPickerRow) => {
    if (!row.connected) return;
    const disabled = props.getModelDisabledReason?.(row.instanceId, row.slug);
    if (disabled) return;
    props.onProviderModelSelect(row.instanceId, row.slug);
    setPickerOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const action = resolveQuickPickerKey({
      key: event.key,
      metaKey: event.metaKey,
      ctrlKey: event.ctrlKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      repeat: event.repeat,
      isComposing: event.nativeEvent.isComposing || event.keyCode === 229,
      typing: isTypingTarget(event.target),
    });
    if (!action) return;
    switch (action.type) {
      case "close":
        event.preventDefault();
        setPickerOpen(false);
        return;
      case "openAllModels":
        event.preventDefault();
        event.stopPropagation();
        setAllModels(true);
        return;
      case "move": {
        event.preventDefault();
        highlightSource.current = "key";
        const next = moveHighlight(visualIds, highlighted ?? currentKey, action.direction);
        setHighlight(next);
        return;
      }
      case "pickHighlighted": {
        event.preventDefault();
        const row = visualRows.find((candidate) => quickPickerModelKey(candidate) === highlighted);
        if (row) pickRow(row);
        return;
      }
      case "pickIndex": {
        event.preventDefault();
        const row = pickIndexFromBottom(connectedRows, action.index);
        if (row) pickRow(row);
        return;
      }
      case "stepEffort":
        event.preventDefault();
        if (targetSettings) applyToTarget(stepQuickEffort(targetSettings, action.direction));
        return;
      case "toggleFast":
        event.preventDefault();
        if (targetSettings) applyToTarget(toggleQuickFast(targetSettings));
        return;
      case "cycleContext":
        event.preventDefault();
        if (targetSettings) applyToTarget(cycleQuickContext(targetSettings));
        return;
      default: {
        const exhaustive: never = action;
        return exhaustive;
      }
    }
  };

  if (showAllModels) {
    const {
      routeKind: _routeKind,
      draftId: _draftId,
      routeThreadRef: _routeThreadRef,
      composerModelOptions: _composerModelOptions,
      ...picker
    } = props;
    return (
      <ComposerModelPicker
        {...picker}
        open
        onOpenChange={(open) => {
          if (!open) setPickerOpen(false);
        }}
      />
    );
  }

  const shortcutLabel = props.keybindings
    ? shortcutLabelForCommand(props.keybindings, "modelPicker.toggle")
    : "⌘⇧M";
  const showEffort = (targetSettings?.effortLevels.length ?? 0) > 1;
  const showFast = targetSettings?.fast !== null && targetSettings?.fast !== undefined;
  const showContext = (targetSettings?.contexts.length ?? 0) > 1;

  return (
    <Popover
      open={compactOpen}
      onOpenChange={(open) => {
        if (props.disabled) {
          setPickerOpen(false);
          return;
        }
        if (open) setOpenedFromTrigger(true);
        setPickerOpen(open);
      }}
    >
      <PopoverTrigger
        render={
          <ComposerControl
            ref={triggerRef}
            aria-label={[props.settingLabel ?? triggerTitle, props.triggerDetail]
              .filter(Boolean)
              .join(", ")}
            size={props.size ?? "sm"}
            data-chat-provider-model-picker="true"
            data-composer-shortcut={props.triggerShortcuts}
            className={cn(
              "min-w-0 shrink justify-between whitespace-nowrap",
              props.compact ? "max-w-42 shrink-0" : "max-w-48 sm:max-w-56",
              props.triggerClassName,
            )}
            disabled={props.disabled}
            onClick={() => {
              setOpenedFromTrigger(true);
              const target = takeOpenTarget(triggerRef.current);
              if (target === "effort") {
                menuRef.current?.querySelector<HTMLElement>("[role=slider]")?.focus();
              }
            }}
          />
        }
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          {activeEntry ? (
            <ProviderInstanceIcon
              driverKind={activeEntry.driverKind}
              displayName={activeEntry.displayName}
              accentColor={activeEntry.accentColor}
              acpRegistryAgentId={activeEntry.acpRegistryAgentId}
              acpRegistryIconUrl={activeEntry.acpRegistryIconUrl}
              className="h-4"
              size="compact"
              iconClassName={cn("size-4 mx-0!", props.activeProviderIconClassName)}
              indicatorBackground={props.instanceIndicatorBackground ?? "var(--contrast-input)"}
            />
          ) : null}
          <span
            className="min-w-0 flex-1 overflow-hidden truncate"
            data-chat-provider-model-picker-label="true"
          >
            {props.triggerLabel ?? triggerTitle}
          </span>
          {props.triggerSuffix}
        </span>
      </PopoverTrigger>
      <PopoverPopup
        {...(props.isComposerOwned ? composerFloatingLayerProps : {})}
        aria-label={gt`Choose model`}
        ref={popupRef}
        initialFocus={menuRef}
        align={props.popupAlign ?? "end"}
        side="top"
        collisionAvoidance={{ side: "shift", align: "shift" }}
        className="before:hidden"
        padding="none"
        touchBackdrop
      >
        <div
          ref={menuRef}
          tabIndex={0}
          data-quick-model-picker=""
          className="flex w-max max-w-full flex-col p-1.5 outline-none"
          onKeyDown={onKeyDown}
          onMouseLeave={() => {
            if (!sliderDragging.current && highlightSource.current === "mouse") setHighlight(null);
          }}
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm text-muted-foreground hover:bg-accent"
            onMouseMove={() => {
              highlightSource.current = "mouse";
              setHighlight(null);
            }}
            onClick={() => setAllModels(true)}
          >
            <span>{gt`All models and settings…`}</span>
            <span className="ml-auto font-mono text-xs text-muted-foreground/80">
              {shortcutLabel}
            </span>
          </button>
          <div className="my-1.5 h-px bg-border/70" />
          {targetSettings ? (
            <div
              data-config={targetRow ? quickPickerModelKey(targetRow) : undefined}
              className="flex items-center gap-2 px-2.5 py-1"
            >
              {showEffort && targetSettings.effortId && targetSettings.effortLabel ? (
                <EffortSlider
                  levels={targetSettings.effortLevels}
                  value={targetSettings.effortId}
                  label={targetSettings.effortLabel}
                  onStart={() => {
                    sliderDragging.current = true;
                    menuRef.current?.focus({ preventScroll: true });
                  }}
                  onEnd={() => {
                    sliderDragging.current = false;
                  }}
                  onChange={(id) => applyToTarget(setQuickEffort(targetSettings, id))}
                  ariaLabel={gt`Effort`}
                />
              ) : null}
              {showFast && targetSettings.fast ? (
                <button
                  type="button"
                  aria-label={gt`Fast mode`}
                  aria-pressed={targetSettings.fast.on}
                  onClick={() => applyToTarget(toggleQuickFast(targetSettings))}
                  className={cn(
                    "inline-flex h-6.5 shrink-0 items-center justify-center gap-0.5 rounded-sm border px-1.5",
                    targetSettings.fast.on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground",
                  )}
                >
                  <FastBolt ultra={false} />
                  <span aria-hidden="true" className="font-mono text-3xs">
                    F
                  </span>
                </button>
              ) : null}
              {showContext && targetSettings.contextLabel ? (
                <button
                  type="button"
                  aria-label={gt`Context ${{ size: targetSettings.contextLabel }}`}
                  onClick={() => applyToTarget(cycleQuickContext(targetSettings))}
                  className="ml-auto inline-flex h-6.5 min-w-14 shrink-0 items-center justify-center gap-1 rounded-sm border border-border px-1.5 text-xs text-muted-foreground tabular-nums"
                >
                  {targetSettings.contextLabel}
                  <span aria-hidden="true" className="font-mono text-3xs">
                    C
                  </span>
                </button>
              ) : null}
            </div>
          ) : null}
          <div className="my-1.5 h-px bg-border/70" />
          {favorites.length === 0 ? (
            <div className="w-0 min-w-full px-2.5 py-0.5 text-xs text-muted-foreground">
              {gt`Star models in All models to keep them here.`}
            </div>
          ) : null}
          {offlineRows.map((row) => {
            const entry = props.instanceEntries.find(
              (candidate) => candidate.instanceId === row.instanceId,
            );
            return (
              <div
                key={quickPickerModelKey(row)}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground opacity-65"
              >
                {entry ? (
                  <ProviderInstanceIcon
                    driverKind={entry.driverKind}
                    displayName={entry.displayName}
                    accentColor={entry.accentColor}
                    acpRegistryAgentId={entry.acpRegistryAgentId}
                    acpRegistryIconUrl={entry.acpRegistryIconUrl}
                    className="h-4"
                    size="compact"
                    iconClassName="size-4 mx-0!"
                  />
                ) : null}
                <span>{row.name}</span>
                <span className="ml-auto text-xs">{gt`${{ provider: row.providerName }} isn't connected`}</span>
              </div>
            );
          })}
          {visualRows.map((row) => {
            const entry = props.instanceEntries.find(
              (candidate) => candidate.instanceId === row.instanceId,
            );
            const settings = entry
              ? resolveQuickModelSettings({
                  entry,
                  slug: row.slug,
                  remembered: rememberedOptionsFor(stickyOptions, row.instanceId, row.slug, {
                    instanceId: props.activeInstanceId,
                    slug: currentSlug,
                    options: currentOptions,
                  }),
                })
              : null;
            const key = quickPickerModelKey(row);
            const number =
              connectedRows.findIndex((candidate) => quickPickerModelKey(candidate) === key) + 1;
            const selected = key === currentKey;
            const hot = highlighted === key;
            const option = props.modelOptionsByInstance
              .get(row.instanceId)
              ?.find((candidate) => candidate.slug === row.slug);
            const tooltip = `${entry?.displayName ?? row.providerName}${
              number > 0 && number <= 9 ? ` · ${number}` : ""
            }`;
            return (
              <SharedTooltipTrigger
                key={key}
                label={tooltip}
                render={
                  <button
                    type="button"
                    data-model={key}
                    aria-keyshortcuts={number > 0 && number <= 9 ? String(number) : undefined}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm whitespace-nowrap",
                      selected ? "bg-accent" : hot ? "bg-accent/70" : "hover:bg-accent/50",
                    )}
                    onMouseMove={() => {
                      if (sliderDragging.current) return;
                      highlightSource.current = "mouse";
                      if (highlight !== key) setHighlight(key);
                    }}
                    onClick={() => pickRow(row)}
                  />
                }
              >
                {entry ? (
                  <ProviderInstanceIcon
                    driverKind={entry.driverKind}
                    displayName={entry.displayName}
                    accentColor={entry.accentColor}
                    acpRegistryAgentId={entry.acpRegistryAgentId}
                    acpRegistryIconUrl={entry.acpRegistryIconUrl}
                    className="h-4"
                    size="compact"
                    iconClassName="size-4 mx-0!"
                  />
                ) : null}
                <span>{option ? getDisplayModelName(option) : row.name}</span>
                {settings?.effortLabel ? (
                  <span className="text-muted-foreground">
                    {settings.effortLabel}
                    {settings.fast?.on ? gt` · Fast` : ""}
                  </span>
                ) : null}
              </SharedTooltipTrigger>
            );
          })}
        </div>
      </PopoverPopup>
    </Popover>
  );
}
